import { useEffect, useRef } from 'react'

// The night forest behind everything: sky, stars, the moon, misty hills and layers of trees that drift at different
// speeds as you scroll, plus fireflies. Pure SVG and CSS; nothing here is clickable.

// A small seeded random so the forest looks the same on every visit
function rng(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

// A jagged line of pine trees along the bottom of a 1440-wide layer
function pines(seed, { base, minH, maxH, step }) {
  const r = rng(seed)
  let d = `M0 900 L0 ${base}`
  for (let x = 0; x <= 1460; ) {
    const w = step * (0.7 + r() * 0.8)
    const h = minH + r() * (maxH - minH)
    d += ` L${x} ${base} L${x + w * 0.5} ${base - h} L${x + w} ${base}`
    x += w * (0.55 + r() * 0.3)
  }
  return `${d} L1440 900 Z`
}

// Rounded canopies (older, broadleaf trees) for the nearest layer
function canopies(seed, { base, minR, maxR }) {
  const r = rng(seed)
  let d = `M0 900 L0 ${base}`
  for (let x = 0; x <= 1480; ) {
    const rad = minR + r() * (maxR - minR)
    d += ` L${x} ${base} A ${rad} ${rad * 0.9} 0 0 1 ${x + rad * 1.6} ${base}`
    x += rad * (1.1 + r() * 0.4)
  }
  return `${d} L1440 900 Z`
}

const STARS = (() => {
  const r = rng(7)
  return Array.from({ length: 90 }, () => ({ x: r() * 1440, y: r() * 420, s: 0.4 + r() * 1.3, d: r() * 6 }))
})()

const FIREFLIES = (() => {
  const r = rng(42)
  return Array.from({ length: 34 }, () => ({ left: r() * 100, top: 35 + r() * 60, delay: -r() * 14, dur: 9 + r() * 10, size: 2 + r() * 3 }))
})()

const LAYERS = [
  { d: pines(3, { base: 560, minH: 60, maxH: 150, step: 46 }), fill: '#163a3a', speed: 0.06 },
  { d: pines(11, { base: 640, minH: 90, maxH: 210, step: 60 }), fill: '#0f2c2b', speed: 0.12 },
  { d: pines(19, { base: 730, minH: 120, maxH: 260, step: 78 }), fill: '#0a201f', speed: 0.2 },
  { d: canopies(29, { base: 820, minR: 50, maxR: 110 }), fill: '#05130f', speed: 0.3 },
]

export default function Forest() {
  const root = useRef(null)
  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => root.current?.style.setProperty('--scroll', String(window.scrollY)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame) }
  }, [])

  return (
    <div ref={root} className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#060b1e" />
            <stop offset="0.45" stopColor="#0d2135" />
            <stop offset="1" stopColor="#123b36" />
          </linearGradient>
          <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#e9fbe5" stopOpacity="0.55" />
            <stop offset="0.35" stopColor="#b8f2d8" stopOpacity="0.18" />
            <stop offset="1" stopColor="#b8f2d8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b6e3d4" stopOpacity="0" />
            <stop offset="0.5" stopColor="#b6e3d4" stopOpacity="0.16" />
            <stop offset="1" stopColor="#b6e3d4" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#sky)" />
        {STARS.map((s, i) => <circle key={i} className="twinkle" style={{ animationDelay: `${-s.d}s` }} cx={s.x} cy={s.y} r={s.s} fill="#e2f7ff" />)}
        <g className="drift" style={{ '--speed': 0.03 }}>
          <circle cx="1080" cy="190" r="240" fill="url(#halo)" />
          <circle cx="1080" cy="190" r="62" fill="#eefcf0" />
          <circle cx="1060" cy="176" r="9" fill="#d5ecd9" /><circle cx="1098" cy="206" r="13" fill="#d5ecd9" /><circle cx="1072" cy="214" r="5" fill="#d5ecd9" />
        </g>
        <path className="drift" style={{ '--speed': 0.04 }} d="M0 600 Q240 470 480 540 T960 500 T1440 560 L1440 900 L0 900 Z" fill="#1b3f45" opacity="0.7" />
        {LAYERS.map((l, i) => (
          <g key={i} className="drift" style={{ '--speed': l.speed }}>
            <path d={l.d} fill={l.fill} />
            {i === 1 && <rect className="mist" y="560" width="2880" height="160" fill="url(#mist)" />}
            {i === 2 && <rect className="mist mist-slow" y="650" width="2880" height="140" fill="url(#mist)" />}
          </g>
        ))}
      </svg>
      {FIREFLIES.map((f, i) => (
        <span key={i} className="firefly" style={{ left: `${f.left}%`, top: `${f.top}%`, width: f.size, height: f.size, animationDelay: `${f.delay}s, ${f.delay / 2}s`, animationDuration: `${f.dur}s, ${f.dur / 3}s` }} />
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,transparent_40%,rgb(2_6_10/0.75))]" />
    </div>
  )
}
