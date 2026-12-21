// Private visit stats for the site owner: /#/stats?key=… (the key is remembered on that device).
import { BarChart3, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageShell } from '../components/RoomShell'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const KEY_STORE = 'secretsanta-stats-key'
const DAY = 86400000
const utcDay = (d) => d.toISOString().slice(0, 10)
const label = (iso, opts = { day: 'numeric', month: 'short' }) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { ...opts, timeZone: 'UTC' })
const fmt = (n) => n.toLocaleString()

function Tile({ title, value }) {
  return (
    <div className="stat-tile">
      <span className="stat-title">{title}</span>
      <strong className="stat-value">{fmt(value)}</strong>
    </div>
  )
}

function DailyChart({ days }) {
  const [picked, setPicked] = useState(days.length - 1)
  const max = Math.max(1, ...days.map((d) => d.visits))
  const sel = days[picked]
  return (
    <figure className="stat-chart">
      <figcaption className="stat-chart-head">
        <span>Visits per day · last 30 days</span>
        <span className="stat-chart-sel" aria-live="polite"><strong>{fmt(sel.visits)}</strong> on {label(sel.day, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
      </figcaption>
      <div className="stat-plot">
        <span className="stat-max" aria-hidden="true">{fmt(max)}</span>
        <div className="stat-bars" role="list">
          {days.map((d, i) => (
            <button key={d.day} type="button" role="listitem" className={`stat-col${i === picked ? ' is-picked' : ''}`}
              onClick={() => setPicked(i)} onMouseEnter={() => setPicked(i)} onFocus={() => setPicked(i)}
              aria-label={`${label(d.day)}: ${d.visits} visits`}>
              <span className="stat-bar" style={{ height: d.visits ? `max(3px, ${(d.visits / max) * 100}%)` : 0 }} />
            </button>
          ))}
        </div>
      </div>
      <div className="stat-axis" aria-hidden="true">
        <span>{label(days[0].day)}</span><span>{label(days[14].day)}</span><span>Today</span>
      </div>
    </figure>
  )
}

export default function Stats() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [key, setKey] = useState(() => params.get('key') || localStorage.getItem(KEY_STORE) || '')
  const [state, setState] = useState({ status: 'loading' })

  // Remember the key on this device and take it out of the address bar.
  useEffect(() => {
    const fromUrl = params.get('key')
    if (fromUrl) { localStorage.setItem(KEY_STORE, fromUrl); setKey(fromUrl); navigate('/stats', { replace: true }) }
  }, [params, navigate])

  const load = useCallback(async () => {
    if (!key) return setState({ status: 'nokey' })
    if (!isSupabaseConfigured) return setState({ status: 'error', error: 'Stats only work on the live site.' })
    setState((s) => (s.rows ? { ...s, refreshing: true } : { status: 'loading' }))
    const { data, error } = await supabase.rpc('visit_stats', { p_key: key })
    if (error) return setState({ status: /valid/.test(error.message) ? 'badkey' : 'error', error: error.message })
    setState({ status: 'ready', rows: data, at: new Date() })
  }, [key])

  useEffect(() => {
    load()
    const onShow = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [load])

  const summary = useMemo(() => {
    if (state.status !== 'ready') return null
    const byDay = new Map(state.rows.map((r) => [r.day, r.visits]))
    const today = Date.parse(`${utcDay(new Date())}T00:00:00Z`)
    const days = Array.from({ length: 30 }, (_, i) => { const day = utcDay(new Date(today - (29 - i) * DAY)); return { day, visits: byDay.get(day) ?? 0 } })
    const sum = (list) => list.reduce((n, d) => n + d.visits, 0)
    return { days, today: days[29].visits, week: sum(days.slice(-7)), month: sum(days), all: sum(state.rows) }
  }, [state])

  const forget = () => { localStorage.removeItem(KEY_STORE); setKey(''); setState({ status: 'nokey' }) }

  return (
    <PageShell narrow>
      <header className="page-heading stats-heading">
        <span className="eyebrow"><BarChart3 size={14} /> Private</span>
        <h1>Visitors</h1>
        <p>How many times SecretSanta was opened. Days are in UTC.</p>
      </header>

      {state.status === 'loading' && <div className="card center muted">Loading…</div>}
      {state.status === 'nokey' && <div className="card center">Open this page from your private stats link.</div>}
      {state.status === 'badkey' && <div className="card center">This stats link isn’t valid. <button type="button" className="link-btn" onClick={forget}>Forget it</button></div>}
      {state.status === 'error' && <div className="card center">Couldn’t load the numbers: {state.error}</div>}

      {summary && (
        <>
          <div className="stat-tiles">
            <Tile title="Today" value={summary.today} />
            <Tile title="Last 7 days" value={summary.week} />
            <Tile title="Last 30 days" value={summary.month} />
            <Tile title="All time" value={summary.all} />
          </div>

          <div className="card"><DailyChart days={summary.days} /></div>

          <details className="card stat-table">
            <summary>Every day</summary>
            <table>
              <thead><tr><th scope="col">Day</th><th scope="col">Visits</th></tr></thead>
              <tbody>
                {state.rows.length === 0 && <tr><td colSpan={2} className="muted">No visits yet.</td></tr>}
                {state.rows.map((r) => <tr key={r.day}><td>{label(r.day, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</td><td>{fmt(r.visits)}</td></tr>)}
              </tbody>
            </table>
          </details>

          <div className="stat-foot">
            <button type="button" className="btn btn-ghost btn-sm" onClick={load} disabled={state.refreshing}>
              <RefreshCw size={16} className={state.refreshing ? 'spin' : ''} /> Refresh
            </button>
            <span className="muted small">Updated {state.at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <p className="center small"><button type="button" className="link-btn muted" onClick={forget}>Forget this device</button></p>
        </>
      )}
    </PageShell>
  )
}
