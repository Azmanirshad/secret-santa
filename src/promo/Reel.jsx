// 30-second promo: 9:16 reel (1080×1920) or, with format="feed", 4:5 feed post (1080×1350). Every animation is a CSS animation on one timeline, so a
// recorder can pause them all and seek to any time: window.__seek(seconds).
// Timings match the voice-over script in docs/marketing/reel-script.md.
import { Gift, Globe2, Heart, Lock, MessageCircle, Shuffle, Sparkles } from 'lucide-react'
import { useEffect } from 'react'
import SantaScene from '../components/SantaScene'
import './reel.css'

const shot = (name) => new URL(`./screens/${name}.png`, import.meta.url).href
// Phone screen is 576px wide; screenshots are 780px wide (390pt @2x) → scale 0.7385.
const S = 576 / 780

// Scene boundaries (seconds)
export const SCENES = {
  hook: [0, 3.6], brand: [3.6, 7], create: [7, 12], share: [12, 16.5], draw: [16.5, 21.5], extras: [21.5, 25.5], cta: [25.5, 30],
}

const v = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [`--${k}`, typeof x === 'number' ? `${x}s` : x]))

function Scene({ name, className = '', children }) {
  const [start, end] = SCENES[name]
  return <section className={`reel-scene ${className}`} style={v({ start, end })}>{children}</section>
}

// Something that appears at time `at` with an entrance animation.
function In({ at, as: Tag = 'div', anim = 'up', className = '', style, children }) {
  return <Tag className={`reel-in reel-${anim} ${className}`} style={{ ...v({ at }), ...style }}>{children}</Tag>
}

// A screenshot shown in the phone between `from` and `to`, optionally scrolling.
function Screen({ name, from, to, scroll = [], fade = 0.35 }) {
  // scroll: [[startSec, endSec, fromPx, toPx], ...] in screenshot pixels (before scaling)
  const anims = [`reel-fade-in ${fade}s ease-out ${from}s both`, `reel-fade-out ${fade}s ease-in ${to - fade}s forwards`]
  const style = { animation: anims.join(', ') }
  const first = scroll[0]
  return (
    <div className="reel-screen" style={style}>
      <img src={shot(name)} alt="" style={{
        width: 576,
        transform: `translateY(${first ? -first[2] * S : 0}px)`,
        animation: scroll.map(([a, b], i) => `reel-scroll-${name}-${i} ${b - a}s cubic-bezier(.45,0,.2,1) ${a}s ${i === 0 ? 'both' : 'forwards'}`).join(', ') || 'none',
      }} />
      {scroll.length > 0 && (
        <style>{scroll.map(([, , y0, y1], i) => `@keyframes reel-scroll-${name}-${i} { from { transform: translateY(${-y0 * S}px) } to { transform: translateY(${-y1 * S}px) } }`).join('\n')}</style>
      )}
    </div>
  )
}

function StepTitle({ n, at, icon: Icon, title, sub }) {
  return (
    <div className="reel-step">
      <In at={at} anim="pop" className="reel-step-badge"><Icon /><span>{n}</span></In>
      <In at={at + 0.15} as="h2" className="reel-h2">{title}</In>
      <In at={at + 0.35} as="p" className="reel-sub">{sub}</In>
    </div>
  )
}

const COUNTRIES = [
  ['United Kingdom', -250, -560, 0], ['Sri Lanka', 270, -470, 0.15], ['United States', -270, 330, 0.3],
  ['India', 300, 280, 0.45], ['Spain', -150, 500, 0.6], ['Japan', 230, 560, 0.75],
]

// 4:5 frame is shorter: tags go above the globe and below the headline.
const COUNTRIES_FEED = [
  ['United Kingdom', -280, -470, 0], ['Sri Lanka', 270, -400, 0.15], ['United States', -300, 290, 0.3],
  ['India', 310, 250, 0.45], ['Spain', -140, 410, 0.6], ['Japan', 240, 450, 0.75],
]

export default function Reel({ format = 'reel' }) {
  const feed = format === 'feed'
  useEffect(() => {
    window.__seek = (t) => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000 }
    }
    window.__ready = Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))])
  }, [])

  return (
    <div className={`promo-frame reel reel-${format}`}>
      {/* 1. Hook */}
      <Scene name="hook" className="reel-center">
        <In at={0.1} anim="pop" className="reel-globe"><Globe2 /></In>
        <In at={0.25} as="h1" className="reel-h1">Your friends live</In>
        <In at={0.55} as="h1" className="reel-h1"><span className="accent">all over the world?</span></In>
        <div className="reel-chips">
          {(feed ? COUNTRIES_FEED : COUNTRIES).map(([name, x, y, d]) => (
            <In key={name} at={1.1 + d} anim="pop" className="reel-chip" style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` }}>{name}</In>
          ))}
        </div>
      </Scene>

      {/* 2. Brand */}
      <Scene name="brand" className="reel-center">
        <In at={3.75} anim="pop" className="reel-logo"><Gift /></In>
        <In at={4.0} as="h1" className="reel-wordmark">Secret<span className="accent">Santa</span></In>
        <In at={4.4} as="p" className="reel-lede">Play Secret Santa with friends, <strong>anywhere.</strong></In>
        <In at={4.9} anim="pop" className="reel-pill"><Sparkles /> Free · No sign-up</In>
      </Scene>

      {/* Step titles (above the phone) */}
      <Scene name="create"><StepTitle n="1" at={7.1} icon={Gift} title="Create a room" sub="Takes less than a minute" /></Scene>
      <Scene name="share">
        <StepTitle n="2" at={12.1} icon={Globe2} title="Share the code" sub="Friends join from any country" />
      </Scene>
      <Scene name="draw"><StepTitle n="3" at={16.6} icon={Shuffle} title="Draw names" sub="Private. Nobody gets themselves." /></Scene>
      <Scene name="extras"><StepTitle n="+" at={21.6} icon={Heart} title="Wishlists & secret chat" sub="Know what to buy. Ask anonymously." /></Scene>

      {/* The phone, from step 1 to the extras */}
      <div className="reel-phone-wrap">
        <div className="reel-phone">
          <div className="reel-notch" />
          <div className="reel-display">
            <Screen name="create" from={7} to={12.2} scroll={[[8.2, 11.6, 0, 1400]]} />
            <Screen name="dashboard" from={12} to={17.9} scroll={[[12, 15.8, 300, 700], [16.4, 17.1, 700, 1240]]} />
            <Screen name="drawing" from={17.75} to={19.1} fade={0.2} />
            <Screen name="drawn" from={18.95} to={20.25} fade={0.2} />
            <Screen name="reveal-closed" from={20.1} to={20.75} fade={0.2} />
            <Screen name="reveal-open" from={20.6} to={21.75} fade={0.2} />
            <Screen name="their-wishlist" from={21.6} to={23.7} scroll={[[22.2, 23.4, 0, 300]]} />
            <Screen name="chat" from={23.55} to={25.6} />
            {/* tap on "Draw Names" */}
            <span className="reel-tap" style={{ ...v({ at: 17.25 }), '--tap-y': `${(2240 - 1240) * S}px` }} />
          </div>
        </div>
        {/* floating cards around the phone */}
        <In at={13.0} anim="pop" className="reel-code-chip">S4NTA24</In>
        <In at={22.0} anim="pop" className="reel-float reel-float-left"><Heart /> Wishlists</In>
        <In at={23.8} anim="pop" className="reel-float reel-float-right"><MessageCircle /> Anonymous chat</In>
        <In at={19.2} anim="pop" className="reel-float reel-float-right reel-float-low"><Lock /> Only you see your match</In>
      </div>

      {/* 7. Call to action */}
      <Scene name="cta" className="reel-cta">
        <In at={25.7} anim="pop" className="reel-logo small"><Gift /></In>
        <In at={25.9} as="h1" className="reel-h1">Start your<br /><span className="accent">Secret Santa</span></In>
        <In at={26.3} anim="pop" className="reel-pill"><Sparkles /> Free · No sign-up</In>
        <In at={26.7} className="reel-url">azmanirshad.github.io/secret-santa</In>
        <In at={27.2} anim="pop" className="reel-bio">Link in bio</In>
        <In at={25.6} anim="rise" className="reel-santa"><SantaScene /></In>
      </Scene>
    </div>
  )
}
