// Site-wide icy backdrop: aurora-like glacier glow, heavy snowfall in four depths
// (far dots, mid dots, spinning six-pointed crystals, near soft flakes) and a frosty haze.
// Purely decorative and fixed behind all content.

// Small deterministic pseudo-random so flakes don't jump between renders.
const rand = (seed) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

const LAYERS = [
  { name: 'far', count: 80, size: [1.5, 3], duration: [16, 26], opacity: [0.4, 0.7] },
  { name: 'mid', count: 50, size: [3, 5.5], duration: [11, 16], opacity: [0.55, 0.9] },
  { name: 'crystal', count: 30, size: [18, 40], duration: [10, 18], opacity: [0.55, 0.95] },
  { name: 'near', count: 14, size: [7, 12], duration: [7, 11], opacity: [0.35, 0.6] },
]

const FLAKES = LAYERS.flatMap((layer, l) =>
  Array.from({ length: layer.count }, (_, i) => {
    const r = (k) => rand(l * 1000 + i * 7 + k)
    const between = ([a, b], k) => a + (b - a) * r(k)
    const duration = between(layer.duration, 3)
    return {
      layer: layer.name,
      left: r(1) * 100,
      size: between(layer.size, 2),
      duration,
      delay: -r(4) * duration, // start mid-fall so the screen is already snowy
      sway: 3 + r(5) * 4,
      drift: (r(6) - 0.5) * 80,
      opacity: between(layer.opacity, 7),
      spin: (8 + r(8) * 14) * (r(9) > 0.5 ? 1 : -1),
    }
  }),
)

// One six-pointed snowflake shape, reused by every crystal.
function SnowflakeSymbol() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }}>
      <symbol id="snowflake" viewBox="-12 -12 24 24">
        <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none">
          {[0, 60, 120].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <line y1="-11" y2="11" />
              <path d="M0 -7 L-3.2 -10 M0 -7 L3.2 -10 M0 7 L-3.2 10 M0 7 L3.2 10 M0 -3.5 L-2 -5.5 M0 -3.5 L2 -5.5 M0 3.5 L-2 5.5 M0 3.5 L2 5.5" />
            </g>
          ))}
        </g>
        <circle r="1.8" fill="currentColor" />
      </symbol>
    </svg>
  )
}

export default function WinterBackground() {
  return (
    <div className="winter-bg" aria-hidden="true">
      <SnowflakeSymbol />
      <div className="glacier-glow" />
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className={`flake flake-${f.layer}`}
          style={{
            left: `${f.left}%`,
            '--drift': `${f.drift}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        >
          {f.layer === 'crystal' ? (
            <b style={{ opacity: f.opacity, animationDuration: `${f.sway}s` }}>
              <svg width={f.size} height={f.size} style={{ animationDuration: `${Math.abs(f.spin)}s`, animationDirection: f.spin < 0 ? 'reverse' : 'normal' }}>
                <use href="#snowflake" />
              </svg>
            </b>
          ) : (
            <i style={{ width: f.size, height: f.size, opacity: f.opacity, animationDuration: `${f.sway}s` }} />
          )}
        </span>
      ))}
      <div className="frost-haze" />
    </div>
  )
}
