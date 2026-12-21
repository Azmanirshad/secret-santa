// Adds 1 to today's visit total (see supabase/migrations/20261221200000_visit_counter.sql).
// Only on the live site, once per page load. Nothing about the visitor is sent or stored.
import { isSupabaseConfigured, supabase } from './supabase'

export function countVisit() {
  if (!import.meta.env.PROD || !isSupabaseConfigured) return
  supabase.rpc('count_visit').then(() => {}, () => {})
}
