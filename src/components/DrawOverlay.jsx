import { Shuffle } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import Avatar from './Avatar'
import { Confetti } from './Motion'

// Full-screen "shuffling names" moment shown while the draw runs.
// Names cycle quickly; it never shows who has who.
export default function DrawOverlay({ open, participants, done }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (!open || done) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % participants.length), 110)
    return () => clearInterval(timer)
  }, [open, done, participants.length])

  const person = participants[index % participants.length]

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="draw-overlay" role="status" aria-live="polite"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="draw-panel" initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}>
            {done ? (
              <>
                <Confetti />
                <motion.span className="action-icon red big" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
                  <Shuffle size={30} />
                </motion.span>
                <h2>Names drawn!</h2>
                <p className="muted">Everyone can now open their gift to see who they have.</p>
              </>
            ) : (
              <>
                <div className="draw-spinner">
                  <AnimatePresence mode="popLayout">
                    <motion.span key={index} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ duration: 0.1 }}>
                      {person && <Avatar person={person} size={64} />}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <h2>Shuffling names…</h2>
                <p className="muted">Making sure nobody draws themselves.</p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
