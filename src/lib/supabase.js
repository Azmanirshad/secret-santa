import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Browsers that shouldn't add to the visit and room totals: the owner's devices (they have the
// stats key saved) and test runs (opened once with ?nocount=1, remembered on that browser).
const NO_COUNT = 'secretsanta-no-count'
export const STATS_KEY_STORE = 'secretsanta-stats-key'
function readNoCount() {
  try {
    if (new URLSearchParams(location.search).has('nocount')) localStorage.setItem(NO_COUNT, '1')
    return Boolean(localStorage.getItem(NO_COUNT) || localStorage.getItem(STATS_KEY_STORE))
  } catch { return false }
}
export const skipCounting = readNoCount()

// The app can run in UI-preview mode before Supabase is configured.
export const isSupabaseConfigured = Boolean(url && key && !url.includes('YOUR_PROJECT'))
export const supabase = isSupabaseConfigured
  ? createClient(url, key, skipCounting ? { global: { headers: { 'x-secretsanta-no-count': '1' } } } : undefined)
  : null
