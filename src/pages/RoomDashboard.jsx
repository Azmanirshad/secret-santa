import { CalendarDays, Check, ChevronRight, Copy, Gift, Heart, Link2, Lock, LogOut, MessageCircle, Settings, Shuffle, UserPlus, Wallet, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Avatar from '../components/Avatar'
import DrawOverlay from '../components/DrawOverlay'
import { rise, stagger } from '../components/Motion'
import { BackBar, PageShell, RoomGate, StatusPill, useAction, useRoom } from '../components/RoomShell'
import { countdownLabel, daysUntil, longDate, money } from '../lib/format'
import { addSampleFriends, canAddSamples, canUseReturnLinks, drawNames, leaveRoom, removeParticipant } from '../lib/api'
import ReturnLinkCard from '../components/ReturnLinkCard'
import WelcomePopup from '../components/WelcomePopup'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function useCopy() {
  const [copied, setCopied] = useState('')
  const copy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(''), 1800)
    } catch {
      window.prompt('Copy this:', text)
    }
  }
  return [copied, copy]
}

function Dashboard() {
  const { code, room, me, isHost, recipient } = useRoom()
  const location = useLocation()
  const navigate = useNavigate()
  const [copied, copy] = useCopy()
  const { run, busy, error } = useAction()
  const [notice, setNotice] = useState(
    location.state?.returned ? `Welcome back, ${me.name}! You’re in the room as yourself.` : '',
  )
  // Shown once after creating or joining; clearing the history state stops it coming back on refresh.
  const [popup, setPopup] = useState(location.state?.created ? 'created' : location.state?.joined ? 'joined' : null)
  const closePopup = () => { setPopup(null); navigate(location.pathname, { replace: true, state: {} }) }
  const [drawing, setDrawing] = useState(null) // null | 'shuffling' | 'done'

  const inviteLink = `${window.location.origin}${window.location.pathname}#/join/${code}`
  const host = room.participants.find((p) => p.id === room.hostId)
  const days = daysUntil(room.date)
  const wishCount = room.wishlists[me.id]?.length ?? 0
  const lastMessage = room.messages.at(-1)
  const lastAuthor = lastMessage && room.participants.find((p) => p.id === lastMessage.authorId)
  const canDraw = room.participants.length >= 3

  const draw = async () => {
    if (room.status === 'drawn' && !window.confirm('Redraw names? Everyone gets a new match, and the old matches are replaced.')) return
    setDrawing('shuffling')
    // Let the shuffle play for a moment, even when the server answers instantly.
    const [result] = await Promise.all([run(async () => { await drawNames(room); return true }), sleep(1600)])
    if (!result) return setDrawing(null)
    setDrawing('done')
    await sleep(1800)
    setDrawing(null)
    setNotice('Names are drawn! Everyone can now see who they’re buying for.')
  }

  const remove = async (person) => {
    const afterDraw = room.status === 'drawn'
    const left = room.participants.length - 1
    const what = !afterDraw ? ''
      : left >= 3 ? '\n\nNames will be redrawn for everyone else, so everyone gets a new match.'
      : '\n\nOnly 2 people would be left, so the draw will be cancelled until more people join.'
    if (!window.confirm(`Remove ${person.name} from the room?${what}\n\nThey won’t be able to join this room again.`)) return
    const result = await run(() => removeParticipant(room, person.id))
    if (result === 'redrawn') setNotice(`${person.name} was removed and names were redrawn. Everyone has a new match.`)
    else if (result === 'reopened') setNotice(`${person.name} was removed. The draw was cancelled because fewer than 3 people are left.`)
    else if (result) setNotice(`${person.name} was removed from the room.`)
  }

  return (
    <PageShell>
      {popup && <WelcomePopup kind={popup} room={room} me={me} inviteLink={inviteLink} onClose={closePopup} />}
      <DrawOverlay open={drawing !== null} done={drawing === 'done'} participants={room.participants} />
      <motion.div className="dashboard" variants={stagger(0.08)} initial="hidden" animate="show">
        <motion.section variants={rise} className="card room-card" aria-labelledby="room-title">
          <BackBar to="/" title={<><h1 id="room-title">{room.name}</h1><StatusPill status={room.status} /></>}>
            {isHost && (
              <Link to={`/room/${code}/settings`} className="icon-btn" aria-label="Room settings"><Settings size={20} /></Link>
            )}
          </BackBar>

          <AnimatePresence>
            {notice && (
              <motion.div className="notice" role="status"
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <Check size={18} /> <span>{notice}</span>
                <button type="button" className="icon-btn small" onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button>
              </motion.div>
            )}
          </AnimatePresence>
          {room.description && <p className="room-description">{room.description}</p>}

          <div className="code-box">
            <small>Room Code</small>
            <div className="code-row">
              <span className="code-value shimmer">{code}</span>
              <motion.button type="button" className="icon-btn" onClick={() => copy('code', code)} aria-label="Copy room code" whileTap={{ scale: 0.85 }}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={copied === 'code' ? 'done' : 'copy'} initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
                    {copied === 'code' ? <Check size={20} /> : <Copy size={20} />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
            <small>Share this code with your friends</small>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy('link', inviteLink)}>
              {copied === 'link' ? <><Check size={16} /> Link copied</> : <><Link2 size={16} /> Copy invite link</>}
            </button>
          </div>

          <div className="section-row">
            <h2>Participants ({room.participants.length})</h2>
            <span className={room.participants.length >= room.maxParticipants ? 'pill pill-gold' : 'muted'}
              title="People in the room / room size limit">
              {room.participants.length >= room.maxParticipants ? 'Full · ' : ''}{room.participants.length} / {room.maxParticipants}
            </span>
          </div>
          {isHost && room.status === 'open' && room.participants.length >= room.maxParticipants && (
            <p className="muted small room-full-note">
              The room is full, so nobody else can join. <Link to={`/room/${code}/settings`}>Change the size limit</Link>
            </p>
          )}
          <ul className="people">
            <AnimatePresence initial={false}>
              {room.participants.map((p) => (
                <motion.li key={p.id} layout
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16, transition: { duration: 0.2 } }}>
                  <Avatar person={p} />
                  <span className="person-name">
                    <strong>{p.name}{p.id === me.id && ' (you)'}</strong>
                    <small>{p.country || 'Somewhere festive'}{p.isSample && ' · sample'}</small>
                  </span>
                  {p.id === room.hostId && <span className="pill pill-gold">Host</span>}
                  {isHost && room.status !== 'closed' && p.id !== room.hostId && (
                    <button type="button" className="icon-btn small" aria-label={`Remove ${p.name}`} disabled={busy}
                      onClick={() => remove(p)}>
                      <X size={16} />
                    </button>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <dl className="details">
            <div><dt><Wallet size={18} /> Budget</dt><dd>{money(room.budget, room.currency)}</dd></div>
            <div><dt><CalendarDays size={18} /> Exchange Date</dt><dd>{longDate(room.date)}</dd></div>
            <div>
              <dt><Lock size={18} /> Draw Status</dt>
              <dd><span className={`pill ${room.status === 'open' ? 'pill-green' : 'pill-muted'}`}>{room.status === 'open' ? 'Not drawn yet' : 'Drawn'}</span></dd>
            </div>
          </dl>

          {error && <p className="form-error" role="alert">{error}</p>}

          {isHost && room.status !== 'closed' && (
            <div className="host-actions">
              <motion.button type="button" className={`btn btn-red btn-lg btn-block${canDraw && room.status === 'open' ? ' glow' : ''}`}
                onClick={draw} disabled={!canDraw || busy} whileTap={{ scale: 0.97 }}>
                <Shuffle size={18} /> {room.status === 'drawn' ? 'Redraw Names' : 'Draw Names'}
              </motion.button>
              {!canDraw && <p className="muted small center">You need at least 3 people to draw names.</p>}
              {canAddSamples && room.status === 'open' && room.participants.length < room.maxParticipants && (
                <button type="button" className="btn btn-ghost btn-block" disabled={busy}
                  onClick={() => run(async () => {
                    const n = await addSampleFriends(room)
                    setNotice(n ? `Added ${n} sample friends.` : 'All sample friends are already here.')
                  })}>
                  <UserPlus size={18} /> Add sample friends (for testing)
                </button>
              )}
            </div>
          )}
          {!isHost && room.status === 'open' && (
            <p className="waiting"><span className="dots">Waiting for {host?.name ?? 'the host'} to draw names</span></p>
          )}
          {room.status === 'closed' && <p className="waiting">This room is closed.</p>}
        </motion.section>

        <motion.aside className="side-stack" variants={stagger(0.08, 0.1)}>
          <motion.div variants={rise} className="card countdown-card">
            <motion.span className="countdown-number" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 12, delay: 0.3 }}>
              {Math.max(days, 0)}
            </motion.span>
            <span>
              <strong>{countdownLabel(days)}</strong>
              <small>Exchange on {longDate(room.date)}</small>
            </span>
          </motion.div>

          <motion.div variants={rise}>
            {room.status === 'drawn' && recipient ? (
              <Link to={`/room/${code}/reveal`} className="card action-card highlight">
                <span className="action-icon red jiggle"><Gift size={22} /></span>
                <span>
                  <strong>Your Secret Santa</strong>
                  <small>{room.drawCount > 1 ? 'Names were redrawn. Check your new match' : 'Open your gift to see who you have'}</small>
                </span>
                <ChevronRight size={20} />
              </Link>
            ) : (
              <div className="card action-card is-disabled" aria-disabled="true">
                <span className="action-icon"><Lock size={22} /></span>
                <span><strong>Your Secret Santa</strong><small>Unlocks after the draw</small></span>
              </div>
            )}
          </motion.div>

          <motion.div variants={rise}>
            <Link to={`/room/${code}/wishlist`} className="card action-card">
              <span className="action-icon gold"><Heart size={22} /></span>
              <span>
                <strong>My wishlist</strong>
                <small>{wishCount ? `${wishCount} gift idea${wishCount > 1 ? 's' : ''}` : 'Add gift ideas for your Santa'}</small>
              </span>
              <ChevronRight size={20} />
            </Link>
          </motion.div>

          <motion.div variants={rise}>
            <Link to={`/room/${code}/chat`} className="card action-card">
              <span className="action-icon green"><MessageCircle size={22} /></span>
              <span>
                <strong>Room Chat</strong>
                <small className="truncate">
                  {lastMessage ? `${lastMessage.anonymous ? 'A Secret Santa' : lastMessage.mine ? 'You' : lastAuthor?.name ?? 'Someone'}: ${lastMessage.text}` : 'Say hello to the group'}
                </small>
              </span>
              <ChevronRight size={20} />
            </Link>
          </motion.div>

          {canUseReturnLinks && (
            <motion.div variants={rise}><ReturnLinkCard room={room} me={me} /></motion.div>
          )}

          {!isHost && room.status === 'open' && (
            <motion.button variants={rise} type="button" className="btn btn-ghost btn-block" disabled={busy}
              onClick={() => window.confirm('Leave this room?') && run(async () => { await leaveRoom(room); navigate('/') })}>
              <LogOut size={18} /> Leave room
            </motion.button>
          )}
        </motion.aside>
      </motion.div>
    </PageShell>
  )
}

export default function RoomDashboard() {
  return <RoomGate><Dashboard /></RoomGate>
}
