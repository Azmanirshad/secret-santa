// Decorative falling snow. Positions are deterministic so the layout doesn't jump between renders.
const FLAKES = Array.from({ length: 46 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 2 + ((i * 7) % 4),
  duration: 9 + ((i * 13) % 11),
  delay: -((i * 17) % 20),
  opacity: 0.3 + ((i * 11) % 6) / 10,
}))

export default function Snowfall({ count = 46 }) {
  return (
    <div className="snowfall" aria-hidden="true">
      {FLAKES.slice(0, count).map((f, i) => (
        <span
          key={i}
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  )
}
