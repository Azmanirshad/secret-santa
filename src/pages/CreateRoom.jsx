import { Gift } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LEGAL } from '../lib/legal'
import Field, { CountryList, describedBy } from '../components/Field'
import RoomFields, { validateRoom } from '../components/RoomFields'
import { FadeUp } from '../components/Motion'
import { PageShell, useAction } from '../components/RoomShell'
import { guessCurrency } from '../lib/format'
import { createRoom, getGuest, nextChristmas, saveGuest } from '../lib/api'

function validatePerson(values) {
  const errors = {}
  if (!values.hostName.trim()) errors.hostName = 'Tell your friends who you are.'
  else if (values.hostName.trim().length > 40) errors.hostName = 'Keep your name under 40 characters.'
  if (values.country.length > 60) errors.country = 'That country name is too long.'
  return errors
}

export default function CreateRoom() {
  const navigate = useNavigate()
  const guest = getGuest()
  const { run, busy, error } = useAction()
  const [values, setValues] = useState({
    name: '',
    description: '',
    date: nextChristmas(),
    budget: '25',
    currency: guessCurrency(),
    maxParticipants: '20',
    hostName: guest.name,
    country: guest.country,
  })
  const [errors, setErrors] = useState({})

  const onChange = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = { ...validateRoom(values), ...validatePerson(values) }
    setErrors(found)
    const first = Object.keys(found).find((k) => found[k])
    if (first) {
      document.getElementById(first === 'hostName' || first === 'country' ? first : `room-${first}`)?.focus()
      return
    }
    const clean = {
      ...values,
      name: values.name.trim(),
      description: values.description.trim(),
      hostName: values.hostName.trim(),
      country: values.country.trim(),
    }
    const code = await run(() => createRoom(clean))
    if (code) {
      saveGuest({ name: clean.hostName, country: clean.country })
      navigate(`/room/${code}`, { state: { created: true } })
    }
  }

  return (
    <PageShell narrow>
      <FadeUp as="header" className="page-heading">
        <span className="eyebrow">New room</span>
        <h1>Create your Secret Santa room</h1>
        <p>Takes less than a minute. You’ll get a code to share with your friends.</p>
      </FadeUp>

      <FadeUp as="form" delay={0.1} className="card form-card" onSubmit={submit} noValidate>
        <fieldset disabled={busy}>
          <legend>The exchange</legend>
          <RoomFields values={values} errors={errors} onChange={onChange} />
        </fieldset>

        <fieldset disabled={busy}>
          <legend>About you</legend>
          <p className="muted small">You’ll be the host. You join the draw like everyone else, and you can’t see anyone’s match.</p>
          <div className="field-row">
            <Field id="hostName" label="Your name" error={errors.hostName}>
              <input id="hostName" value={values.hostName} onChange={(e) => onChange('hostName', e.target.value)}
                placeholder="e.g. Alex" autoComplete="given-name" maxLength={60} {...describedBy('hostName', errors.hostName)} />
            </Field>
            <Field id="country" label="Country" optional error={errors.country}>
              <input id="country" list="country-list" value={values.country} onChange={(e) => onChange('country', e.target.value)}
                placeholder="Start typing…" autoComplete="country-name" {...describedBy('country', errors.country)} />
            </Field>
          </div>
          <CountryList />
        </fieldset>

        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="legal-agree small muted">By continuing you agree to the <Link to="/terms">Terms</Link> and confirm you’re {LEGAL.minimumAge} or older. See how we use your data in our <Link to="/privacy">Privacy Policy</Link>.</p>
        <button type="submit" className="btn btn-red btn-lg btn-block" disabled={busy}>
          {busy ? <span className="spinner small" aria-hidden="true" /> : <Gift size={18} />} {busy ? 'Creating…' : 'Create Room'}
        </button>
      </FadeUp>
    </PageShell>
  )
}
