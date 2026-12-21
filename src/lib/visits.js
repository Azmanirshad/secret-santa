// Adds 1 to today's visit total (see supabase/migrations/20261221200000_visit_counter.sql).
// Only on the live site, once per page load, and not on the private stats page. Nothing about the visitor is sent or stored.
import { isSupabaseConfigured, supabase } from './supabase'

export function countVisit() {
  if (!import.meta.env.PROD || !isSupabaseConfigured) return
  if (location.hash.startsWith('#/stats')) return // the owner checking their stats isn't a visitor
  supabase.rpc('count_visit').then(() => {}, () => {})
}
