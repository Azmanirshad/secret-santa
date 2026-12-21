// Getting back into a room from another phone or browser:
//  /#/return/<room code>-<personal code>  (the saved link) → straight back in
//  /#/return                              → type the room code and personal code
import { KeyRound, LogIn } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Field, { describedBy } from '../components/Field'
import { PageShell, useAction } from '../components/RoomShell'
import { canUseReturnLinks, normaliseCode, openReturnLink } from '../lib/api'

const cleanPersonal = (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
const showPersonal = (value) => { const c = cleanPersonal(value); return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c }

export default function Return() {
  const { token } = useParams()
  return token ? <OpenLink token={token} /> : <EnterCodes />
}

function OpenLink({ token }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    openReturnLink(token)
      .then((code) => navigate(`/room/${code}`, { replace: true, state: { returned: true } }))
      .catch((err) => setError(err.message))
  }, [token, navigate])

  return (
    <PageShell narrow>
      <div className="card center return-page">
        <span className="action-icon gold"><KeyRound size={24} /></span>
        {!error ? (
          <>
            <h1>Getting you back in…</h1>
            <p className="muted">Opening your room.</p>
          </>
        ) : (
          <>
            <h1>That didn’t work</h1>
            <p role="alert">{error}</p>
            <Link className="btn btn-red" to="/return">Type my codes instead</Link>
            <Link className="btn btn-ghost" to="/join">Join with a room code</Link>
          </>
        )}
      </div>
    </PageShell>
  )
}

function EnterCodes() {
  const navigate = useNavigate()
  const location = useLocation()
  const { run, busy, error } = useAction()
  const [room, setRoom] = useState(location.state?.room ?? '')
  const [personal, setPersonal] = useState('')
  const [errors, setErrors] = useState({})
  const personalError = errors.personal ?? (error || undefined)

  const submit = async (event) => {
    event.preventDefault()
    const found = {
      room: normaliseCode(room).length < 4 ? 'Enter the room code.' : undefined,
      personal: cleanPersonal(personal).length !== 8 ? 'Your personal code has 8 letters and numbers, like K7QM-2XPA.' : undefined,
    }
    setErrors(found)
    if (found.room) return document.getElementById('room')?.focus()
    if (found.personal) return document.getElementById('personal')?.focus()
    const code = await run(() => openReturnLink(`${normaliseCode(room)}-${cleanPersonal(personal)}`))
    if (code) navigate(`/room/${code}`, { replace: true, state: { returned: true } })
  }

  return (
    <PageShell narrow>
      <header className="page-heading">
        <span className="eyebrow">Already joined?</span>
        <h1>Get back in</h1>
        <p>Use the room code and the personal code you saved from your room.</p>
      </header>
      <form className="card form-card return-form" onSubmit={submit} noValidate>
        <Field id="room" label="Room code" error={errors.room}>
          <input id="room" className="code-input" value={room} maxLength={12} placeholder="XSSHYP"
            autoComplete="off" autoCapitalize="characters" spellCheck={false}
            onChange={(e) => { setRoom(e.target.value.toUpperCase()); setErrors((x) => ({ ...x, room: undefined })) }}
            {...describedBy('room', errors.room)} />
        </Field>
        <Field id="personal" label="Your personal code" error={personalError} hint="8 letters and numbers. Only you have it.">
          <input id="personal" className="code-input" value={personal} maxLength={9} placeholder="K7QM-2XPA"
            autoComplete="off" autoCapitalize="characters" spellCheck={false}
            onChange={(e) => { setPersonal(showPersonal(e.target.value)); setErrors((x) => ({ ...x, personal: undefined })) }}
            {...describedBy('personal', personalError, true)} />
        </Field>
        <button type="submit" className="btn btn-red btn-lg btn-block" disabled={busy || !canUseReturnLinks}>
          {busy ? <span className="spinner small" aria-hidden="true" /> : <LogIn size={18} />} {busy ? 'Checking…' : 'Get back in'}
        </button>
        {!canUseReturnLinks && <p className="muted small">Return codes work on the live site.</p>}
        <p className="muted small">No personal code? Open the room in the browser you joined from, tap “Get my return code”, and save it.</p>
      </form>
    </PageShell>
  )
}
