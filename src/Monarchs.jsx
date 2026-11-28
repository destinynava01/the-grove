import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { unroll } from './unroll'
import { rng } from './random'
import { GAME, MONARCHS } from './monarchLore'

// The Four Monarchs: their banners hang side by side. Hover (or tap) one and their world takes over: fire scorches the
// other banners, water soaks them, gold gilds them, vines grow over them. Click a banner to unroll its notes.

const PARTICLES = (() => {
  const r = rng(77)
  return Array.from({ length: 36 }, () => ({ x: r() * 100, d: r() * 6, s: 0.6 + r() * 0.9, t: 4 + r() * 5 }))
})()

export function MonarchsPage() {
  const [hover, setHover] = useState(null)
  const [open, setOpen] = useState(null)
  const shown = MONARCHS.find((m) => m.id === (hover ?? open))
  const world = shown?.world ?? 'none'
  const opened = MONARCHS.find((m) => m.id === open)
  return (
    <>
      <a href="#/memories" className="mt-8 inline-block font-display text-sm tracking-[0.25em] text-moss/80 hover:text-moss">← BACK TO THE MEMORY GLADE</a>
      <header className="rise mt-4">
        <p className="font-display text-xs tracking-[0.5em] text-moss/70">A GAME I ALWAYS WANTED TO MAKE</p>
        <h1 className="glow-title mt-2 text-4xl sm:text-6xl">{GAME.title}</h1>
        <p className="mt-2 text-xl italic text-lichen/80">{GAME.tagline}</p>
        <p className="mt-3 text-lg text-lichen/65">Routes: {GAME.routes.join(' · ')}.</p>
      </header>

      <section className={`crowns world-${world} mt-8`} onMouseLeave={() => setHover(null)}>
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter id="heat-haze" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.06" numOctaves="2" seed="3">
              <animate attributeName="baseFrequency" dur="6s" values="0.012 0.06;0.016 0.09;0.012 0.06" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="9" />
          </filter>
          <filter id="water-ripple" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="turbulence" baseFrequency="0.008 0.025" numOctaves="2" seed="8">
              <animate attributeName="baseFrequency" dur="9s" values="0.008 0.025;0.011 0.018;0.008 0.025" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="12" />
          </filter>
        </svg>
        <div className="crowns-sky" aria-hidden="true" />
        {['fire', 'water', 'gold', 'land'].map((w) => (
          <div key={w} className={`crowns-fx fx-${w}`} aria-hidden="true">
            {PARTICLES.map((p, i) => <i key={i} style={{ left: `${p.x}%`, animationDelay: `${-p.d}s`, animationDuration: `${p.t}s`, '--s': p.s }} />)}
          </div>
        ))}
        <div className="relative z-[2] grid grid-cols-2 gap-x-4 gap-y-8 px-4 pb-8 pt-6 sm:grid-cols-4 sm:gap-6 sm:px-8">
          {MONARCHS.map((m, i) => (
            <motion.button key={m.id} type="button" initial={{ opacity: 0, y: -40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.1 + i * 0.12 }} className={`banner ${shown?.id === m.id ? 'active' : ''} ${open === m.id ? 'open' : ''}`}
              onMouseEnter={() => setHover(m.id)} onFocus={() => setHover(m.id)} onBlur={() => setHover(null)}
              onClick={() => setOpen((o) => (o === m.id ? null : m.id))} aria-pressed={open === m.id} aria-label={`${m.name}, ${m.title}: show notes`}>
              <Banner m={m} />
              <span className="mt-2 block font-display text-lg font-bold text-white">{m.name}</span>
              <span className="block font-display text-[0.7rem] tracking-[0.25em] text-lichen/60">{m.title.toUpperCase()}</span>
            </motion.button>
          ))}
        </div>
      </section>

      <AnimatePresence mode="wait">{opened && <Scroll key={opened.id} m={opened} onClose={() => setOpen(null)} />}</AnimatePresence>
      {!opened && <p className="mt-4 text-center italic text-lichen/50">Hover a banner to step into their world. Click it to read the notes inside.</p>}
    </>
  )
}

// The unrolled banner: a parchment of notes, with spoilers folded away
function Scroll({ m, onClose }) {
  return (
    <motion.article className="monarch-scroll mt-6" {...unroll} style={{ ...unroll.style, '--trim': m.colors.trim, '--cloth': m.colors.cloth }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#2b1d12]">{m.name}</h2>
          <p className="font-display text-sm tracking-[0.2em] text-[#6b4a2b]">{m.title.toUpperCase()}</p>
          <p className="mt-1 text-lg italic text-[#5a4330]">{m.realm} · the crown: <b>{m.crown}</b></p>
        </div>
        <button type="button" onClick={onClose} className="rounded-full border border-[#6b4a2b]/40 px-4 py-1 font-display text-sm text-[#5a4330] hover:bg-[#6b4a2b]/10">Roll it up</button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {m.notes.map(([head, text]) => (
          <section key={head}>
            <h3 className="font-display text-sm font-bold tracking-[0.15em] text-[#7a2e1e]">{head.toUpperCase()}</h3>
            <p className="mt-1 text-lg leading-relaxed text-[#3a2a1c]">{text}</p>
          </section>
        ))}
      </div>
      {m.spoilers.length > 0 && (
        <div className="mt-5 space-y-2">
          {m.spoilers.map(([head, text]) => (
            <details key={head} className="spoiler">
              <summary className="cursor-pointer font-display text-sm font-bold tracking-[0.15em] text-[#7a2e1e]">⚠ SPOILER · {head.toUpperCase()}</summary>
              <p className="mt-2 text-lg leading-relaxed text-[#3a2a1c]">{text}</p>
            </details>
          ))}
        </div>
      )}
    </motion.article>
  )
}

// A hanging banner with its monarch's crest, plus the marks other worlds leave on it (scorch, soak, gilt, vines)
function Banner({ m }) {
  const { cloth, deep, trim } = m.colors
  const shape = 'M14 20 L106 20 L106 168 L60 194 L14 168 Z'
  const clip = `clip-${m.id}`
  return (
    <svg viewBox="0 0 120 204" className="banner-svg mx-auto block w-full max-w-[190px] overflow-visible" aria-hidden="true">
      <defs><clipPath id={clip}><path d={shape} /></clipPath></defs>
      <rect x="4" y="12" width="112" height="7" rx="3.5" fill="#5a3d22" stroke="#241a17" strokeWidth="1.2" />
      <circle cx="5" cy="15.5" r="5" fill={trim} stroke="#241a17" strokeWidth="1" /><circle cx="115" cy="15.5" r="5" fill={trim} stroke="#241a17" strokeWidth="1" />
      <g className="banner-cloth">
        <path d={shape} fill={cloth} stroke="#241a17" strokeWidth="1.5" />
        <g clipPath={`url(#${clip})`}>
          <path d="M14 20 L40 20 L36 194 L14 194 Z" fill="#000" opacity="0.12" />
          <path d="M20 26 L100 26 L100 164 L60 187 L20 164 Z" fill="none" stroke={trim} strokeWidth="2" />
          <Crest id={m.id} trim={trim} deep={deep} />
          {/* marks left by the other monarchs' worlds */}
          <g className="mark mark-fire">
            <path d="M0 150 L14 140 L22 156 L34 138 L44 158 L56 142 L66 160 L78 140 L90 158 L102 138 L120 152 L120 204 L0 204 Z" fill="#160b05" opacity="0.88" />
            <path d="M0 24 L10 34 L4 52 L12 70 L0 86 Z M120 30 L110 44 L116 62 L108 78 L120 96 Z" fill="#160b05" opacity="0.7" />
            {[[30, 150], [62, 156], [92, 148], [12, 60]].map(([x, y]) => <circle key={x} className="ember-dot" cx={x} cy={y} r="1.6" fill="#ff8a3d" />)}
          </g>
          <g className="mark mark-water">
            <rect width="120" height="204" fill="#0b2a44" opacity="0.32" />
            {[24, 46, 70, 94].map((x, i) => <path key={x} d={`M${x} 20 Q${x + 2} ${70 + i * 10} ${x - 1} ${120 + i * 14}`} stroke="#bfe6ff" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />)}
          </g>
          <g className="mark mark-gold">
            <path d={shape} fill="none" stroke="#ffd966" strokeWidth="5" opacity="0.85" />
            {[[30, 40], [86, 60], [48, 150], [94, 130], [22, 110]].map(([x, y], i) => <path key={i} className="twinkle" style={{ animationDelay: `${-i}s` }} d={`M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2} Z`} fill="#fff4c2" />)}
          </g>
          <g className="mark mark-land">
            <path d="M8 200 Q20 160 12 130 Q4 100 22 80 Q38 62 28 34 M112 196 Q98 170 108 140 Q118 112 100 96" fill="none" stroke="#3f6b2a" strokeWidth="3" strokeLinecap="round" />
            {[[16, 150, -30], [10, 112, 20], [24, 86, -40], [30, 50, 30], [106, 160, 40], [110, 124, -20], [100, 102, 30]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx="6" ry="3" transform={`rotate(${r} ${x} ${y})`} fill="#6aa84f" stroke="#2f4524" strokeWidth="0.6" />)}
            <circle cx="28" cy="34" r="3.4" fill="#f9a8d4" /><circle cx="100" cy="96" r="3" fill="#fde68a" />
          </g>
        </g>
      </g>
      {/* drips under a soaked banner */}
      <g className="mark mark-water">{[40, 60, 82].map((x, i) => <ellipse key={x} className="drip" style={{ animationDelay: `${-i * 0.6}s` }} cx={x} cy={x === 60 ? 196 : 178} rx="1.6" ry="2.4" fill="#bfe6ff" />)}</g>
      {[34, 86].map((x) => <path key={x} d={`M${x} 168 L${x} 190`} stroke={trim} strokeWidth="2" />)}
      {[34, 86].map((x) => <path key={`t${x}`} d={`M${x - 3} 190 L${x + 3} 190 L${x + 2} 198 L${x - 2} 198 Z`} fill={trim} />)}
    </svg>
  )
}

// Each monarch's crest, drawn in their trim colour
function Crest({ id, trim, deep }) {
  const ink = { stroke: '#241a17', strokeWidth: 1.2, strokeLinejoin: 'round' }
  if (id === 'iara') return (
    // A jellyfish whose bell is a closed eye, over the waves
    <g>
      <circle cx="60" cy="84" r="34" fill={deep} opacity="0.55" />
      <path d="M36 82 Q60 50 84 82 Z" fill={trim} {...ink} />
      <path d="M42 80 Q60 92 78 80" fill="none" stroke="#241a17" strokeWidth="2" strokeLinecap="round" />
      {[45, 52, 60, 68, 75].map((x, i) => <path key={x} d={`M${x} ${86 + (i % 2)} q-3 8 0 14 q3 6 0 12`} fill="none" stroke={trim} strokeWidth="2" strokeLinecap="round" />)}
      <path d="M28 132 q8 -6 16 0 t16 0 t16 0 t16 0" fill="none" stroke={trim} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M34 142 q7 -5 13 0 t13 0 t13 0 t13 0" fill="none" stroke={trim} strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
    </g>
  )
  if (id === 'pyraxis') return (
    // A sword wreathed in flame: the swordsman and the mage, made one
    <g>
      <circle cx="60" cy="88" r="34" fill={deep} opacity="0.6" />
      <path d="M60 56 Q74 70 66 86 Q80 80 76 100 Q70 118 60 122 Q48 118 44 102 Q40 86 52 82 Q46 70 60 56 Z" fill="#ff8a3d" opacity="0.9" {...ink} />
      <path d="M60 72 Q68 84 62 96 Q66 106 60 112 Q54 104 56 94 Q52 84 60 72 Z" fill="#ffd166" />
      <path d="M58 46 L62 46 L62 118 L60 124 L58 118 Z" fill="#e5e7eb" {...ink} />
      <rect x="48" y="118" width="24" height="5" rx="2" fill={trim} {...ink} />
      <rect x="57.5" y="123" width="5" height="12" fill="#5a3d22" {...ink} />
      <circle cx="60" cy="138" r="3.4" fill={trim} {...ink} />
    </g>
  )
  if (id === 'virello') return (
    // A crowned golden sun-coin over the dunes
    <g>
      {Array.from({ length: 16 }, (_, i) => <path key={i} d="M60 54 L60 44" transform={`rotate(${i * 22.5} 60 86)`} stroke={trim} strokeWidth="2.4" strokeLinecap="round" />)}
      <circle cx="60" cy="86" r="26" fill={trim} {...ink} />
      <circle cx="60" cy="86" r="19" fill="none" stroke="#7a5a1a" strokeWidth="1.2" />
      <path d="M48 92 L50 78 L55 84 L60 74 L65 84 L70 78 L72 92 Z" fill="#fff4c2" {...ink} />
      <path d="M22 140 Q40 126 60 138 Q80 126 98 140" fill="none" stroke={deep} strokeWidth="3" strokeLinecap="round" />
      <path d="M30 150 Q46 140 62 148 Q78 140 92 150" fill="none" stroke={deep} strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  )
  return (
    // A flower in a wreath of leaves, with wheat
    <g>
      <circle cx="60" cy="88" r="34" fill={deep} opacity="0.55" />
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="60" cy="74" rx="7" ry="12" transform={`rotate(${a} 60 86)`} fill="#f4c2d7" {...ink} />)}
      <circle cx="60" cy="86" r="6" fill={trim} {...ink} />
      <path d="M30 120 Q44 140 60 142 Q76 140 90 120" fill="none" stroke="#9fc97a" strokeWidth="2.4" />
      {[[36, 126, -40], [46, 135, -20], [74, 135, 20], [84, 126, 40]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx="6" ry="3" transform={`rotate(${r} ${x} ${y})`} fill="#9fc97a" {...ink} />)}
      {[42, 78].map((x) => <path key={x} d={`M${x} 64 L${x} 40 M${x} 46 l-4 -4 M${x} 46 l4 -4 M${x} 54 l-4 -4 M${x} 54 l4 -4`} stroke={trim} strokeWidth="1.8" strokeLinecap="round" />)}
    </g>
  )
}
