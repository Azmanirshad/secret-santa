import { Gift } from 'lucide-react'
import { avatarColour, initials } from '../lib/format'

export default function Avatar({ person, size = 40, anonymous = false }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) }
  if (anonymous) {
    return <span className="avatar avatar-secret" style={style} aria-hidden="true"><Gift size={size * 0.45} /></span>
  }
  return (
    <span className="avatar" style={{ ...style, background: avatarColour(person?.id) }} aria-hidden="true">
      {initials(person?.name)}
    </span>
  )
}
