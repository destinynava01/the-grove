import { useEffect, useMemo, useRef, useState } from 'react'
import { rng } from './random'
import { NoteBoard } from './Notes'
import { PROJECTS, STATUS } from './projects'
import { clearEntrance, peekEntrance } from './router'
import { WellScene } from './Scenes'
import { Companion } from './Companion'
import { Sprite } from './Traveler'
import { reducedMotion, starfallLook } from './travelerLook'

// A well (the Starfall Well, for fan games): you fall down it and float in the middle of space, with each project
// orbiting you as its own world.

const hash = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) }
const WORLD_COLORS = ['#fde68a', '#f9a8d4', '#7dd3fc', '#c4b5fd', '#86efac', '#fdba74', '#fca5a5', '#5eead4']
const WORLD_SIZES = { seed: 36, sprout: 48, trim: 54, bloom: 60 }

const SPACE_STARS = (() => {
  const r = rng(91)
  return Array.from({ length: 140 }, () => ({ x: r() * 100, y: r() * 100, s: 0.5 + r() * 1.4, d: r() * 6 }))
})()
const STREAKS = (() => {
  const r = rng(5)
  return Array.from({ length: 28 }, () => ({ left: r() * 100, delay: -r() * 0.6, h: 50 + r() * 120, o: 0.3 + r() * 0.7 }))
})()

export function WellPage({ place, api, look: worn }) {
  const look = starfallLook(worn)
  const [falling, setFalling] = useState(() => peekEntrance() === 'fall' && !reducedMotion())
  useEffect(() => { clearEntrance() }, [])
  const wishes = useMemo(() => PROJECTS.filter((p) => p.area === place.id), [place.id])
  return (
    <>
      <a href="#/" className="mt-8 inline-block font-display text-sm tracking-[0.25em] text-moss/80 hover:text-moss">← CLIMB BACK TO THE CLEARING</a>
      <Orbits place={place} look={look} wishes={wishes} onFall={() => setFalling(!reducedMotion())} />
      <NoteBoard api={api} section={place.id} heading={`Notes in ${place.title.replace('The ', 'the ')}`} />
      {falling && <FallingIn look={look} onDone={() => setFalling(false)} />}
    </>
  )
}

// The fall: the well rushes up, you tumble down the shaft, and come out among the stars
function FallingIn({ look, onDone }) {
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone })
  useEffect(() => {
    const t = setTimeout(() => done.current(), 3500)
    const onKey = (e) => { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') done.current() }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey) }
  }, [])
  return (
    <div className="fall" onClick={() => done.current()} role="presentation">
      <div className="fall-stars">
        {SPACE_STARS.map((s, i) => <span key={i} className="twinkle" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s * 1.4, height: s.s * 1.4, animationDelay: `${-s.d}s` }} />)}
      </div>
      <div className="fall-shaft">
        {Array.from({ length: 7 }, (_, i) => <span key={i} className="shaft-ring" style={{ animationDelay: `${-i * 0.1}s` }} />)}
        {STREAKS.map((s, i) => <span key={i} className="streak" style={{ left: `${s.left}%`, height: s.h, opacity: s.o, animationDelay: `${s.delay}s` }} />)}
      </div>
      <div className="fall-well-box"><div className="fall-well"><WellScene /></div></div>
      <div className="fall-traveler"><Sprite look={look} size={64} /></div>
      <p className="absolute bottom-6 left-0 right-0 text-center font-display text-xs tracking-[0.4em] text-ember/50">CLICK TO SKIP</p>
    </div>
  )
}

function Orbits({ place, look, wishes, onFall }) {
  const box = useRef(null)
  const worldEls = useRef([])
  const paused = useRef(false)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [picked, setPicked] = useState(null)

  useEffect(() => {
    const el = box.current
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Each wish is a world; a few faint, unmade ones keep the sky from being empty
  const worlds = useMemo(() => {
    const list = wishes.map((p) => ({ project: p, key: p.name }))
    for (let i = list.length; i < 3; i++) list.push({ project: null, key: `unmade-${i}` })
    return list.map((w, i) => {
      const h = hash(w.key)
      return { ...w, color: WORLD_COLORS[h % WORLD_COLORS.length], ring: w.project && h % 3 === 0, size: w.project ? WORLD_SIZES[w.project.status] ?? 44 : 34, phase: (i * Math.PI * 2) / list.length + (i % 2 ? Math.PI : 0) + (h % 100) / 100 }
    })
  }, [wishes])

  // The orbits: flattened ellipses around the traveler, nested from the inside out
  const cx = size.w / 2
  const cy = size.h * 0.56
  const outer = Math.max(120, Math.min(size.w / 2 - (size.w < 600 ? 22 : 36), (size.h * 0.4) / 0.36))
  const inner = Math.max(size.w < 600 ? 62 : 80, outer * 0.38)
  const tilt = Math.min(0.75, Math.max(0.34, (size.h * 0.3) / outer)) // rounder orbits on tall, narrow screens
  const orbit = (i) => {
    const a = worlds.length === 1 ? outer : inner + ((outer - inner) * i) / (worlds.length - 1)
    return { a, b: a * tilt }
  }

  useEffect(() => {
    if (!size.w) return
    const still = reducedMotion()
    let raf = 0
    let last = performance.now()
    let t = 0
    let speed = still ? 0 : 1
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      speed += ((still || paused.current ? 0 : 1) - speed) * Math.min(1, dt * 4)
      t += dt * speed
      worlds.forEach((w, i) => {
        const el = worldEls.current[i]
        if (!el) return
        const { a, b } = orbit(i)
        const angle = w.phase + t * 0.55 * Math.pow(inner / a, 1.5)
        const depth = (Math.sin(angle) + 1) / 2 // 0 at the back, 1 at the front
        el.style.transform = `translate(${cx + a * Math.cos(angle)}px, ${cy + b * Math.sin(angle)}px) translate(-50%, -50%) scale(${0.68 + depth * 0.5})`
        el.style.zIndex = depth > 0.5 ? 30 : 10
        el.style.filter = `brightness(${0.55 + depth * 0.55})`
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  // orbit, cx, cy, inner come from size and worlds
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, worlds])

  const hold = { onPointerEnter: () => { paused.current = true }, onPointerLeave: () => { paused.current = false }, onFocus: () => { paused.current = true }, onBlur: () => { paused.current = false } }
  const chosen = picked === null ? null : worlds[picked]
  const status = chosen?.project ? STATUS[chosen.project.status] ?? STATUS.seed : null

  return (
    <section ref={box} className="space rise mt-4" style={{ '--glow': place.glow, viewTransitionName: 'place-art' }}>
      <div className="space-stars">
        {SPACE_STARS.map((s, i) => <span key={i} className="space-star twinkle" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${-s.d}s` }} />)}
      </div>
      <div className="nebula" />

      {size.w > 0 && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {worlds.map((w, i) => { const { a, b } = orbit(i); return <ellipse key={w.key} cx={cx} cy={cy} rx={a} ry={b} fill="none" stroke={place.glow} strokeOpacity="0.16" strokeDasharray={w.project ? '0' : '3 6'} /> })}
        </svg>
      )}

      <div className="relative z-40 flex items-start justify-between gap-4 p-6 sm:p-8">
        <div>
          <span className="rune text-4xl" style={{ color: place.glow, textShadow: `0 0 18px ${place.glow}` }} aria-hidden="true">{place.rune}</span>
          <h1 className="glow-title mt-1 text-3xl sm:text-5xl">{place.title}</h1>
          <p className="mt-1 text-lg italic text-lichen/80 sm:text-xl">{place.subtitle}</p>
        </div>
        <button type="button" onClick={onFall} className="shrink-0 rounded-full border border-ember/30 px-4 py-1.5 font-display text-xs tracking-[0.25em] text-ember/80 transition hover:border-ember/70 hover:text-ember">
          FALL AGAIN
        </button>
      </div>

      {/* you, floating in the middle of it all */}
      {size.w > 0 && (
        <div className="pointer-events-none absolute z-20" style={{ left: cx, top: cy, transform: 'translate(-50%, -55%)' }} aria-hidden="true">
          <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${look.light}33, transparent 65%)` }} />
          <div className="drift-space"><Sprite look={look} size={58} /></div>
          {look.companion && look.companion !== 'none' && (
            <div className="drift-space absolute -left-9 top-6" style={{ animationDelay: '-2s' }}><Companion kind={look.companion} color={look.companionColor} size={32} /></div>
          )}
          {look.name && <p className="mt-1 text-center font-display text-xs tracking-[0.3em]" style={{ color: look.light }}>{look.name.toUpperCase()}</p>}
        </div>
      )}

      {size.w > 0 && worlds.map((w, i) => (
        <button key={w.key} ref={(el) => { worldEls.current[i] = el }} type="button" className={`world ${w.project ? '' : 'unmade'}`} {...hold}
          style={{ '--c': w.color, width: w.size, height: w.size }} onClick={() => setPicked(i)}
          aria-label={w.project ? `${w.project.name}: ${w.project.blurb}` : 'An unmade wish'}>
          <span className="world-ball"><span className="world-bands" style={{ animationDuration: `${10 + (i % 3) * 4}s` }} /></span>
          {w.ring && <span className="world-ring" />}
          <span className="world-name">{w.project ? w.project.name : 'an unmade wish'}</span>
        </button>
      ))}

      {chosen ? (
        <div className="absolute inset-x-4 bottom-4 z-40 mx-auto max-w-md rounded-2xl border bg-[#05070f]/85 p-5 backdrop-blur" style={{ borderColor: `${chosen.color}55`, boxShadow: `0 0 40px -12px ${chosen.color}` }}>
          <button type="button" onClick={() => setPicked(null)} className="absolute right-4 top-3 text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close">×</button>
          {chosen.project ? (
            <>
              <h2 className="font-display text-2xl font-bold text-white">{chosen.project.name}</h2>
              <p className="mt-1 text-lg text-lichen/85">{chosen.project.blurb}</p>
              <p className="mt-3 flex items-center justify-between font-display text-xs tracking-[0.3em]" style={{ color: chosen.color }}>
                <span>{status.label.toUpperCase()} · <span className="text-lichen/60">{status.note}</span></span>
                {chosen.project.url && <a href={chosen.project.url} {...(chosen.project.url.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' })} className="rounded-full px-4 py-1.5 font-bold text-[#06140f]" style={{ background: chosen.color }}>LAND HERE →</a>}
              </p>
            </>
          ) : (
            <>
              <h2 className="font-display text-xl font-bold text-white">An unmade wish</h2>
              <p className="mt-1 text-lg italic text-lichen/75">A world still waiting to be wished into being. Add a fan game to the Starfall Well and it will start to orbit here.</p>
            </>
          )}
        </div>
      ) : (
        <p className="pointer-events-none absolute inset-x-0 bottom-5 z-40 text-center font-display text-xs tracking-[0.35em] text-ember/50">CLICK A WORLD TO VISIT IT</p>
      )}
    </section>
  )
}
