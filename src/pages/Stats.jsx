// Private visit stats for the site owner: /#/stats?key=… (the key is remembered on that device).
import { BarChart3, Eye, Gift, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageShell } from '../components/RoomShell'
import { STATS_KEY_STORE, isSupabaseConfigured, supabase } from '../lib/supabase'

const KEY_STORE = STATS_KEY_STORE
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

const METRICS = {
  visits: { name: 'Visits', unit: ['visit', 'visits'] },
  rooms: { name: 'Rooms', unit: ['room created', 'rooms created'] },
}

function DailyChart({ days }) {
  const [picked, setPicked] = useState(days.length - 1)
  const [metric, setMetric] = useState('visits')
  const m = METRICS[metric]
  const max = Math.max(1, ...days.map((d) => d[metric]))
  const sel = days[picked]
  const unit = (n) => m.unit[n === 1 ? 0 : 1]
  return (
    <figure className={`stat-chart metric-${metric}`}>
      <div className="stat-switch" role="group" aria-label="Show on the chart">
        {Object.entries(METRICS).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={metric === k} onClick={() => setMetric(k)}>{v.name}</button>
        ))}
      </div>
      <figcaption className="stat-chart-head">
        <span>{m.name} per day · last 30 days</span>
        <span className="stat-chart-sel" aria-live="polite"><strong>{fmt(sel[metric])}</strong> {unit(sel[metric])} on {label(sel.day, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
      </figcaption>
      <div className="stat-plot">
        <span className="stat-max" aria-hidden="true">{fmt(max)}</span>
        <div className="stat-bars" role="list">
          {days.map((d, i) => (
            <button key={d.day} type="button" role="listitem" className={`stat-col${i === picked ? ' is-picked' : ''}`}
              onClick={() => setPicked(i)} onMouseEnter={() => setPicked(i)} onFocus={() => setPicked(i)}
              aria-label={`${label(d.day)}: ${d[metric]} ${unit(d[metric])}`}>
              <span className="stat-bar" style={{ height: d[metric] ? `max(3px, ${(d[metric] / max) * 100}%)` : 0 }} />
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
    const byDay = new Map(state.rows.map((r) => [r.day, r]))
    const today = Date.parse(`${utcDay(new Date())}T00:00:00Z`)
    const days = Array.from({ length: 30 }, (_, i) => {
      const day = utcDay(new Date(today - (29 - i) * DAY))
      return { day, visits: byDay.get(day)?.visits ?? 0, rooms: byDay.get(day)?.rooms ?? 0 }
    })
    const totals = (k) => {
      const sum = (list) => list.reduce((n, d) => n + d[k], 0)
      return { today: days[29][k], week: sum(days.slice(-7)), month: sum(days), all: sum(state.rows) }
    }
    return { days, visits: totals('visits'), rooms: totals('rooms') }
  }, [state])

  const forget = () => { localStorage.removeItem(KEY_STORE); setKey(''); setState({ status: 'nokey' }) }

  return (
    <PageShell narrow>
      <header className="page-heading stats-heading">
        <span className="eyebrow"><BarChart3 size={14} /> Private</span>
        <h1>Stats</h1>
        <p>Visits to SecretSanta and rooms created. Days are in UTC.</p>
      </header>

      {state.status === 'loading' && <div className="card center muted">Loading…</div>}
      {state.status === 'nokey' && <div className="card center">Open this page from your private stats link.</div>}
      {state.status === 'badkey' && <div className="card center">This stats link isn’t valid. <button type="button" className="link-btn" onClick={forget}>Forget it</button></div>}
      {state.status === 'error' && <div className="card center">Couldn’t load the numbers: {state.error}</div>}

      {summary && (
        <>
          {[['visits', Eye, 'Visits'], ['rooms', Gift, 'Rooms created']].map(([k, Icon, title]) => (
            <section key={k} className={`stat-group metric-${k}`} aria-label={title}>
              <h2 className="stat-group-title"><Icon size={16} /> {title}</h2>
              <div className="stat-tiles">
                <Tile title="Today" value={summary[k].today} />
                <Tile title="Last 7 days" value={summary[k].week} />
                <Tile title="Last 30 days" value={summary[k].month} />
                <Tile title="All time" value={summary[k].all} />
              </div>
            </section>
          ))}

          <div className="card"><DailyChart days={summary.days} /></div>

          <details className="card stat-table">
            <summary>Every day</summary>
            <table>
              <thead><tr><th scope="col">Day</th><th scope="col">Visits</th><th scope="col">Rooms</th></tr></thead>
              <tbody>
                {state.rows.length === 0 && <tr><td colSpan={3} className="muted">Nothing yet.</td></tr>}
                {state.rows.map((r) => <tr key={r.day}><td>{label(r.day, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</td><td>{fmt(r.visits)}</td><td>{fmt(r.rooms)}</td></tr>)}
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
