import { Gift, Lock, Sparkles, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import GiftBox from '../components/GiftBox'
import Snowfall from '../components/Snowfall'
import { Confetti, FadeUp } from '../components/Motion'
import { PageShell, RoomGate, useRoom } from '../components/RoomShell'
import { money } from '../lib/format'

function RevealCard() {
  const { code, room, recipient } = useRoom()
  const [opened, setOpened] = useState(false)

  return (
    <PageShell narrow>
      <FadeUp as="section" className="card reveal-card" aria-labelledby="reveal-title">
        <Snowfall count={18} />
        <Link to={`/room/${code}`} className="icon-btn reveal-close" aria-label="Back to room"><X size={22} /></Link>

        {!recipient ? (
          <div className="reveal-body">
            <span className="action-icon big"><Lock size={30} /></span>
            <h1 id="reveal-title">Not drawn yet</h1>
            <p className="muted">Your Secret Santa match appears here once the host draws names.</p>
            <Link to={`/room/${code}`} className="btn btn-outline">Back to room</Link>
          </div>
        ) : (
          <div className="reveal-body">
            <button type="button" className={`reveal-gift${opened ? '' : ' is-waiting'}`} onClick={() => setOpened(true)}
              disabled={opened} aria-label="Open your gift">
              <Sparkles className="sparkle s1" size={16} aria-hidden="true" />
              <Sparkles className="sparkle s2" size={12} aria-hidden="true" />
              <GiftBox open={opened} size={160} />
              {opened && <Confetti />}
            </button>
            <h1 id="reveal-title">Your Secret Santa</h1>
            <p className="muted">This is just for you — keep it a secret!</p>
            {room.drawCount > 1 && <p className="pill pill-gold reveal-redrawn">Names were redrawn, so this may be a new match</p>}

            <AnimatePresence mode="wait">
              {opened ? (
                <motion.div key="match" className="match-card" aria-live="polite"
                  initial={{ opacity: 0, y: 24, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.25 }}>
                  <Avatar person={recipient} size={52} />
                  <span>
                    <small>You have</small>
                    <strong>{recipient.name}</strong>
                    {recipient.country && <small>{recipient.country}</small>}
                  </span>
                </motion.div>
              ) : (
                <motion.button key="open" type="button" className="btn btn-red btn-lg" onClick={() => setOpened(true)}
                  exit={{ opacity: 0, scale: 0.9 }} whileTap={{ scale: 0.95 }}>
                  <Gift size={18} /> Open your gift
                </motion.button>
              )}
            </AnimatePresence>

            {opened && (
              <motion.div className="reveal-after" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <Link to={`/room/${code}/wishlist/${recipient.id}`} className="btn btn-dark btn-block">
                  <Gift size={18} /> View Wishlist
                </Link>
                <p className="muted small">Budget: {money(room.budget, room.currency)}</p>
              </motion.div>
            )}
          </div>
        )}
      </FadeUp>
    </PageShell>
  )
}

export default function Reveal() {
  return <RoomGate><RevealCard /></RoomGate>
}
