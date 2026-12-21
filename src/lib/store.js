// Preview-mode data store.
// Until Supabase is connected (Stage 3), rooms live in this browser's localStorage so every
// screen can be built and tried with realistic data. Nothing here is secure: in the real
// backend, assignments and anonymous message authors must never be sent to other browsers.
import { useSyncExternalStore } from 'react'

const KEY = 'secretsanta-2026'
const listeners = new Set()

const uid = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
const now = () => new Date().toISOString()

function fresh() {
  return { me: { id: uid(), name: '', country: '' }, rooms: {} }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.me?.id && saved.rooms) return saved
  } catch {
    // Corrupt or missing data: start fresh.
  }
  return fresh()
}

let state = load()
const emit = () => listeners.forEach((listener) => listener())

// Runs the mutator on a copy; if it throws, nothing is saved.
function update(mutator) {
  const draft = structuredClone(state)
  const result = mutator(draft)
  state = draft
  localStorage.setItem(KEY, JSON.stringify(state))
  emit()
  return result
}

// Keep other open tabs in sync.
window.addEventListener('storage', (event) => {
  if (event.key === KEY) {
    state = load()
    emit()
  }
})

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getState = () => state

export function useAppState() {
  return useSyncExternalStore(subscribe, () => state)
}

// ---------- helpers ----------

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomInt = (max) => crypto.getRandomValues(new Uint32Array(1))[0] % max

export const normaliseCode = (code = '') => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

function newCode(rooms) {
  let code
  do code = Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('')
  while (rooms[code])
  return code
}

function requireRoom(s, code) {
  const room = s.rooms[code]
  if (!room) throw new Error('We could not find a room with that code.')
  return room
}

function requireMember(s, room) {
  const me = room.participants.find((p) => p.id === s.me.id)
  if (!me) throw new Error('You are not part of this room yet.')
  return me
}

function requireHost(s, room) {
  if (room.hostId !== s.me.id) throw new Error('Only the host can do that.')
}

const participant = (id, name, country) => ({ id, name, country, joinedAt: now() })

export function isSafeLink(link) {
  try {
    const url = new URL(link)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

// ---------- rooms ----------

export function createRoom({ name, description, date, budget, currency, maxParticipants, hostName, country }) {
  return update((s) => {
    const code = newCode(s.rooms)
    s.me.name = hostName
    s.me.country = country
    s.rooms[code] = {
      code,
      name,
      description,
      date,
      budget: Number(budget) || 0,
      currency,
      maxParticipants: Number(maxParticipants) || 20,
      hostId: s.me.id,
      status: 'open', // open → drawn → closed
      createdAt: now(),
      drawnAt: null,
      participants: [participant(s.me.id, hostName, country)],
      assignments: {},
      messages: [],
      wishlists: {},
      profiles: {},
    }
    return code
  })
}

export function updateRoom(code, fields) {
  update((s) => {
    const room = requireRoom(s, code)
    requireHost(s, room)
    if (Number(fields.maxParticipants) < room.participants.length) {
      throw new Error(`There are already ${room.participants.length} people in this room.`)
    }
    Object.assign(room, {
      name: fields.name,
      description: fields.description,
      date: fields.date,
      budget: Number(fields.budget) || 0,
      currency: fields.currency,
      maxParticipants: Number(fields.maxParticipants) || room.maxParticipants,
    })
  })
}

export function joinRoom(code, { name, country }) {
  return update((s) => {
    const room = requireRoom(s, code)
    s.me.name = name
    s.me.country = country
    const existing = room.participants.find((p) => p.id === s.me.id)
    if (existing) {
      existing.name = name
      existing.country = country
      return code
    }
    if (room.banned?.includes(s.me.id)) throw new Error('The host removed you from this room, so you can’t join it again.')
    if (room.status === 'closed') throw new Error('This room has been closed by the host.')
    if (room.status === 'drawn') throw new Error('Names have already been drawn in this room, so it can’t take new people.')
    if (room.participants.length >= room.maxParticipants) throw new Error('This room is full.')
    room.participants.push(participant(s.me.id, name, country))
    return code
  })
}

export function leaveRoom(code) {
  update((s) => {
    const room = requireRoom(s, code)
    if (room.hostId === s.me.id) throw new Error('The host can’t leave. Close the room instead.')
    if (room.status !== 'open') throw new Error('You can’t leave after names are drawn.')
    room.participants = room.participants.filter((p) => p.id !== s.me.id)
  })
}

// Before the draw: just removes them. After the draw: names are redrawn for everyone left,
// or the room goes back to "not drawn yet" if fewer than 3 remain. Removed people can't rejoin.
// Returns 'removed', 'redrawn' or 'reopened' (same as the database function).
export function removeParticipant(code, participantId) {
  return update((s) => {
    const room = requireRoom(s, code)
    requireHost(s, room)
    if (room.status === 'closed') throw new Error('This room is closed.')
    if (participantId === room.hostId) throw new Error('The host can’t be removed.')
    room.participants = room.participants.filter((p) => p.id !== participantId)
    room.banned = [...(room.banned ?? []), participantId]
    delete room.wishlists[participantId]
    delete room.profiles[participantId]
    if (room.status !== 'drawn') return 'removed'
    if (room.participants.length >= 3) { redraw(room); return 'redrawn' }
    room.assignments = {}
    room.status = 'open'
    room.drawnAt = null
    return 'reopened'
  })
}

export function closeRoom(code) {
  update((s) => {
    const room = requireRoom(s, code)
    requireHost(s, room)
    room.status = 'closed'
  })
}

// Permanently removes the room and everything in it from this browser.
export function deleteRoom(code) {
  update((s) => {
    const room = requireRoom(s, code)
    requireHost(s, room)
    delete s.rooms[code]
  })
}

// ---------- draw ----------

// Uniformly random derangement: shuffle until nobody has themselves.
function derange(ids) {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const shuffled = [...ids]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = randomInt(i + 1)
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    if (shuffled.every((id, i) => id !== ids[i])) return shuffled
  }
  throw new Error('Could not make a fair draw. Please try again.')
}

export function drawNames(code) {
  update((s) => {
    const room = requireRoom(s, code)
    requireHost(s, room)
    if (room.status === 'closed') throw new Error('This room is closed.')
    if (room.participants.length < 3) throw new Error('You need at least 3 people to draw names.')
    redraw(room)
  })
}

function redraw(room) {
  const givers = room.participants.map((p) => p.id)
  const recipients = derange(givers)
  room.assignments = Object.fromEntries(givers.map((id, i) => [id, recipients[i]]))
  room.status = 'drawn'
  room.drawnAt = now()
  room.drawCount = (room.drawCount ?? 0) + 1
}

// ---------- wishlists & profiles ----------

export function saveProfile(code, profile) {
  update((s) => {
    const room = requireRoom(s, code)
    const me = requireMember(s, room)
    room.profiles[me.id] = profile
  })
}

export function addWish(code, { title, link, note }) {
  update((s) => {
    const room = requireRoom(s, code)
    const me = requireMember(s, room)
    if (link && !isSafeLink(link)) throw new Error('Links must start with https:// or http://')
    room.wishlists[me.id] = [...(room.wishlists[me.id] ?? []), { id: uid(), title, link, note }]
  })
}

export function removeWish(code, wishId) {
  update((s) => {
    const room = requireRoom(s, code)
    const me = requireMember(s, room)
    room.wishlists[me.id] = (room.wishlists[me.id] ?? []).filter((w) => w.id !== wishId)
  })
}

// ---------- chat ----------

export function sendMessage(code, text, anonymous) {
  update((s) => {
    const room = requireRoom(s, code)
    const me = requireMember(s, room)
    room.messages.push({ id: uid(), authorId: me.id, anonymous, text, at: now() })
  })
}

// ---------- sample data (preview only) ----------

const SAMPLE_FRIENDS = [
  {
    name: 'Sarah K.', country: 'United Kingdom',
    profile: { interests: 'Reading, baking, long countryside walks', colours: 'Forest green, mustard', notes: 'Shoe size 5' },
    wishes: [
      { title: 'Cosy reading socks', note: 'Anything stripy!' },
      { title: 'A paperback mystery novel', note: 'Agatha Christie or similar' },
    ],
  },
  {
    name: 'John M.', country: 'United States',
    profile: { interests: 'Coffee, hiking, board games', colours: 'Navy, grey', notes: 'T-shirt size L' },
    wishes: [
      { title: 'Pour-over coffee kit', note: 'I already have a grinder' },
      { title: 'A board game for two players' },
    ],
  },
  {
    name: 'Ravi L.', country: 'India',
    profile: { interests: 'Cricket, photography, chai', colours: 'Orange, white', notes: '' },
    wishes: [
      { title: 'Camera lens cleaning kit' },
      { title: 'Masala chai spice tin', note: 'Not too spicy' },
    ],
  },
  {
    name: 'Maria A.', country: 'Spain',
    profile: { interests: 'Plants, ceramics, dancing', colours: 'Terracotta, sage', notes: '' },
    wishes: [
      { title: 'Small succulent planter' },
      { title: 'Scented candle', note: 'Anything but vanilla' },
    ],
  },
  {
    name: 'Aiko I.', country: 'Japan',
    profile: { interests: 'Stationery, drawing, matcha', colours: 'Pastel pink, lavender', notes: '' },
    wishes: [
      { title: 'Fountain pen ink', note: 'Blue-black' },
      { title: 'Washi tape set' },
    ],
  },
]

const SAMPLE_CHAT = [
  [0, 'Anyone have any wishlist ideas yet?'],
  [1, 'I added mine! Let me know what you think'],
  [3, 'Nice, thanks! Got mine ready too'],
]

function addSamples(room) {
  const added = []
  for (const [i, friend] of SAMPLE_FRIENDS.entries()) {
    const id = `sample-${i}`
    if (room.participants.some((p) => p.id === id)) continue
    if (room.participants.length >= room.maxParticipants) break
    room.participants.push(participant(id, friend.name, friend.country))
    room.profiles[id] = friend.profile
    room.wishlists[id] = friend.wishes.map((w) => ({ id: uid(), link: '', note: '', ...w }))
    added.push(id)
  }
  if (room.messages.length === 0) {
    const start = Date.now() - 1000 * 60 * 20
    SAMPLE_CHAT.forEach(([friend, text], i) => {
      const authorId = `sample-${friend}`
      if (room.participants.some((p) => p.id === authorId)) {
        room.messages.push({ id: uid(), authorId, anonymous: false, text, at: new Date(start + i * 120000).toISOString() })
      }
    })
  }
  return added.length
}

export function addSampleFriends(code) {
  return update((s) => {
    const room = requireRoom(s, code)
    requireHost(s, room)
    if (room.status !== 'open') throw new Error('Names have already been drawn.')
    return addSamples(room)
  })
}

export const DEMO_CODE = 'S4NTA24'

export function nextChristmas() {
  const today = new Date()
  const year = today.getMonth() === 11 && today.getDate() > 25 ? today.getFullYear() + 1 : today.getFullYear()
  return `${year}-12-25`
}

export function startDemo({ name, country }) {
  return update((s) => {
    s.me.name = name
    s.me.country = country
    const existing = s.rooms[DEMO_CODE]
    if (existing?.participants.some((p) => p.id === s.me.id)) return DEMO_CODE
    const room = {
      code: DEMO_CODE,
      name: 'Secret Santa 2026',
      description: 'Our friends’ gift exchange — wherever we are this year.',
      date: nextChristmas(),
      budget: 25,
      currency: 'GBP',
      maxParticipants: 20,
      hostId: s.me.id,
      status: 'open',
      createdAt: now(),
      drawnAt: null,
      participants: [participant(s.me.id, name, country)],
      assignments: {},
      messages: [],
      wishlists: {},
      profiles: {},
    }
    addSamples(room)
    s.rooms[DEMO_CODE] = room
    return DEMO_CODE
  })
}
