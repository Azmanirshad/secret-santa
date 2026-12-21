import { motion, useReducedMotion } from 'motion/react'

const ease = [0.22, 1, 0.36, 1]

// Fades and lifts its children in, either when mounted or when scrolled into view.
export function FadeUp({ as = 'div', delay = 0, inView = false, y = 18, children, ...props }) {
  const Tag = motion[as]
  const trigger = inView ? { whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-40px' } } : { animate: { opacity: 1, y: 0 } }
  return (
    <Tag initial={{ opacity: 0, y }} {...trigger} transition={{ duration: 0.55, delay, ease }} {...props}>
      {children}
    </Tag>
  )
}

// Parent + child variants for staggered lists.
export const stagger = (gap = 0.08, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})
export const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
}

// Short celebratory burst. Remount it (change `key`) to fire again.
const COLOURS = ['#C1121F', '#F2C94C', '#2d6a4f', '#FFF8F0', '#ff5a64']
const PIECES = Array.from({ length: 42 }, (_, i) => {
  const angle = (i / 42) * Math.PI * 2 + (i % 3) * 0.2
  const distance = 120 + ((i * 37) % 110)
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance - 60,
    rotate: (i * 73) % 360,
    colour: COLOURS[i % COLOURS.length],
    round: i % 4 === 0,
    delay: (i % 6) * 0.015,
  }
})

export function Confetti() {
  const reduce = useReducedMotion()
  if (reduce) return null
  return (
    <div className="confetti" aria-hidden="true">
      {PIECES.map((p, i) => (
        <motion.span
          key={i}
          style={{ background: p.colour, borderRadius: p.round ? '50%' : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 160], opacity: [1, 1, 0], rotate: p.rotate + 360, scale: 1 }}
          transition={{ duration: 1.6, delay: p.delay, ease: 'easeOut', times: [0, 0.45, 1] }}
        />
      ))}
    </div>
  )
}
