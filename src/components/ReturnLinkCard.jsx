// "Your return code": the room code + a private personal code (and a link with both) that gets
// this person back into the room from any phone or browser (there are no accounts, so access
// is otherwise tied to this browser).
import { Check, Copy, KeyRound, Share2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { createReturnLink } from '../lib/api'
import { useAction } from './RoomShell'

// Make (or replace) this person's return code. codes = { room, personal, link }.
export function useReturnCode(room) {
  const { run, busy, error } = useAction()
  const [codes, setCodes] = useState(null)
  const make = useCallback(async () => {
    const token = await run(() => createReturnLink(room))
    if (!token) return
    const link = `${window.location.origin}${window.location.pathname}#/return/${token}`
    const [roomCode, ...rest] = token.split('-')
    setCodes(rest.length ? { room: roomCode, personal: rest.join('-'), link } : { room: room.code, personal: null, link })
  }, [run, room])
  return { codes, make, busy, error }
}

// The two codes, the link and the copy / share buttons.
export function SavedCodes({ room, codes }) {
  const [copied, setCopied] = useState(false)
  const saveText = [`SecretSanta · ${room.name}`, `Room code: ${codes.room}`, codes.personal && `My personal code: ${codes.personal}`, codes.link].filter(Boolean).join('\n')
  const copy = async () => {
    try { await navigator.clipboard.writeText(saveText); setCopied(true); setTimeout(() => setCopied(false), 1800) }
    catch { window.prompt('Copy your return codes:', saveText) }
  }
  const share = () => navigator.share({ title: `My way back into ${room.name}`, text: `${saveText.split('\n').slice(0, -1).join('\n')}\nKeep this private.`, url: codes.link }).catch(() => {})

  return (
    <>
      <div className="return-codes">
        <div><small>Room code</small><strong>{codes.room}</strong></div>
        {codes.personal && <div><small>Your personal code</small><strong className="gold">{codes.personal}</strong></div>}
      </div>
      <label className="return-link-label">
        <small>Or visit with this link</small>
        <input className="return-input" readOnly value={codes.link} onFocus={(e) => e.target.select()} />
      </label>
      <div className="button-row">
        <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>{copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy codes and link</>}</button>
        {typeof navigator.share === 'function' && <button type="button" className="btn btn-ghost btn-sm" onClick={share}><Share2 size={16} /> Save or send to myself</button>}
      </div>
    </>
  )
}

export default function ReturnLinkCard({ room, me }) {
  const { codes, make, busy, error } = useReturnCode(room)
  return (
    <section className="card return-card" aria-labelledby="return-title">
      <div className="return-head">
        <span className="action-icon gold"><KeyRound size={22} /></span>
        <span>
          <strong id="return-title">Your return code</strong>
          <small>Get back in as {me.name} from any phone or browser, even after clearing your history.</small>
        </span>
      </div>

      {!codes ? (
        <button type="button" className="btn btn-dark btn-block" onClick={make} disabled={busy}>
          <KeyRound size={18} /> {busy ? 'Making your code…' : 'Get my return code'}
        </button>
      ) : (
        <>
          <SavedCodes room={room} codes={codes} />
          <p className="muted small">Save them in your notes or send them to yourself. On any phone, open the link, or tap “Get back in” on the Join page and type the two codes. <strong>Keep your personal code private:</strong> anyone with it can enter the room as you.</p>
        </>
      )}
      {!codes && <p className="muted small">Getting a new code turns off any code or link you made before.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  )
}
