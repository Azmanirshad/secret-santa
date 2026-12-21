// The app talks to this module only. With Supabase keys in .env it uses the real
// backend; without them it runs in preview mode with data saved in this browser.
import { isSupabaseConfigured } from './supabase'
import * as local from './backend/local'
import * as remote from './backend/remote'

const backend = isSupabaseConfigured ? remote : local

export const {
  useRoomData, useMyRooms, lookupRoom,
  createRoom, joinRoom, updateRoom, leaveRoom, removeParticipant, closeRoom, deleteRoom, drawNames,
  sendMessage, addSampleFriends, saveProfile, addWish, removeWish, startDemo,
  createReturnLink, openReturnLink,
} = backend

export { normaliseCode, isSafeLink, nextChristmas, DEMO_CODE } from './store'

// The demo room and sample friends are for trying the app alone.
export const canUseDemo = !isSupabaseConfigured
export const canAddSamples = !isSupabaseConfigured || import.meta.env.DEV
export const canUseReturnLinks = isSupabaseConfigured

// Remember the guest's name and country to pre-fill forms (this browser only).
const GUEST_KEY = 'secretsanta-guest'
export function getGuest() {
  try {
    return { name: '', country: '', ...JSON.parse(localStorage.getItem(GUEST_KEY)) }
  } catch {
    return { name: '', country: '' }
  }
}
export function saveGuest({ name, country }) {
  localStorage.setItem(GUEST_KEY, JSON.stringify({ name, country }))
}
