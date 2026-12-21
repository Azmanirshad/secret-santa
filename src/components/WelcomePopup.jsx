// The pop-up shown once, right after someone creates or joins a room:
//  created → "Invite others" (room code + invite link), plus the host's own way back in
//  joined  → "Save your way back in" (room code + personal code + link)
import { Check, Gift, KeyRound, Link2, Share2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { canUseReturnLinks } from '../lib/api'
import { SavedCodes, useReturnCode } from './ReturnLinkCard'

export default function WelcomePopup({ kind, room, me, inviteLink, onClose }) {
  const dialog = useRef(null)
  const { codes, make, busy, error } = useReturnCode(room)
  const [copied, setCopied] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.querySelector('h2')?.focus() // start at the title, not the close button
    if (canUseReturnLinks && !started.current) { started.current = true; make() }
  }, [make])

  const copyInvite = async () => {
    try { await navigator.clipboard.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 1800) }
    catch { window.prompt('Copy the invite link:', inviteLink) }
  }
  const shareInvite = () => navigator.share({ title: room.name, text: `Join my Secret Santa “${room.name}”! Room code: ${room.code}`, url: inviteLink }).catch(() => {})

  const saveSection = canUseReturnLinks && (
    <div className="popup-save">
      <h3><KeyRound size={18} className="gold" /> {kind === 'created' ? 'Save your own way back in' : 'Save your room details'}</h3>
      <p className="muted small">Use these to get back in as {me.name} from any phone or browser.</p>
      {codes ? <SavedCodes room={room} codes={codes} /> : busy ? <p className="muted small">Making your personal code…</p> : null}
      {error && <p className="form-error" role="alert">{error}</p>}
      <p className="muted small"><strong>Keep your personal code private.</strong> You can make a new one later in your room.</p>
    </div>
  )

  return (
    <dialog ref={dialog} className="popup" aria-labelledby="popup-title" onClose={onClose}>
      <button type="button" className="icon-btn small popup-close" onClick={() => dialog.current.close()} aria-label="Close"><X size={18} /></button>
      {kind === 'created' ? (
        <>
          <span className="action-icon gold"><Gift size={24} /></span>
          <h2 id="popup-title" tabIndex={-1}>Your room is ready! Invite others</h2>
          <p className="muted">Send your friends the link, or tell them the room code.</p>
          <div className="return-codes single"><div><small>Room code</small><strong>{room.code}</strong></div></div>
          <input className="return-input" readOnly value={inviteLink} onFocus={(e) => e.target.select()} aria-label="Invite link" />
          <div className="button-row">
            <button type="button" className="btn btn-red btn-sm" onClick={copyInvite}>{copied ? <><Check size={16} /> Copied</> : <><Link2 size={16} /> Copy invite link</>}</button>
            {typeof navigator.share === 'function' && <button type="button" className="btn btn-ghost btn-sm" onClick={shareInvite}><Share2 size={16} /> Share</button>}
          </div>
          {saveSection}
        </>
      ) : (
        <>
          <span className="action-icon gold"><KeyRound size={24} /></span>
          <h2 id="popup-title" tabIndex={-1}>You’re in, {me.name}!</h2>
          <p className="muted">Save these so you can come back to “{room.name}” any time, from any phone.</p>
          {saveSection || <div className="return-codes single"><div><small>Room code</small><strong>{room.code}</strong></div></div>}
        </>
      )}
      <button type="button" className="btn btn-dark btn-block" onClick={() => dialog.current.close()}>
        {kind === 'created' ? 'Go to my room' : 'I’ve saved it'}
      </button>
    </dialog>
  )
}
