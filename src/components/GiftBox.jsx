import { motion } from 'motion/react'

// Red gift with a gold ribbon. When `open`, the lid lifts off.
export default function GiftBox({ open = false, size = 150 }) {
  return (
    <svg className="gift-box" width={size} height={size} viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <linearGradient id="boxRed" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d62839" />
          <stop offset="1" stopColor="#8d0f1a" />
        </linearGradient>
      </defs>
      <rect x="28" y="70" width="104" height="80" rx="8" fill="url(#boxRed)" />
      <rect x="72" y="70" width="16" height="80" fill="#F2C94C" />
      <g fill="#F2C94C" opacity=".8">
        <circle cx="46" cy="94" r="2.5" /><circle cx="112" cy="122" r="2.5" /><circle cx="50" cy="132" r="2" /><circle cx="110" cy="88" r="2" />
      </g>
      <motion.g
        animate={open ? { y: -46, rotate: -14, opacity: 0.9 } : { y: 0, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 14 }}
        style={{ originX: '80px', originY: '62px' }}
      >
        <rect x="20" y="50" width="120" height="26" rx="7" fill="#e63946" />
        <rect x="72" y="50" width="16" height="26" fill="#F2C94C" />
        <path d="M80 50 C62 22 36 30 48 48 C54 56 70 54 80 50 Z" fill="#F2C94C" />
        <path d="M80 50 C98 22 124 30 112 48 C106 56 90 54 80 50 Z" fill="#F2C94C" />
        <circle cx="80" cy="50" r="7" fill="#d4a017" />
      </motion.g>
    </svg>
  )
}
