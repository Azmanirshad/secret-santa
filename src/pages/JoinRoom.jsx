import { Sparkles, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LEGAL } from '../lib/legal'
import Field, { CountryList, describedBy } from '../components/Field'
import { FadeUp } from '../components/Motion'
import { PageShell, useAction } from '../components/RoomShell'
import { isSupabaseConfigured } from '../lib/supabase'
import { canUseDemo, getGuest, joinRoom, lookupRoom, normaliseCode, saveGuest, startDemo } from '../lib/api'

export default function JoinRoom() {
  const { code: codeParam = '' } = useParams()
  const navigate = useNavigate()
  const guest = getGuest()
  const { run, busy, error, setError } = useAction()
  const [code, setCode] = useState(normaliseCode(codeParam))
  const [name, setName] = useState(guest.name)
  const [country, setCountry] = useState(guest.country)
  const [errors, setErrors] = useState({})
  const [preview, setPreview] = useState(null)

  // Show which room the code belongs to (after a short pause in typing).
  useEffect(() => {
    const clean = normaliseCode(code)
    setPreview(null)
    if (clean.length < 4) return
    let cancelled = false
    const timer = setTimeout(() => {
      lookupRoom(clean).then((room) => !cancelled && setPreview(room)).catch(() => {})
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [code])

  const checkName = () => {
    if (!name.trim()) return 'Add your name so your friends know who you are.'
    if (name.trim().length > 40) return 'Keep your name under 40 characters.'
    return undefined
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = {
      code: normaliseCode(code).length < 4 ? 'Enter the room code your host shared.' : undefined,
      name: checkName(),
    }
    setErrors(found)
    setError('')
    if (found.code) return document.getElementById('code')?.focus()
    if (found.name) return document.getElementById('name')?.focus()
    const person = { name: name.trim(), country: country.trim() }
    const joined = await run(() => joinRoom(normaliseCode(code), person))
    if (joined) {
      saveGuest(person)
      navigate(`/room/${joined}`, { state: { joined: true } })
    }
  }

  const tryDemo = async () => {
    const nameError = checkName()
    if (nameError) {
      setErrors({ name: nameError })
      document.getElementById('name')?.focus()
      return
    }
    const person = { name: name.trim(), country: country.trim() }
    const demo = await run(() => startDemo(person))
    if (demo) {
      saveGuest(person)
      navigate(`/room/${demo}`)
    }
  }

  const codeError = errors.code ?? (error && !isSupabaseConfigured && !preview
    ? `${error} In preview mode, rooms only exist in the browser that created them.`
    : error)

  return (
    <PageShell narrow>
      <FadeUp as="header" className="page-heading">
        <span className="eyebrow">Join a room</span>
        <h1>Join the fun</h1>
        <p>Enter the code your host shared. No account needed.</p>
      </FadeUp>

      <FadeUp as="form" delay={0.1} className="card form-card" onSubmit={submit} noValidate>
        <Field id="code" label="Room code" error={codeError}
          hint={preview ? `You’re joining “${preview.name}” · ${preview.count} ${preview.count === 1 ? 'person' : 'people'} so far` : 'Letters and numbers, like S4NTA24'}>
          <input id="code" className="code-input" value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setErrors((x) => ({ ...x, code: undefined })); setError('') }}
            placeholder="S4NTA24" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12}
            {...describedBy('code', codeError, true)} />
        </Field>
        <div className="field-row">
          <Field id="name" label="Your name" error={errors.name}>
            <input id="name" value={name} onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: undefined })) }}
              placeholder="e.g. Sarah K." autoComplete="given-name" maxLength={60} {...describedBy('name', errors.name)} />
          </Field>
          <Field id="country" label="Country" optional>
            <input id="country" list="country-list" value={country} onChange={(e) => setCountry(e.target.value)}
              placeholder="Start typing…" autoComplete="country-name" />
          </Field>
        </div>
        <CountryList />
        <p className="legal-agree small muted">By continuing you agree to the <Link to="/terms">Terms</Link> and confirm you’re {LEGAL.minimumAge} or older. See how we use your data in our <Link to="/privacy">Privacy Policy</Link>.</p>
        <button type="submit" className="btn btn-red btn-lg btn-block" disabled={busy}>
          {busy ? <span className="spinner small" aria-hidden="true" /> : <Users size={18} />} {busy ? 'Joining…' : 'Join Room'}
        </button>
      </FadeUp>

      <p className="back-in-link small muted">Joined before on another phone? <Link to="/return" state={{ room: normaliseCode(code) }}>Get back in with your personal code</Link></p>

      {canUseDemo && (
        <FadeUp delay={0.2} className="card demo-card">
          <Sparkles size={22} className="gold" />
          <div>
            <strong>Just looking around?</strong>
            <p className="muted small">Open a demo room with five sample friends, then try the draw, reveal, wishlist and chat.</p>
          </div>
          <button type="button" className="btn btn-outline" onClick={tryDemo} disabled={busy}>Try the demo</button>
        </FadeUp>
      )}
    </PageShell>
  )
}
