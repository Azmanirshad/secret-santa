// Development-only compositions for marketing images and videos (not in the production build).
// /promo/og  → 1200×630 link preview image (public/og-image.png)
import { Gift, Globe2, Lock, Sparkles } from 'lucide-react'
import { useParams } from 'react-router-dom'
import SantaScene from '../components/SantaScene'
import Reel from './Reel'
import './promo.css'

function Brand({ size = 'md' }) {
  return (
    <div className={`promo-brand promo-brand-${size}`}>
      <span className="brand-mark"><Gift /></span>
      <span>Secret<span className="brand-accent">Santa</span></span>
    </div>
  )
}

function OgImage() {
  return (
    <div className="promo-frame promo-og">
      <div className="promo-og-copy">
        <Brand />
        <h1>Play Secret Santa with friends, <span className="brand-accent">anywhere.</span></h1>
        <ul className="promo-points">
          <li><Globe2 /> Friends in any country</li>
          <li><Lock /> Names drawn privately</li>
          <li><Sparkles /> Free · no sign-up</li>
        </ul>
        <p className="promo-url">azmanirshad.github.io/secret-santa</p>
      </div>
      <div className="promo-og-art"><SantaScene /></div>
    </div>
  )
}

export default function Promo() {
  const { kind } = useParams()
  if (kind === 'og') return <OgImage />
  if (kind === 'reel') return <Reel />
  if (kind === 'feed') return <Reel format="feed" />
  return <p style={{ padding: 40 }}>Unknown composition.</p>
}
