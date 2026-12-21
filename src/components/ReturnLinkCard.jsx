// "Save your return link": a private link that gets this person back into the room from any
// phone or browser (there are no accounts, so access is otherwise tied to this browser).
import { Check, Copy, KeyRound, Share2 } from 'lucide-react'
import { useState } from 'react'
import { createReturnLink } from '../lib/api'
import { useAction } from './RoomShell'

export default function ReturnLinkCard({ room, me }) {
  const { run, busy, error } = useAction()
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)

  const make = async () => {
    const token = await run(() => createReturnLink(room))
    if (token) setLink(`${window.location.origin}${window.location.pathname}#/return/${token}`)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800) }
    catch { window.prompt('Copy your return link:', link) }
  }
  const share = () => navigator.share({ title: `My SecretSanta return link (${room.name})`, text: `My private link back into "${room.name}" on SecretSanta. Don't share it.`, url: link }).catch(() => {})

  return (
    <section className="card return-card" aria-labelledby="return-title">
      <div className="return-head">
        <span className="action-icon gold"><KeyRound size={22} /></span>
        <span>
          <strong id="return-title">Your return link</strong>
          <small>Get back in as {me.name} from any phone or browser, even after clearing your history.</small>
        </span>
      </div>

      {!link ? (
        <button type="button" className="btn btn-dark btn-block" onClick={make} disabled={busy}>
          <KeyRound size={18} /> {busy ? 'Making your link…' : 'Get my return link'}
        </button>
      ) : (
        <>
          <input className="return-input" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Your return link" />
          <div className="button-row">
            <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>{copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy</>}</button>
            {typeof navigator.share === 'function' && <button type="button" className="btn btn-ghost btn-sm" onClick={share}><Share2 size={16} /> Save or send to myself</button>}
          </div>
          <p className="muted small">Save it in your notes or send it to yourself. <strong>Keep it private:</strong> anyone with it can enter the room as you. Opening it in another browser moves you there.</p>
        </>
      )}
      {!link && <p className="muted small">Getting a new link turns off any link you made before.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  )
}
