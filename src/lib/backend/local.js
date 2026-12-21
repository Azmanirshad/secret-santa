// Preview backend: wraps the localStorage store (../store.js) in the same interface as the
// Supabase backend, and applies the same visibility rules (own match only, anonymous
// authors hidden, wishlists visible to owner and their Santa only).
import { useMemo } from 'react'
import * as store from '../store'

function shape(state, code) {
  const room = state.rooms[code]
  if (!room) return { status: 'notfound' }
  const me = room.participants.find((p) => p.id === state.me.id)
  if (!me) return { status: 'notmember' }
  const recipientId = room.assignments[me.id]
  const visible = (pid) => pid === me.id || pid === recipientId
  return {
    status: 'ready',
    me,
    isHost: room.hostId === me.id,
    recipient: room.participants.find((p) => p.id === recipientId),
    room: {
      ...room,
      id: room.code,
      assignments: undefined,
      messages: room.messages.map((m) => ({
        id: m.id,
        authorId: m.anonymous ? null : m.authorId,
        anonymous: m.anonymous,
        text: m.text,
        at: m.at,
        mine: m.authorId === me.id,
      })),
      wishlists: Object.fromEntries(Object.entries(room.wishlists).filter(([pid]) => visible(pid))),
      profiles: Object.fromEntries(Object.entries(room.profiles).filter(([pid]) => visible(pid))),
    },
  }
}

export function useRoomData(code) {
  const state = store.useAppState()
  return useMemo(() => shape(state, code), [state, code])
}

export function useMyRooms() {
  const state = store.useAppState()
  return useMemo(
    () => Object.values(state.rooms)
      .filter((room) => room.participants.some((p) => p.id === state.me.id))
      .map((room) => ({ code: room.code, name: room.name, status: room.status, count: room.participants.length })),
    [state],
  )
}

export async function lookupRoom(code) {
  const room = store.getState().rooms[code]
  return room ? { name: room.name, status: room.status, count: room.participants.length } : null
}

export const createRoom = async (values) => store.createRoom(values)
// The demo code always works in preview mode: joining it creates the demo room if needed.
export const joinRoom = async (code, person) =>
  code === store.DEMO_CODE && !store.getState().rooms[code] ? store.startDemo(person) : store.joinRoom(code, person)
export const updateRoom = async (room, values) => store.updateRoom(room.code, values)
export const leaveRoom = async (room) => store.leaveRoom(room.code)
export const removeParticipant = async (room, participantId) => store.removeParticipant(room.code, participantId)
export const closeRoom = async (room) => store.closeRoom(room.code)
export const deleteRoom = async (room) => store.deleteRoom(room.code)
export const drawNames = async (room) => store.drawNames(room.code)
export const sendMessage = async (room, text, anonymous) => store.sendMessage(room.code, text, anonymous)
export const addSampleFriends = async (room) => store.addSampleFriends(room.code)
export const saveProfile = async (room, me, profile) => store.saveProfile(room.code, profile)
export const addWish = async (room, me, wish) => store.addWish(room.code, wish)
export const removeWish = async (room, me, wishId) => store.removeWish(room.code, wishId)
export const startDemo = async (person) => store.startDemo(person)

// Return links need the live database: preview rooms only exist in this browser anyway.
export const createReturnLink = async () => { throw new Error('Return links work on the live site.') }
export const openReturnLink = async () => { throw new Error('Return links work on the live site.') }
