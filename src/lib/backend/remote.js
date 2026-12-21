// Supabase backend. Every browser signs in as an anonymous guest; the database's
// row level security and functions decide what each guest can see and do
// (see supabase/migrations). Nothing private is filtered on the client.
import { useEffect, useState } from 'react'
import { supabase as sb } from '../supabase'

// ---------- session ----------

let sessionPromise = null

function friendlyAuthError(error) {
  if (/anonymous sign-ins are disabled/i.test(error.message)) {
    return 'Guest sign-in is turned off. In Supabase, enable Authentication → Sign In / Providers → Anonymous sign-ins.'
  }
  return 'We couldn’t start your guest session. Check your connection and try again.'
}

export function ensureSession() {
  sessionPromise ??= (async () => {
    const { data } = await sb.auth.getSession()
    if (data.session) return data.session
    const { data: signedIn, error } = await sb.auth.signInAnonymously()
    if (error) throw new Error(friendlyAuthError(error))
    return signedIn.session
  })().catch((err) => {
    sessionPromise = null
    throw err
  })
  return sessionPromise
}

async function userId() {
  const { data } = await sb.auth.getSession()
  return data.session?.user.id ?? (await ensureSession()).user.id
}

// ---------- change notifications (so screens refresh right after your own actions) ----------

const listeners = new Set()
const notify = () => listeners.forEach((l) => l())
const onChange = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

async function rpc(fn, args) {
  await ensureSession()
  const { data, error } = await sb.rpc(fn, args)
  if (error) throw new Error(error.message)
  notify()
  return data
}

function check({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

// ---------- reads ----------

async function fetchRoom(code) {
  await ensureSession()
  const room = check(await sb.from('rooms')
    .select('id, code, name, description, event_date, budget, currency, max_participants, host_participant_id, status, drawn_at')
    .eq('code', code).maybeSingle())

  if (!room) {
    // Not visible: either it doesn't exist or we haven't joined it.
    const preview = check(await sb.rpc('room_preview', { p_code: code }))
    return { status: preview?.length ? 'notmember' : 'notfound' }
  }

  const uid = await userId()
  const [participants, messages, myAnonymous, assignment, items, profiles] = await Promise.all([
    sb.from('participants').select('id, user_id, name, country, is_sample, joined_at').eq('room_id', room.id).order('joined_at'),
    sb.from('messages').select('id, author_id, anonymous, body, created_at').eq('room_id', room.id).order('created_at', { ascending: false }).limit(200),
    sb.from('message_authors').select('message_id'),
    sb.from('assignments').select('recipient_id').eq('room_id', room.id).maybeSingle(),
    sb.from('wishlist_items').select('id, participant_id, title, link, note').eq('room_id', room.id).order('created_at'),
    sb.from('wishlist_profiles').select('participant_id, interests, colours, notes').eq('room_id', room.id),
  ]).then((results) => results.map(check))

  const people = participants.map((p) => ({ id: p.id, name: p.name, country: p.country, isSample: p.is_sample, userId: p.user_id }))
  const me = people.find((p) => p.userId === uid)
  if (!me) return { status: 'notmember' }

  const mineAnon = new Set(myAnonymous.map((m) => m.message_id))
  const wishlists = {}
  for (const item of items) (wishlists[item.participant_id] ??= []).push({ id: item.id, title: item.title, link: item.link, note: item.note })

  const shaped = {
    id: room.id,
    code: room.code,
    name: room.name,
    description: room.description,
    date: room.event_date,
    budget: Number(room.budget),
    currency: room.currency,
    maxParticipants: room.max_participants,
    hostId: room.host_participant_id,
    status: room.status,
    drawnAt: room.drawn_at,
    drawCount: room.draw_count ?? 0,
    participants: people,
    messages: messages.reverse().map((m) => ({
      id: m.id,
      authorId: m.author_id,
      anonymous: m.anonymous,
      text: m.body,
      at: m.created_at,
      mine: m.author_id === me.id || mineAnon.has(m.id),
    })),
    wishlists,
    profiles: Object.fromEntries(profiles.map((p) => [p.participant_id, { interests: p.interests, colours: p.colours, notes: p.notes }])),
  }
  return {
    status: 'ready',
    room: shaped,
    me,
    isHost: shaped.hostId === me.id,
    recipient: people.find((p) => p.id === assignment?.recipient_id),
  }
}

const roomCache = new Map()

export function useRoomData(code) {
  const [state, setState] = useState(() => roomCache.get(code) ?? { status: 'loading' })

  useEffect(() => {
    let cancelled = false
    let channel = null
    let timer = null

    const load = async () => {
      try {
        const next = await fetchRoom(code)
        if (cancelled) return
        if (next.status === 'ready') roomCache.set(code, next)
        else roomCache.delete(code)
        setState(next)
        if (next.room && !channel) {
          // Live updates: refetch whenever something in this room changes.
          const id = next.room.id
          channel = sb.channel(`room-${id}`)
          for (const table of ['participants', 'messages', 'assignments']) {
            channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `room_id=eq.${id}` }, schedule)
          }
          channel.on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${id}` }, schedule)
          channel.subscribe()
        }
      } catch (err) {
        if (!cancelled) setState((prev) => (prev.room ? prev : { status: 'error', error: err.message }))
      }
    }
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(load, 200)
    }

    setState(roomCache.get(code) ?? { status: 'loading' })
    load()
    const off = onChange(schedule)
    const onFocus = () => document.visibilityState === 'visible' && schedule()
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      cancelled = true
      clearTimeout(timer)
      off()
      document.removeEventListener('visibilitychange', onFocus)
      if (channel) sb.removeChannel(channel)
    }
  }, [code])

  return state
}

export function useMyRooms() {
  const [rooms, setRooms] = useState([])
  useEffect(() => {
    let cancelled = false
    // Only look for rooms if this browser already has a guest session; don't create one just for the home page.
    sb.auth.getSession().then(async ({ data }) => {
      if (!data.session) return
      const { data: list } = await sb.rpc('my_rooms')
      if (!cancelled && list) setRooms(list.map((r) => ({ code: r.code, name: r.name, status: r.status, count: r.participant_count })))
    })
    return () => { cancelled = true }
  }, [])
  return rooms
}

export async function lookupRoom(code) {
  await ensureSession()
  const preview = check(await sb.rpc('room_preview', { p_code: code }))
  const room = preview?.[0]
  return room ? { name: room.name, status: room.status, count: room.participant_count } : null
}

// ---------- actions ----------

export const createRoom = (v) => rpc('create_room', {
  p_name: v.name, p_description: v.description, p_event_date: v.date, p_budget: Number(v.budget),
  p_currency: v.currency, p_max_participants: Number(v.maxParticipants), p_host_name: v.hostName, p_country: v.country,
})

export const joinRoom = (code, { name, country }) => rpc('join_room', { p_code: code, p_name: name, p_country: country })

export const updateRoom = (room, v) => rpc('update_room', {
  p_room: room.id, p_name: v.name, p_description: v.description, p_event_date: v.date,
  p_budget: Number(v.budget), p_currency: v.currency, p_max_participants: Number(v.maxParticipants),
})

export const leaveRoom = (room) => rpc('leave_room', { p_room: room.id })
export const removeParticipant = (room, participantId) => rpc('remove_participant', { p_participant: participantId })
export const closeRoom = (room) => rpc('close_room', { p_room: room.id })
// Permanent: the database removes the room and everything in it.
export async function deleteRoom(room) {
  await rpc('delete_room', { p_room: room.id })
  roomCache.delete(room.code)
}
export const drawNames = (room) => rpc('draw_names', { p_room: room.id })
export const sendMessage = (room, text, anonymous) => rpc('send_message', { p_room: room.id, p_body: text, p_anonymous: anonymous })
export const addSampleFriends = (room) => rpc('add_sample_friends', { p_room: room.id })

export async function saveProfile(room, me, profile) {
  check(await sb.from('wishlist_profiles').upsert({ participant_id: me.id, room_id: room.id, ...profile, updated_at: new Date().toISOString() }))
  notify()
}

export async function addWish(room, me, wish) {
  check(await sb.from('wishlist_items').insert({ participant_id: me.id, room_id: room.id, ...wish }))
  notify()
}

export async function removeWish(room, me, wishId) {
  check(await sb.from('wishlist_items').delete().eq('id', wishId))
  notify()
}

export const startDemo = null // The demo room is preview-only.

// Return links: a private link that puts this person back in the room from any device.
export const createReturnLink = (room) => rpc('create_return_link', { p_room: room.id })
export async function openReturnLink(token) {
  const code = await rpc('use_return_link', { p_token: token })
  if (!code) throw new Error('That code doesn’t match. Check the room code and your personal code, or ask for a new one in your room.')
  roomCache.clear()
  return code
}
