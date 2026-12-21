import { Lock, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import RoomFields, { validateRoom } from '../components/RoomFields'
import { FadeUp } from '../components/Motion'
import { BackBar, PageShell, RoomGate, useAction, useRoom } from '../components/RoomShell'
import { closeRoom, deleteRoom, updateRoom } from '../lib/api'

function SettingsForm() {
  const { code, room, isHost } = useRoom()
  const navigate = useNavigate()
  const { run, busy, error } = useAction()
  const [values, setValues] = useState({
    name: room.name,
    description: room.description,
    date: room.date,
    budget: String(room.budget),
    currency: room.currency,
    maxParticipants: String(room.maxParticipants),
  })
  const [errors, setErrors] = useState({})

  if (!isHost) return <Navigate to={`/room/${code}`} replace />

  const onChange = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    // An existing date that has already passed can be kept; only new past dates are rejected.
    const found = validateRoom(values, { allowPastDate: values.date === room.date })
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) return document.getElementById(`room-${first}`)?.focus()
    const ok = await run(async () => {
      await updateRoom(room, { ...values, name: values.name.trim(), description: values.description.trim() })
      return true
    })
    if (ok) navigate(`/room/${code}`)
  }

  const close = async () => {
    if (!window.confirm('Close this room? Nobody will be able to join, draw or chat any more.')) return
    const ok = await run(async () => { await closeRoom(room); return true })
    if (ok) navigate(`/room/${code}`)
  }

  const remove = async () => {
    const typed = window.prompt(`This permanently deletes the room, everyone's names, the draw, wishlists and chat. It can't be undone.\n\nType the room code (${code}) to confirm.`)
    if (typed === null) return
    if (typed.trim().toUpperCase() !== code.toUpperCase()) return window.alert('The code didn’t match, so nothing was deleted.')
    const ok = await run(async () => { await deleteRoom(room); return true })
    if (ok) navigate('/', { replace: true })
  }

  return (
    <PageShell narrow>
      <FadeUp as="form" className="card form-card" onSubmit={submit} noValidate>
        <BackBar to={`/room/${code}`} title={<h1>Room settings</h1>} />
        <fieldset disabled={busy}>
          <RoomFields values={values} errors={errors} onChange={onChange} />
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="button-row">
          <Link className="btn btn-ghost" to={`/room/${code}`}>Cancel</Link>
          <button type="submit" className="btn btn-red" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </FadeUp>

      {room.status !== 'closed' && (
        <FadeUp as="section" delay={0.1} className="card danger-zone">
          <h2 className="card-subtitle"><Lock size={18} /> Close the room</h2>
          <p className="muted small">Ends the exchange. People can still look at the room, but nobody can join, draw or chat.</p>
          <button type="button" className="btn btn-danger" onClick={close} disabled={busy}>Close room</button>
        </FadeUp>
      )}

      <FadeUp as="section" delay={0.15} className="card danger-zone">
        <h2 className="card-subtitle"><Trash2 size={18} /> Delete the room</h2>
        <p className="muted small">Permanently erases the room and everything in it: names, countries, the draw, wishlists and chat. Use this when the exchange is over or if anyone asks for their data to be removed. Rooms are also deleted automatically 60 days after the exchange date.</p>
        <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>Delete room permanently</button>
      </FadeUp>
    </PageShell>
  )
}

export default function RoomSettings() {
  return <RoomGate><SettingsForm /></RoomGate>
}
