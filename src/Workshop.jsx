import { lazy, Suspense, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { unroll } from './unroll'

// Inside the Workshop cabin: a workbench with three experiments on it. Click one to try it right here.
const Rhythm = lazy(() => import('./experiments/Rhythm'))
const Sketchbook = lazy(() => import('./experiments/Sketchbook'))
const WikiLens = lazy(() => import('./experiments/WikiLens'))

const BENCH = [
  { id: 'rhythm', name: 'The Rhythm Drum', blurb: 'Hit the falling notes in time', Panel: Rhythm, Art: DrumArt },
  { id: 'sketch', name: 'The Sketchbook', blurb: 'Draw anything, in any colour', Panel: Sketchbook, Art: EaselArt },
  { id: 'wiki', name: 'The Wiki Lens', blurb: 'Pull pages live from any wiki', Panel: WikiLens, Art: LensArt },
]

export function Workbench() {
  const [open, setOpen] = useState(null)
  const panel = useRef(null)
  const pick = (id) => {
    setOpen((o) => (o === id ? null : id))
    setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }
  const current = BENCH.find((b) => b.id === open)
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-bold tracking-wide text-white">The Workbench</h2>
      <p className="mt-1 text-lg italic text-lichen/70">Experiments in progress. Pick one up and try it.</p>
      <div className="cabin mt-5">
        <CabinWall />
        <div className="relative z-[1] grid grid-cols-3 items-end gap-2 px-3 pt-16 sm:gap-6 sm:px-10">
          {BENCH.map(({ id, name, blurb, Art }) => (
            <button key={id} type="button" onClick={() => pick(id)} aria-pressed={open === id} data-tilt className={`bench-item ${open === id ? 'on' : ''}`}>
              <span className="block"><Art /></span>
              <span className="mt-1 block font-display text-sm font-bold text-white sm:text-base">{name}</span>
              <span className="hidden text-sm italic text-lichen/65 sm:block">{blurb}</span>
            </button>
          ))}
        </div>
        <div className="bench-top" aria-hidden="true" />
      </div>
      <div ref={panel} className="scroll-mt-6">
        <AnimatePresence mode="wait">
        {current && (
          <motion.div key={current.id} className="bench-panel mt-5" {...unroll}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-bold text-white">{current.name}</h3>
              <button type="button" onClick={() => setOpen(null)} className="rounded-full border border-white/20 px-4 py-1 font-display text-sm text-lichen/70 hover:bg-white/5">Put it down</button>
            </div>
            <Suspense fallback={<p className="py-10 text-center italic text-lichen/60">Getting it out…</p>}>
              <current.Panel />
            </Suspense>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </section>
  )
}

// The back wall: planks, a window onto the night, shelves of glowing jars, and the forge's blue light
function CabinWall() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 960 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="cw-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b1d12" /><stop offset="1" stopColor="#1b120b" /></linearGradient>
        <radialGradient id="cw-forge" cx="0.92" cy="0.75" r="0.45"><stop offset="0" stopColor="#7dd3fc" stopOpacity="0.32" /><stop offset="1" stopColor="#7dd3fc" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="960" height="320" fill="url(#cw-wall)" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1="0" y1={i * 36 + 18} x2="960" y2={i * 36 + 18} stroke="#000" strokeOpacity="0.25" strokeWidth="2" />)}
      {/* the window */}
      <rect x="400" y="22" width="160" height="110" rx="6" fill="#0b1430" stroke="#4a3220" strokeWidth="8" />
      <line x1="480" y1="22" x2="480" y2="132" stroke="#4a3220" strokeWidth="6" /><line x1="400" y1="77" x2="560" y2="77" stroke="#4a3220" strokeWidth="6" />
      <circle cx="528" cy="50" r="12" fill="#eefcf0" opacity="0.9" />
      {[[420, 40], [450, 100], [505, 110], [540, 98], [430, 66]].map(([x, y], i) => <circle key={i} className="twinkle" style={{ animationDelay: `${-i}s` }} cx={x} cy={y} r="1.4" fill="#e2f7ff" />)}
      {/* shelves of glowing jars */}
      {[[60, 70], [700, 60]].map(([x, y]) => (
        <g key={x}>
          <rect x={x} y={y + 40} width="180" height="8" fill="#4a3220" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x={x + 14 + i * 42} y={y + 12} width="24" height="28" rx="5" fill={['#86efac', '#7dd3fc', '#f9a8d4', '#fde68a'][i]} opacity="0.35" className="flicker" style={{ animationDelay: `${-i * 0.7}s` }} />
              <rect x={x + 16 + i * 42} y={y + 8} width="20" height="5" rx="1" fill="#6b4a2b" />
            </g>
          ))}
        </g>
      ))}
      {/* the forge's glow */}
      <rect width="960" height="320" fill="url(#cw-forge)" />
    </svg>
  )
}

function DrumArt() {
  return (
    <svg viewBox="0 0 120 110" className="mx-auto w-full max-w-[150px] overflow-visible" aria-hidden="true">
      <ellipse cx="60" cy="104" rx="44" ry="5" fill="#000" opacity="0.35" />
      <path d="M22 40 L22 86 Q60 104 98 86 L98 40 Z" fill="#9f1239" stroke="#241a17" strokeWidth="2" />
      {[30, 46, 62, 78, 92].map((x, i) => <path key={x} d={`M${x} 46 L${x + (i % 2 ? -10 : 10)} 90`} stroke="#fde68a" strokeWidth="2" opacity="0.7" />)}
      <ellipse cx="60" cy="40" rx="38" ry="11" fill="#f3ead8" stroke="#241a17" strokeWidth="2" />
      <path d="M86 18 L66 36 M96 26 L72 40" stroke="#8b5a2b" strokeWidth="4" strokeLinecap="round" />
      <circle cx="86" cy="18" r="4" fill="#f3ead8" /><circle cx="96" cy="26" r="4" fill="#f3ead8" />
      <g className="bench-notes"><text x="20" y="20" fill="#7dd3fc">♪</text><text x="36" y="10" fill="#f9a8d4">♫</text></g>
    </svg>
  )
}

function EaselArt() {
  return (
    <svg viewBox="0 0 120 110" className="mx-auto w-full max-w-[150px] overflow-visible" aria-hidden="true">
      <ellipse cx="60" cy="104" rx="40" ry="5" fill="#000" opacity="0.35" />
      <path d="M40 104 L58 10 M80 104 L62 10 M60 70 L60 104" stroke="#8b5a2b" strokeWidth="4" strokeLinecap="round" />
      <rect x="28" y="18" width="64" height="50" rx="3" fill="#f3ead8" stroke="#241a17" strokeWidth="2" />
      <path d="M36 54 Q48 30 60 46 T86 34" fill="none" stroke="#3b5ba5" strokeWidth="3" strokeLinecap="round" />
      <circle cx="74" cy="30" r="6" fill="#fde68a" />
      <path d="M40 60 L84 60" stroke="#65a30d" strokeWidth="3" strokeLinecap="round" />
      <rect x="26" y="68" width="68" height="4" fill="#6b4a2b" />
      <path d="M96 80 L108 58" stroke="#241a17" strokeWidth="3" strokeLinecap="round" /><path d="M108 58 L111 52" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

function LensArt() {
  return (
    <svg viewBox="0 0 120 110" className="mx-auto w-full max-w-[150px] overflow-visible" aria-hidden="true">
      <ellipse cx="60" cy="104" rx="38" ry="5" fill="#000" opacity="0.35" />
      <path d="M44 104 L60 70 L76 104" fill="none" stroke="#6b4a2b" strokeWidth="4" strokeLinecap="round" />
      <g transform="rotate(-24 60 56)">
        <rect x="24" y="46" width="66" height="18" rx="4" fill="#b8892f" stroke="#241a17" strokeWidth="2" />
        <rect x="16" y="49" width="12" height="12" rx="2" fill="#8a6522" stroke="#241a17" strokeWidth="2" />
        <circle cx="94" cy="55" r="13" fill="#b8892f" stroke="#241a17" strokeWidth="2" />
        <circle cx="94" cy="55" r="8.5" fill="#7dd3fc" className="lens-glow" />
        <circle cx="91" cy="52" r="2.5" fill="#fff" opacity="0.8" />
      </g>
      {[[96, 18], [108, 30], [84, 12]].map(([x, y], i) => <path key={i} className="twinkle" style={{ animationDelay: `${-i * 1.2}s` }} d={`M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2} Z`} fill="#fde68a" />)}
    </svg>
  )
}
