import { AlertTriangle, ArrowLeft, SearchX } from 'lucide-react'
import { createContext, useContext, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import SiteHeader from './SiteHeader'
import { normaliseCode, useRoomData } from '../lib/api'
import { isSupabaseConfigured } from '../lib/supabase'

const RoomContext = createContext(null)

// Data for the current /room/:code page (provided by RoomGate).
export function useRoom() {
  return useContext(RoomContext)
}

// Runs an async action and tracks whether it's busy and any error message.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      return await action()
    } catch (err) {
      setError(err.message)
      return undefined
    } finally {
      setBusy(false)
    }
  }
  return { run, busy, error, setError }
}

export function PageShell({ children, narrow = false }) {
  return (
    <div className="page">
      <SiteHeader />
      <main className={`page-body wrap${narrow ? ' narrow' : ''}`}>{children}</main>
    </div>
  )
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

// Wraps every /room/:code page: loads the room, handles unknown rooms and people who haven't joined.
export function RoomGate({ children }) {
  const { code: raw = '' } = useParams()
  const code = normaliseCode(raw)
  const data = useRoomData(code)

  if (data.status === 'loading') return <PageShell narrow><Loading label="Opening your room…" /></PageShell>

  if (data.status === 'error') {
    return (
      <PageShell narrow>
        <div className="card empty-state">
          <AlertTriangle size={40} />
          <h1>Something went wrong</h1>
          <p className="muted">{data.error}</p>
          <button type="button" className="btn btn-red" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </PageShell>
    )
  }

  if (data.status === 'notfound') {
    return (
      <PageShell narrow>
        <div className="card empty-state">
          <SearchX size={40} />
          <h1>Room not found</h1>
          <p>We couldn’t find a room with the code <strong>{code}</strong>. Check the code with your host.</p>
          {!isSupabaseConfigured && (
            <p className="muted">Preview mode: rooms are saved only in the browser that created them.</p>
          )}
          <Link className="btn btn-red" to="/join">Enter a different code</Link>
        </div>
      </PageShell>
    )
  }

  if (data.status === 'notmember') return <Navigate to={`/join/${code}`} replace />

  return <RoomContext.Provider value={{ code, ...data }}>{children}</RoomContext.Provider>
}

export function BackBar({ to, title, children }) {
  return (
    <div className="back-bar">
      <Link to={to} className="icon-btn" aria-label="Back"><ArrowLeft size={20} /></Link>
      <div className="back-bar-title">{title}</div>
      {children}
    </div>
  )
}

export function StatusPill({ status }) {
  const label = { open: 'Active', drawn: 'Names drawn', closed: 'Closed' }[status]
  return <span className={`pill pill-${status}`}>{label}</span>
}
