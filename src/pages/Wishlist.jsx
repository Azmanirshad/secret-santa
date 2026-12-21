import { ExternalLink, Gift, Lock, Plus, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import Field, { describedBy } from '../components/Field'
import { FadeUp } from '../components/Motion'
import { BackBar, PageShell, RoomGate, useAction, useRoom } from '../components/RoomShell'
import { addWish, isSafeLink, removeWish, saveProfile } from '../lib/api'

function WishItems({ items, onRemove, disabled }) {
  if (!items.length) return <p className="muted small">No gift ideas yet.</p>
  return (
    <ul className="wish-list">
      <AnimatePresence initial={false}>
        {items.map((w) => (
          <motion.li key={w.id} className="wish" layout
            initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}>
            <span className="action-icon gold small"><Gift size={16} /></span>
            <div>
              <strong>{w.title}</strong>
              {w.note && <p>{w.note}</p>}
              {w.link && isSafeLink(w.link) && (
                <a href={w.link} target="_blank" rel="noopener noreferrer nofollow">View link <ExternalLink size={14} /></a>
              )}
            </div>
            {onRemove && (
              <button type="button" className="icon-btn small" aria-label={`Remove ${w.title}`} onClick={() => onRemove(w.id)} disabled={disabled}>
                <Trash2 size={16} />
              </button>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}

function Profile({ profile }) {
  if (!profile || !(profile.interests || profile.colours || profile.notes)) return null
  return (
    <dl className="profile">
      {profile.interests && <div><dt>Interests</dt><dd>{profile.interests}</dd></div>}
      {profile.colours && <div><dt>Favourite colours</dt><dd>{profile.colours}</dd></div>}
      {profile.notes && <div><dt>Good to know</dt><dd>{profile.notes}</dd></div>}
    </dl>
  )
}

function MyWishlist() {
  const { code, room, me } = useRoom()
  const items = room.wishlists[me.id] ?? []
  const [profile, setProfile] = useState(room.profiles[me.id] ?? { interests: '', colours: '', notes: '' })
  const [saved, setSaved] = useState(false)
  const [wish, setWish] = useState({ title: '', link: '', note: '' })
  const [errors, setErrors] = useState({})
  const wishAction = useAction()
  const profileAction = useAction()

  const editProfile = (key, value) => {
    setProfile((p) => ({ ...p, [key]: value }))
    setSaved(false)
  }

  const submitWish = async (event) => {
    event.preventDefault()
    const found = {}
    if (!wish.title.trim()) found.title = 'Describe the gift idea.'
    if (wish.link.trim() && !isSafeLink(wish.link.trim())) found.link = 'Links must start with https:// or http://'
    setErrors(found)
    if (found.title) return document.getElementById('wish-title')?.focus()
    if (found.link) return document.getElementById('wish-link')?.focus()
    const ok = await wishAction.run(async () => {
      await addWish(room, me, { title: wish.title.trim(), link: wish.link.trim(), note: wish.note.trim() })
      return true
    })
    if (ok) setWish({ title: '', link: '', note: '' })
  }

  const submitProfile = async (event) => {
    event.preventDefault()
    const ok = await profileAction.run(async () => {
      await saveProfile(room, me, { interests: profile.interests.trim(), colours: profile.colours.trim(), notes: profile.notes.trim() })
      return true
    })
    if (ok) setSaved(true)
  }

  return (
    <PageShell narrow>
      <FadeUp as="section" className="card" aria-labelledby="wish-title-heading">
        <BackBar to={`/room/${code}`} title={<h1 id="wish-title-heading">My wishlist</h1>} />
        <p className="muted small">Only the person who draws you can see this.</p>

        <h2 className="card-subtitle">Gift ideas</h2>
        <WishItems items={items} disabled={wishAction.busy}
          onRemove={(id) => wishAction.run(() => removeWish(room, me, id))} />

        <form className="wish-form" onSubmit={submitWish} noValidate>
          <Field id="wish-title" label="Gift idea" error={errors.title}>
            <input id="wish-title" value={wish.title} onChange={(e) => setWish({ ...wish, title: e.target.value })}
              placeholder="e.g. A cosy scarf" maxLength={100} {...describedBy('wish-title', errors.title)} />
          </Field>
          <div className="field-row">
            <Field id="wish-link" label="Link" optional error={errors.link}>
              <input id="wish-link" type="url" value={wish.link} onChange={(e) => setWish({ ...wish, link: e.target.value })}
                placeholder="https://" maxLength={500} {...describedBy('wish-link', errors.link)} />
            </Field>
            <Field id="wish-note" label="Note" optional>
              <input id="wish-note" value={wish.note} onChange={(e) => setWish({ ...wish, note: e.target.value })}
                placeholder="Size, colour…" maxLength={200} />
            </Field>
          </div>
          {wishAction.error && <p className="form-error" role="alert">{wishAction.error}</p>}
          <button type="submit" className="btn btn-outline" disabled={wishAction.busy}><Plus size={18} /> Add idea</button>
        </form>
      </FadeUp>

      <FadeUp as="form" delay={0.1} className="card form-card" onSubmit={submitProfile}>
        <h2 className="card-subtitle">About me</h2>
        <Field id="interests" label="Interests" optional>
          <input id="interests" value={profile.interests} onChange={(e) => editProfile('interests', e.target.value)} placeholder="e.g. Cooking, football, gaming" maxLength={200} />
        </Field>
        <Field id="colours" label="Favourite colours" optional>
          <input id="colours" value={profile.colours} onChange={(e) => editProfile('colours', e.target.value)} placeholder="e.g. Green, gold" maxLength={100} />
        </Field>
        <Field id="notes" label="Good to know" optional hint="Sizes, allergies, things you don’t like. Don’t add your address.">
          <textarea id="notes" rows={2} value={profile.notes} onChange={(e) => editProfile('notes', e.target.value)} maxLength={300} aria-describedby="notes-hint" />
        </Field>
        {profileAction.error && <p className="form-error" role="alert">{profileAction.error}</p>}
        <motion.button type="submit" className="btn btn-red" disabled={profileAction.busy} whileTap={{ scale: 0.96 }}>
          {saved ? 'Saved ✓' : profileAction.busy ? 'Saving…' : 'Save'}
        </motion.button>
      </FadeUp>
    </PageShell>
  )
}

function TheirWishlist({ personId }) {
  const { code, room, me, recipient } = useRoom()
  const person = room.participants.find((p) => p.id === personId)

  // Only your own match's wishlist is visible to you (the database enforces this too).
  if (!person || recipient?.id !== personId) {
    return (
      <PageShell narrow>
        <div className="card empty-state">
          <Lock size={36} />
          <h1>This wishlist is private</h1>
          <p className="muted">You can only see the wishlist of the person you’re buying for.</p>
          <Link className="btn btn-outline" to={`/room/${code}`}>Back to room</Link>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell narrow>
      <FadeUp as="section" className="card" aria-labelledby="their-wishlist">
        <BackBar to={`/room/${code}/reveal`} title={<h1 id="their-wishlist">Wishlist</h1>} />
        <div className="person-header">
          <Avatar person={person} size={52} />
          <span><strong>{person.name}</strong><small>{person.country || 'Somewhere festive'}</small></span>
        </div>
        <Profile profile={room.profiles[person.id]} />
        <h2 className="card-subtitle">Gift ideas</h2>
        <WishItems items={room.wishlists[person.id] ?? []} />
        {person.id !== me.id && (
          <p className="muted small">Have a question? Ask in the <Link to={`/room/${code}/chat`}>room chat</Link> as a Secret Santa.</p>
        )}
      </FadeUp>
    </PageShell>
  )
}

export default function Wishlist() {
  const { personId } = useParams()
  return <RoomGate>{personId ? <TheirWishlist personId={personId} /> : <MyWishlist />}</RoomGate>
}
