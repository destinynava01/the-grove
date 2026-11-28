import { useEffect, useRef, useState } from 'react'
import { useLore } from './lore'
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

export function MonarchsPage({ session }) {
  const lore = useLore(session)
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
          <filter id="cloth-wave" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.02 0.008" numOctaves="1" seed="5">
              <animate attributeName="baseFrequency" dur="4s" values="0.02 0.008;0.026 0.012;0.02 0.008" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="5" />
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

      <AnimatePresence mode="wait">{opened && <Scroll key={opened.id} m={opened} lore={lore} signedIn={Boolean(session)} onClose={() => setOpen(null)} />}</AnimatePresence>
      {!opened && <p className="mt-4 text-center italic text-lichen/50">Hover a banner to step into their world. Click it to read the notes inside.</p>}
    </>
  )
}

// The unrolled banner: a parchment of notes, with spoilers folded away. Signed in, the owner can edit them here.
function Scroll({ m, lore, signedIn, onClose }) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const notes = lore.notesFor(m.id, 'note')
  const spoilers = lore.notesFor(m.id, 'spoiler')
  const startEditing = async () => {
    setBusy(true)
    const ok = await lore.start()
    setBusy(false)
    if (ok) setEditing(true)
  }
  const btn = 'rounded-full border border-[#6b4a2b]/40 px-4 py-1 font-display text-sm text-[#5a4330] hover:bg-[#6b4a2b]/10 disabled:opacity-50'
  return (
    <motion.article className="monarch-scroll mt-6" {...unroll} style={{ ...unroll.style, '--trim': m.colors.trim, '--cloth': m.colors.cloth }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#2b1d12]">{m.name}</h2>
          <p className="font-display text-sm tracking-[0.2em] text-[#6b4a2b]">{m.title.toUpperCase()}</p>
          <p className="mt-1 text-lg italic text-[#5a4330]">{m.realm} · the crown: <b>{m.crown}</b></p>
        </div>
        <div className="flex flex-wrap gap-2">
          {lore.canEdit && (editing
            ? <button type="button" onClick={() => setEditing(false)} className={btn}>✓ Done</button>
            : <button type="button" onClick={startEditing} disabled={busy} className={btn}>{busy ? 'Opening the ink…' : '✎ Edit notes'}</button>)}
          <button type="button" onClick={onClose} className={btn}>Roll it up</button>
        </div>
      </div>
      {lore.problem && <p className="mt-3 rounded-lg bg-[#7a2e1e]/10 px-3 py-2 text-[#7a2e1e]">Couldn’t save: {lore.problem} <button type="button" className="underline" onClick={lore.clearProblem}>OK</button></p>}
      {!signedIn && lore.ready && <p className="mt-2 text-sm italic text-[#6b4a2b]/70">These notes are yours to edit when you’re signed in (sign in from the <a href="#/journal" className="underline">Journal</a>).</p>}

      {editing ? (
        <div className="mt-5 space-y-6">
          <EditList title="NOTES" kind="note" monarch={m.id} items={notes} lore={lore} />
          <EditList title="SPOILERS (folded away until opened)" kind="spoiler" monarch={m.id} items={spoilers} lore={lore} />
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {notes.map((n) => (
              <section key={n.id}>
                <h3 className="font-display text-sm font-bold tracking-[0.15em] text-[#7a2e1e]">{n.heading.toUpperCase()}</h3>
                <p className="mt-1 whitespace-pre-line text-lg leading-relaxed text-[#3a2a1c]">{n.body}</p>
              </section>
            ))}
          </div>
          {spoilers.length > 0 && (
            <div className="mt-5 space-y-2">
              {spoilers.map((n) => (
                <details key={n.id} className="spoiler">
                  <summary className="cursor-pointer font-display text-sm font-bold tracking-[0.15em] text-[#7a2e1e]">⚠ SPOILER · {n.heading.toUpperCase()}</summary>
                  <p className="mt-2 whitespace-pre-line text-lg leading-relaxed text-[#3a2a1c]">{n.body}</p>
                </details>
              ))}
            </div>
          )}
        </>
      )}
    </motion.article>
  )
}

// Editing one list (notes or spoilers): each note can be changed, moved, or let go; new ones can be added
function EditList({ title, kind, monarch, items, lore }) {
  const [fresh, setFresh] = useState(null)
  const addOne = async () => {
    const id = await lore.add(monarch, kind)
    if (id) setFresh(id)
  }
  return (
    <section>
      <p className="font-display text-xs font-bold tracking-[0.3em] text-[#6b4a2b]">{title}</p>
      <div className="mt-2 space-y-3">
        {items.map((n, i) => (
          <EditNote key={n.id} note={n} lore={lore} first={i === 0} last={i === items.length - 1} focus={n.id === fresh} spoiler={kind === 'spoiler'} />
        ))}
      </div>
      <button type="button" onClick={addOne} className="mt-3 rounded-full border border-dashed border-[#6b4a2b]/50 px-4 py-1.5 font-display text-sm text-[#5a4330] hover:bg-[#6b4a2b]/10">
        + Add {kind === 'spoiler' ? 'a spoiler' : 'a note'}
      </button>
    </section>
  )
}

// One note, editable in place; saved when you click away (or with Ctrl+Enter)
function EditNote({ note, lore, first, last, focus, spoiler }) {
  const [heading, setHeading] = useState(note.heading)
  const [body, setBody] = useState(note.body)
  const [state, setState] = useState('') // '' | saving | saved
  const headRef = useRef(null)
  const bodyRef = useRef(null)
  useEffect(() => { if (focus) headRef.current?.select() }, [focus])
  // Grow the text box to fit what's written
  useEffect(() => {
    const t = bodyRef.current
    if (t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px` }
  }, [body])
  const changed = heading !== note.heading || body !== note.body
  const save = async () => {
    if (!changed) return
    setState('saving')
    const ok = await lore.save(note.id, heading.trim(), body)
    setState(ok ? 'saved' : '')
    if (ok) setTimeout(() => setState(''), 1500)
  }
  const leave = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) save() }
  const remove = () => { if (window.confirm(`Let “${note.heading || 'this note'}” go? It can’t be brought back.`)) lore.remove(note.id) }
  const field = 'w-full rounded-md border border-[#6b4a2b]/25 bg-[#fffaf0]/70 px-3 py-1.5 text-[#3a2a1c] focus:border-[#7a2e1e]/60 focus:outline-none'
  return (
    <div onBlur={leave} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save() }}
      className={`rounded-lg border p-3 ${spoiler ? 'border-dashed border-[#7a2e1e]/40 bg-[#7a2e1e]/5' : 'border-[#6b4a2b]/20 bg-[#fffaf0]/40'}`}>
      <div className="flex items-center gap-2">
        <input ref={headRef} value={heading} onChange={(e) => setHeading(e.target.value)} maxLength={120} placeholder="Heading" aria-label="Heading"
          className={`${field} font-display text-sm font-bold tracking-[0.1em]`} />
        <span className="w-14 shrink-0 text-right text-xs italic text-[#6b4a2b]/70">{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved ✓' : changed ? 'Unsaved' : ''}</span>
        <button type="button" onClick={() => lore.move(note.id, -1)} disabled={first} className="rounded px-1.5 text-[#5a4330] hover:bg-[#6b4a2b]/10 disabled:opacity-25" aria-label="Move up">↑</button>
        <button type="button" onClick={() => lore.move(note.id, 1)} disabled={last} className="rounded px-1.5 text-[#5a4330] hover:bg-[#6b4a2b]/10 disabled:opacity-25" aria-label="Move down">↓</button>
        <button type="button" onClick={remove} className="rounded px-1.5 text-[#9f1239] hover:bg-[#9f1239]/10" aria-label="Delete this note">🗑</button>
      </div>
      <textarea ref={bodyRef} value={body} onChange={(e) => setBody(e.target.value)} maxLength={8000} rows={2} placeholder="Write anything…" aria-label="Note"
        className={`${field} mt-2 resize-none text-lg leading-relaxed`} />
    </div>
  )
}

// ---- The banners ----
// Each is drawn on a 160 × 280 canvas: a themed rod, a cloth with its own cut, folds and woven texture, an embroidered
// border, the monarch's crest, and a ribbon with their name. Marks from the other monarchs' worlds sit on top.
const INK = '#1c130c'
const SHAPES = {
  // Iara: the hem curls into waves
  iara: 'M22 28 H138 V226 Q132 240 122 233 Q112 226 104 238 Q96 252 80 266 Q64 252 56 238 Q48 226 38 233 Q28 240 22 226 Z',
  // Pyraxis: the hem splits into tongues of flame
  pyraxis: 'M22 28 H138 V222 L131 246 L120 232 L108 258 L96 238 L80 272 L64 238 L52 258 L40 232 L29 246 L22 222 Z',
  // Virello: a point, finished with gold fringe
  virello: 'M22 28 H138 V226 L80 262 L22 226 Z',
  // Marisyl: scalloped like petals
  marisyl: 'M22 28 H138 V224 Q140 246 122 248 Q114 264 98 256 Q80 276 62 256 Q46 264 38 248 Q20 246 22 224 Z',
}
// How each border is stitched: [dash pattern, width, line cap]
const STITCH = { iara: ['0.1 6.5', 4.2, 'round'], pyraxis: ['7 3 2 3', 2.4, 'butt'], virello: ['0.1 4.5', 3.2, 'round'], marisyl: ['5 3', 2.6, 'round'] }

function Banner({ m }) {
  const { cloth, deep, trim } = m.colors
  const shape = SHAPES[m.id]
  const id = m.id
  const [dash, sw, cap] = STITCH[id]
  return (
    <svg viewBox="0 0 160 286" className="banner-svg mx-auto block w-full max-w-[210px] overflow-visible" aria-hidden="true">
      <defs>
        <clipPath id={`clip-${id}`}><path d={shape} /></clipPath>
        <linearGradient id={`folds-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.32" />
          <stop offset="0.14" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.3" stopColor="#000" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.14" />
          <stop offset="0.86" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0.34" />
        </linearGradient>
        <linearGradient id={`fall-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.38" />
          <stop offset="0.08" stopColor="#000" stopOpacity="0" />
          <stop offset="0.85" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
        <pattern id={`weave-${id}`} width="3" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 0.5 H3 M0.5 0 V3" stroke="#000" strokeOpacity="0.07" strokeWidth="0.6" />
        </pattern>
      </defs>

      <Hanger id={id} trim={trim} />

      <g className="banner-cloth">
        {/* loops that hold the cloth to the rod */}
        {[34, 58, 80, 102, 126].map((x) => <rect key={x} x={x - 5} y="14" width="10" height="18" rx="3" fill={deep} stroke={INK} strokeWidth="1" />)}
        <path d={shape} fill={cloth} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <g clipPath={`url(#clip-${id})`}>
          <rect width="160" height="286" fill={`url(#weave-${id})`} />
          {/* the embroidered border: a band of trim with a line of stitching through it */}
          <path d={shape} fill="none" stroke={deep} strokeWidth="22" opacity="0.55" />
          <path d={shape} fill="none" stroke={trim} strokeWidth="13" />
          <path d={shape} fill="none" stroke={deep} strokeWidth="9" />
          <path d={shape} fill="none" stroke={trim} strokeWidth={sw} strokeDasharray={dash} strokeLinecap={cap} />
          <Crest id={id} trim={trim} deep={deep} cloth={cloth} />
          {/* the ribbon with their name */}
          <g>
            <path d="M28 196 L40 192 L40 212 L28 216 L34 206 Z" fill={deep} stroke={INK} strokeWidth="0.8" />
            <path d="M132 196 L120 192 L120 212 L132 216 L126 206 Z" fill={deep} stroke={INK} strokeWidth="0.8" />
            <path d="M38 190 Q80 184 122 190 L122 210 Q80 204 38 210 Z" fill={trim} stroke={INK} strokeWidth="1" />
            <text x="80" y="203.5" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="700" fontSize="11" letterSpacing="2.4" fill={INK}>{m.name.toUpperCase()}</text>
          </g>
          {/* folds and light across the cloth */}
          <rect width="160" height="286" fill={`url(#folds-${id})`} />
          <rect width="160" height="286" fill={`url(#fall-${id})`} />
          <Marks />
        </g>
        {id === 'virello' && <Fringe trim={trim} />}
      </g>
      {/* drips under a soaked banner */}
      <g className="mark mark-water">{[54, 80, 106].map((x, i) => <ellipse key={x} className="drip" style={{ animationDelay: `${-i * 0.6}s` }} cx={x} cy={x === 80 ? 270 : 250} rx="2" ry="3" fill="#bfe6ff" />)}</g>
    </svg>
  )
}

// The rod each banner hangs from, with finials (and tassels) to match the monarch
function Hanger({ id, trim }) {
  if (id === 'marisyl') return (
    // a living branch, leafing at both ends
    <g>
      <path d="M6 20 Q40 14 80 19 Q120 24 154 18" fill="none" stroke="#5a3d22" strokeWidth="6" strokeLinecap="round" />
      <path d="M6 20 Q40 14 80 19 Q120 24 154 18" fill="none" stroke="#7a5532" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      {[[10, 12, -30], [18, 26, 30], [146, 10, 30], [150, 26, -20], [80, 12, 0]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx="6" ry="3.2" transform={`rotate(${r} ${x} ${y})`} fill="#6aa84f" stroke={INK} strokeWidth="0.7" />)}
      <circle cx="152" cy="14" r="2.6" fill="#f4c2d7" />
    </g>
  )
  const rod = <rect x="8" y="15" width="144" height="8" rx="4" fill={id === 'pyraxis' ? '#2b2b2b' : '#5a3d22'} stroke={INK} strokeWidth="1.2" />
  const ends = [8, 152]
  if (id === 'iara') return (
    <g>
      {rod}
      {ends.map((x) => (
        <g key={x}>
          <circle cx={x} cy="19" r="7" fill="#f4f1ea" stroke={INK} strokeWidth="1" />
          <circle cx={x - 2} cy="17" r="2.2" fill="#fff" />
          <path d={`M${x} 26 Q${x + (x < 80 ? -3 : 3)} 40 ${x} 52`} fill="none" stroke={trim} strokeWidth="1.4" />
          <circle cx={x} cy="55" r="3.4" fill="#f4f1ea" stroke={INK} strokeWidth="0.8" />
        </g>
      ))}
    </g>
  )
  if (id === 'pyraxis') return (
    <g>
      {rod}
      {ends.map((x) => {
        const d = x < 80 ? -1 : 1
        return (
          <g key={x}>
            <path d={`M${x} 13 L${x + d * 14} 19 L${x} 25 Z`} fill="#3a3a3a" stroke={INK} strokeWidth="1" />
            <path d={`M${x + d * 2} 16 L${x + d * 10} 19`} stroke="#9a9a9a" strokeWidth="0.8" />
            <path d={`M${x} 25 L${x} 46`} stroke="#2b2b2b" strokeWidth="1.4" />
            <path d={`M${x - 3} 46 L${x + 3} 46 L${x + 2} 56 L${x - 2} 56 Z`} fill={trim} stroke={INK} strokeWidth="0.6" />
          </g>
        )
      })}
    </g>
  )
  return (
    // gold orbs set with a gem, and fat gold tassels
    <g>
      {rod}
      {ends.map((x) => (
        <g key={x}>
          <circle cx={x} cy="19" r="7.5" fill="#e0b43a" stroke={INK} strokeWidth="1" />
          <circle cx={x} cy="19" r="2.8" fill="#2f6f78" stroke={INK} strokeWidth="0.6" />
          <circle cx={x - 2.5} cy="16" r="1.6" fill="#fff4c2" />
          <path d={`M${x} 27 L${x} 44`} stroke="#c9a227" strokeWidth="1.6" />
          <path d={`M${x - 4} 44 L${x + 4} 44 L${x + 5} 60 L${x - 5} 60 Z`} fill="#e0b43a" stroke={INK} strokeWidth="0.7" />
          {[-3, -1, 1, 3].map((dx) => <path key={dx} d={`M${x + dx} 48 L${x + dx} 59`} stroke="#9a7a1a" strokeWidth="0.6" />)}
        </g>
      ))}
    </g>
  )
}

// Gold fringe along the hem of Virello's banner
function Fringe({ trim }) {
  const strands = []
  for (let t = 0.04; t < 1; t += 0.045) {
    const left = t < 0.5
    const k = left ? t / 0.5 : (t - 0.5) / 0.5
    const x = left ? 22 + 58 * k : 80 + 58 * k
    const y = left ? 226 + 36 * k : 262 - 36 * k
    strands.push(<path key={t} d={`M${x} ${y} l0 9`} stroke={trim} strokeWidth="1.6" strokeLinecap="round" />)
  }
  return <g>{strands}</g>
}

// The marks other monarchs' worlds leave (scorch, soak, gilt, vines), scaled to the cloth
function Marks() {
  return (
    <g transform="scale(1.334 1.39)">
      <g className="mark mark-fire">
        <path d="M0 166 L14 158 L22 170 L34 156 L44 172 L56 160 L66 174 L78 158 L90 172 L102 156 L120 168 L120 204 L0 204 Z" fill="#160b05" opacity="0.88" />
        <path d="M0 24 L10 34 L4 52 L12 70 L0 86 Z M120 30 L110 44 L116 62 L108 78 L120 96 Z" fill="#160b05" opacity="0.7" />
        {[[30, 166], [62, 170], [92, 162], [12, 60]].map(([x, y]) => <circle key={x} className="ember-dot" cx={x} cy={y} r="1.6" fill="#ff8a3d" />)}
      </g>
      <g className="mark mark-water">
        <rect width="120" height="204" fill="#0b2a44" opacity="0.32" />
        {[24, 46, 70, 94].map((x, i) => <path key={x} d={`M${x} 20 Q${x + 2} ${70 + i * 10} ${x - 1} ${120 + i * 14}`} stroke="#bfe6ff" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />)}
      </g>
      <g className="mark mark-gold">
        <rect x="2" y="2" width="116" height="200" fill="none" stroke="#ffd966" strokeWidth="4" opacity="0.7" />
        {[[30, 40], [86, 60], [48, 150], [94, 130], [22, 110]].map(([x, y], i) => <path key={i} className="twinkle" style={{ animationDelay: `${-i}s` }} d={`M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2} Z`} fill="#fff4c2" />)}
      </g>
      <g className="mark mark-land">
        <path d="M8 200 Q20 160 12 130 Q4 100 22 80 Q38 62 28 34 M112 196 Q98 170 108 140 Q118 112 100 96" fill="none" stroke="#3f6b2a" strokeWidth="3" strokeLinecap="round" />
        {[[16, 150, -30], [10, 112, 20], [24, 86, -40], [30, 50, 30], [106, 160, 40], [110, 124, -20], [100, 102, 30]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx="6" ry="3" transform={`rotate(${r} ${x} ${y})`} fill="#6aa84f" stroke="#2f4524" strokeWidth="0.6" />)}
        <circle cx="28" cy="34" r="3.4" fill="#f9a8d4" /><circle cx="100" cy="96" r="3" fill="#fde68a" />
      </g>
    </g>
  )
}

// ---- The crests ----
function Crest({ id, trim, deep, cloth }) {
  const ink = { stroke: INK, strokeWidth: 1.2, strokeLinejoin: 'round' }
  if (id === 'iara') return (
    // A pearl-rimmed medallion holding the sea: a scallop shell rising from the waves, shells on the seabed, and her
    // jellyfish above it, its bell a closed eye, trailing its tentacles into the water
    <g>
      <defs>
        <clipPath id="iara-medal"><ellipse cx="80" cy="112" rx="44" ry="56" /></clipPath>
        <linearGradient id="iara-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5aa9b3" /><stop offset="1" stopColor="#1d4a51" /></linearGradient>
        <linearGradient id="iara-shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbeadf" /><stop offset="1" stopColor="#e7b3a3" /></linearGradient>
      </defs>
      <ellipse cx="80" cy="112" rx="44" ry="56" fill={deep} {...ink} />
      <g clipPath="url(#iara-medal)">
        <rect x="30" y="50" width="100" height="130" fill="url(#iara-sky)" />
        <circle cx="104" cy="74" r="6" fill="#f4f1ea" opacity="0.8" />
        {/* the lance, rising behind the shell */}
        <path d="M80 60 L80 168" stroke={trim} strokeWidth="2.4" strokeLinecap="round" />
        {/* the scallop shell */}
        <path d="M80 140 L36.8 124.3 Q33.5 114.5 43.5 112.0 Q43.3 101.7 53.6 102.3 Q56.6 92.5 66.2 96.1 Q71.9 87.6 80.0 94.0 Q88.1 87.6 93.8 96.1 Q103.4 92.5 106.4 102.3 Q116.7 101.7 116.5 112.0 Q126.5 114.5 123.2 124.3 Z" fill="url(#iara-shell)" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M80 140 L43.5 112.0 M80 140 L53.6 102.3 M80 140 L66.2 96.1 M80 140 L80.0 94.0 M80 140 L93.8 96.1 M80 140 L106.4 102.3 M80 140 L116.5 112.0" stroke="#c98a7a" strokeWidth="1" opacity="0.8" />
        <path d="M72 140 L66 148 L80 146 Z M88 140 L94 148 L80 146 Z" fill="#e7b3a3" stroke={INK} strokeWidth="0.8" />
        {/* the sea */}
        <path d="M28 132 Q40 124 52 132 T76 132 T100 132 T124 132 T148 132 V182 H28 Z" fill="#1f6f80" />
        <path d="M28 132 Q40 124 52 132 T76 132 T100 132 T124 132 T148 132" fill="none" stroke="#e6f7fb" strokeOpacity="0.7" strokeWidth="1.4" />
        <path d="M24 146 Q38 136 52 146 T80 146 T108 146 T136 146 V182 H24 Z" fill="#2b8ca0" />
        {[[40, 141], [66, 141], [94, 141], [120, 141]].map(([x, y]) => <path key={x} d={`M${x - 6} ${y + 2} Q${x} ${y - 6} ${x + 6} ${y - 1} Q${x + 2} ${y - 2} ${x + 1} ${y + 1}`} fill="none" stroke="#f4fbff" strokeWidth="1.6" strokeLinecap="round" />)}
        <path d="M26 156 Q42 149 58 156 T90 156 T122 156 T154 156 V182 H26 Z" fill="#17566a" />
        {/* shells on the seabed: a spiral conch, a starfish, pearls */}
        <g transform="translate(61 154) rotate(-20)">
          <path d="M-8 2 Q-9 -6 0 -7 Q8 -6 8 0 Q7 5 0 5 Q-4 4 -3 0 Q-2 -3 2 -2" fill="#f2d3b8" stroke={INK} strokeWidth="0.8" />
          <path d="M8 0 L12 3 L8 4" fill="#f2d3b8" stroke={INK} strokeWidth="0.8" />
        </g>
        <path d="M99 148 L101 153 L106 153 L102 156 L104 161 L99 158 L94 161 L96 156 L92 153 L97 153 Z" fill="#f08a6b" stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
        {[[74, 158], [86, 160], [108, 157]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill="#f4f1ea" stroke={INK} strokeWidth="0.4" />)}
        {/* her jellyfish: the bell a closed eye, tentacles trailing into the water */}
        {[66, 73, 87, 94].map((x, i) => <path key={x} d={`M${x} 82 q${i < 2 ? -4 : 4} 12 0 24 q${i < 2 ? 4 : -4} 12 0 26`} fill="none" stroke={trim} strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />)}
        <path d="M60 82 Q80 52 100 82 Z" fill={trim} {...ink} />
        <path d="M63 80 Q80 70 97 80" fill="none" stroke="#fff4c2" strokeOpacity="0.55" strokeWidth="1.1" />
        <path d="M64 79 Q80 90 96 79" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        {[69, 75, 80, 85, 91].map((x, i) => <path key={x} d={`M${x} ${83 + (i === 2 ? 1.6 : i % 2)} l${(x - 80) * 0.06} 3.6`} stroke={INK} strokeWidth="1.1" strokeLinecap="round" />)}
      </g>
      <ellipse cx="80" cy="112" rx="44" ry="56" fill="none" stroke={trim} strokeWidth="2.4" />
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2
        return <circle key={i} cx={80 + Math.cos(a) * 44} cy={112 + Math.sin(a) * 56} r="2" fill="#f4f1ea" stroke={INK} strokeWidth="0.4" />
      })}
    </g>
  )
  if (id === 'pyraxis') return (
    // A heater shield: his sword wreathed in flame, over volcanic peaks, crowned with fire
    <g>
      <path d="M64 60 Q62 50 68 44 Q68 52 72 54 Q72 42 80 34 Q88 42 88 54 Q92 52 92 44 Q98 50 96 60 Q88 56 80 58 Q72 56 64 60 Z" fill="#ff8a3d" {...ink} />
      <path d="M74 56 Q76 48 80 44 Q84 48 86 56 Q82 54 80 56 Q78 54 74 56 Z" fill="#ffd166" />
      <path d="M44 62 H116 V116 Q116 152 80 172 Q44 152 44 116 Z" fill={deep} {...ink} />
      <path d="M50 68 H110 V116 Q110 148 80 165 Q50 148 50 116 Z" fill="none" stroke={trim} strokeWidth="2" />
      <path d="M52 150 L66 124 L74 136 L84 112 L96 134 L102 126 L110 142 Q100 158 80 166 Q62 158 52 150 Z" fill="#2a0d08" />
      <path d="M84 112 L88 122 L80 128 Z" fill="#ff6a00" />
      <path d="M80 70 Q98 86 90 104 Q104 100 98 122 Q92 138 80 142 Q68 138 62 122 Q56 100 70 104 Q62 86 80 70 Z" fill="#ff8a3d" opacity="0.92" {...ink} />
      <path d="M80 88 Q90 100 84 114 Q88 124 80 132 Q72 124 76 114 Q70 100 80 88 Z" fill="#ffd166" />
      <path d="M78 64 L82 64 L82 140 L80 146 L78 140 Z" fill="#e5e7eb" {...ink} />
      <rect x="68" y="140" width="24" height="5" rx="2" fill={trim} {...ink} />
      <rect x="77.5" y="145" width="5" height="10" fill="#3a2214" {...ink} />
      <circle cx="80" cy="158" r="3.4" fill={trim} {...ink} />
    </g>
  )
  if (id === 'virello') return (
    // A jewelled sunburst coin, crowned, on a bed of laurels over the dunes
    <g>
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d={i % 2 ? 'M80 72 L80 60' : 'M80 72 L80 50'} transform={`rotate(${i * 15} 80 108)`} stroke={i % 2 ? '#e0b43a' : trim} strokeWidth={i % 2 ? 2 : 3} strokeLinecap="round" />
      ))}
      {[0, 180].map((r) => <path key={r} d="M80 46 L84 52 L80 58 L76 52 Z" transform={`rotate(${r} 80 108)`} fill="#9f1239" stroke={INK} strokeWidth="0.8" />)}
      <circle cx="80" cy="108" r="32" fill="#e0b43a" {...ink} />
      <circle cx="80" cy="108" r="27" fill="none" stroke="#8a6a1a" strokeWidth="1.2" />
      <circle cx="80" cy="108" r="24" fill="#f0c95a" />
      <path d="M66 118 L68 98 L74 106 L80 94 L86 106 L92 98 L94 118 Z" fill="#fff4c2" {...ink} />
      {[68, 80, 92].map((x, i) => <circle key={x} cx={x} cy={[98, 94, 98][i]} r="1.8" fill="#9f1239" />)}
      <rect x="66" y="117" width="28" height="4" rx="1.5" fill="#c9a227" {...ink} />
      {[-1, 1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(160 0) scale(-1 1)' : undefined}>
          <path d="M84 168 Q108 160 114 136" fill="none" stroke="#7a5a1a" strokeWidth="1.6" />
          {[[90, 164], [98, 160], [105, 154], [110, 146], [113, 138]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5" ry="2.4" transform={`rotate(${-30 - i * 12} ${x} ${y})`} fill="#c9a227" stroke={INK} strokeWidth="0.6" />)}
        </g>
      ))}
      <path d="M40 182 Q60 172 80 180 Q100 172 120 182" fill="none" stroke={deep} strokeWidth="2.6" strokeLinecap="round" />
      <ellipse cx="80" cy="108" rx="40" ry="40" fill="none" stroke={cloth} strokeOpacity="0" />
    </g>
  )
  return (
    // A wreath of leaves around a blooming flower, with sheaves of wheat
    <g>
      <circle cx="80" cy="108" r="46" fill={deep} {...ink} />
      <circle cx="80" cy="108" r="40" fill="none" stroke={trim} strokeOpacity="0.6" strokeWidth="1" />
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * 360
        return <ellipse key={i} cx="80" cy="66" rx="5.2" ry="9" transform={`rotate(${a} 80 108) rotate(35 80 66)`} fill={i % 2 ? '#6aa84f' : '#8fbf6a'} stroke={INK} strokeWidth="0.7" />
      })}
      {[-1, 1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(160 0) scale(-1 1)' : undefined}>
          <path d="M84 150 Q96 130 102 104" fill="none" stroke={trim} strokeWidth="1.8" />
          {[[100, 112], [98, 122], [95, 132], [91, 141]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3.4" ry="1.8" transform={`rotate(-50 ${x} ${y})`} fill={trim} stroke={INK} strokeWidth="0.5" />)}
        </g>
      ))}
      {Array.from({ length: 8 }, (_, i) => <ellipse key={`b${i}`} cx="80" cy="91" rx="7" ry="13" transform={`rotate(${i * 45 + 22} 80 106)`} fill="#e89ab8" {...ink} />)}
      {Array.from({ length: 6 }, (_, i) => <ellipse key={`f${i}`} cx="80" cy="96" rx="5.5" ry="10" transform={`rotate(${i * 60} 80 106)`} fill="#f9c6da" {...ink} />)}
      <circle cx="80" cy="106" r="5.4" fill={trim} {...ink} />
      {[[78, 104], [82, 105], [80, 108]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.8" fill="#7a5a1a" />)}
    </g>
  )
}
