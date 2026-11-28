import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cloud } from './cloud'
import Forest from './Forest'
import { NoteBoard, NoteCard, NoteEditor } from './Notes'
import { useNotes, useSession } from './noteStore'
import { AREAS, PROJECTS } from './projects'
import { go, useRoute } from './router'
import { GladeScene, JournalScene, WellScene, WorkshopScene } from './Scenes'
import { Seed, Stone } from './Stones'
import { TravelerMaker, Walker } from './Traveler'
import { useTraveler } from './travelerLook'
import { HOME_Y, roundedPath, useArrowKeys, usePathWalker } from './walker'
import { WellPage } from './Well'

// The Grove: my home page. The clearing (#/) shows four portals; each opens its own place: the Workshop, the Memory
// Glade, the Wishing Well (projects and notes) and the Journal (every note).
const JOURNAL = { id: 'journal', title: 'The Journal', subtitle: 'Every note I\'ve left in the Grove', rune: 'ᚨ', glow: '#86efac' }
const PLACES = [...AREAS, JOURNAL]
const SCENES = { workshop: WorkshopScene, memories: GladeScene, wishes: WellScene, journal: JournalScene }

export default function App() {
  const route = useRoute()
  const session = useSession()
  const api = useNotes(session)
  const [look, setLook] = useTraveler()
  const place = PLACES.find((p) => p.id === route)
  return (
    <>
      <Forest />
      <main className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-8">
        {!place && <Clearing api={api} look={look} setLook={setLook} />}
        {place?.id === 'wishes' && <WellPage place={place} api={api} look={look} />}
        {place && place.id !== 'journal' && place.id !== 'wishes' && <PlacePage place={place} api={api} />}
        {place?.id === 'journal' && <JournalPage api={api} />}
        <Footer session={session} api={api} />
      </main>
    </>
  )
}

// Where the traveler last went in, so they come back out beside the same portal
let lastStop = null

// The winding path through the clearing: it starts at the top, passes beside each portal's door, and crosses over
// between them. Measured from where the portals actually sit, so it fits any screen.
function useTrail(area, rows) {
  const [trail, setTrail] = useState(null)
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    const measure = () => {
      const W = el.clientWidth
      const rs = rows.current.filter(Boolean).map((w, i) => {
        const left = i % 2 === 0
        const x0 = w.offsetLeft
        const x1 = x0 + w.offsetWidth
        const empty = left ? W - x1 : x0
        const off = Math.min(empty / 2, Math.max(36, empty * 0.24))
        const art = w.querySelector('.portal-art')
        return { id: w.dataset.place, left, top: w.offsetTop, bottom: w.offsetTop + w.offsetHeight, x: left ? x1 + off : x0 - off, door: w.offsetTop + art.offsetTop + art.offsetHeight - 6 }
      })
      if (!rs.length) return
      const pts = [{ x: rs[0].x, y: HOME_Y }]
      rs.forEach((r, i) => {
        pts.push({ x: r.x, y: r.door })
        const next = rs[i + 1]
        if (next) { const gy = (r.bottom + next.top) / 2; pts.push({ x: r.x, y: gy }, { x: next.x, y: gy }) }
        else pts.push({ x: r.x, y: r.bottom + 40 })
      })
      const d = roundedPath(pts, 46)
      setTrail((t) => (t?.d === d ? t : { d, stops: rs.map((r) => ({ id: r.id, x: r.x, y: r.door, left: r.left })) }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [area, rows])
  return trail
}

function Clearing({ api, look, setLook }) {
  const area = useRef(null)
  const rows = useRef([])
  const pathRef = useRef(null)
  const trail = useTrail(area, rows)
  const [making, setMaking] = useState(false)
  const stopL = useRef([]) // how far along the path each portal's stop is
  const near = useRef(null)

  const lengthNear = (x, y) => {
    const path = pathRef.current
    let best = 0
    let bestD = Infinity
    for (let L = 0, end = path.getTotalLength(); L <= end; L += 4) {
      const p = path.getPointAtLength(L)
      const dist = (p.x - x) ** 2 + (p.y - y) ** 2
      if (dist < bestD) { bestD = dist; best = L }
    }
    return best
  }
  const setNear = (i) => {
    const portal = i === null ? null : rows.current[i]?.querySelector('a.portal') ?? null
    if (near.current === portal) return
    near.current?.classList.remove('near')
    portal?.classList.add('near')
    near.current = portal
  }

  // While walking: light up the portal you're beside, and (with the keys) keep you in view
  const walker = usePathWalker(pathRef, trail?.d, (L, p, byKeys) => {
    const i = stopL.current.findIndex((s) => Math.abs(s - L) < 40)
    setNear(i >= 0 ? i : null)
    if (!byKeys) return
    const feet = area.current.getBoundingClientRect().top + p.y
    if (feet > window.innerHeight - 90) window.scrollBy(0, feet - (window.innerHeight - 90))
    else if (feet < 150) window.scrollBy(0, feet - 150)
  })
  const { pose, walkTo, jump, enter } = walker

  // Once the path is drawn: find each stop on it, and put the traveler back where they left
  useLayoutEffect(() => {
    if (!trail || !pathRef.current) return
    stopL.current = trail.stops.map((s) => lengthNear(s.x, s.y))
    const back = trail.stops.findIndex((s) => s.id === lastStop)
    if (back >= 0 && walker.st.current.L === 0) { jump(stopL.current[back]); setNear(back) }
  }, [trail]) // eslint-disable-line react-hooks/exhaustive-deps

  const goThrough = (id) => { lastStop = id; enter(() => go(id, id === 'wishes' ? 'fall' : null)) }

  useArrowKeys({
    walker,
    enabled: !making && Boolean(trail),
    onAction: () => {
      if (!near.current) return false
      goThrough(near.current.dataset.place)
      return true
    },
  })

  // Walk along the path to L (popping onto the path nearby first if the traveler is out of sight), then do `then`
  const travel = (L, then) => {
    const s = walker.st.current
    const here = pathRef.current.getPointAtLength(s.L)
    const feet = area.current.getBoundingClientRect().top + here.y
    if (feet < 0 || feet > window.innerHeight) jump(Math.max(0, L + (L > s.L ? -320 : 320)))
    walkTo(L, then)
  }
  // Clicking a portal: walk the path to its door and step through (down the Wishing Well, you fall)
  const visit = (e, place) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !trail) return
    e.preventDefault()
    const i = trail.stops.findIndex((s) => s.id === place.id)
    travel(stopL.current[i], () => goThrough(place.id))
  }
  // Clicking the ground: walk to the nearest bit of path
  const wander = (e) => {
    if (e.target.closest('a, button') || !trail) return
    const a = area.current.getBoundingClientRect()
    travel(lengthNear(e.clientX - a.left, e.clientY - a.top))
  }

  return (
    <>
      <header className="flex min-h-[72vh] flex-col items-center justify-center text-center">
        <p className="rise font-display text-xs tracking-[0.6em] text-moss/80 sm:text-sm">ENTER QUIETLY</p>
        <h1 className="rise glow-title mt-4 text-[13vw] leading-none sm:text-8xl" style={{ animationDelay: '0.15s' }}>The Grove</h1>
        <p className="rise mt-6 max-w-xl text-xl italic text-lichen/85 sm:text-2xl" style={{ animationDelay: '0.3s' }}>
          A hidden clearing for the things I make: experiments, memories turned into games, and the games I always wanted to build.
        </p>
        <button type="button" onClick={() => document.getElementById('portals')?.scrollIntoView({ behavior: 'smooth' })}
          className="rise mt-12 flex flex-col items-center gap-2 text-moss/70 transition hover:text-moss" style={{ animationDelay: '0.45s' }} aria-label="Walk into the forest">
          <span className="font-display text-xs tracking-[0.4em]">WALK IN</span>
          <svg width="22" height="34" viewBox="0 0 22 34" className="animate-bounce" aria-hidden="true"><path d="M11 2 L11 30 M3 22 L11 31 L19 22" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
        </button>
      </header>

      <section id="portals" ref={area} onClick={wander} className="relative scroll-mt-8 pb-16">
        {trail && <Trail d={trail.d} stops={trail.stops} pathRef={pathRef} />}
        <p className="relative text-center font-display text-xs tracking-[0.5em] text-moss/70">A PATH WINDS THROUGH THE GROVE</p>
        <p className="relative mt-2 hidden text-center font-display text-[0.65rem] tracking-[0.35em] text-moss/40 sm:block">ARROW KEYS TO WALK THE PATH · ENTER TO GO IN</p>
        <button type="button" onClick={() => setMaking(true)} className="absolute left-0 top-9 z-30 font-display text-xs tracking-[0.25em] text-moss/60 transition hover:text-moss">
          {look.name ? `✎ ${look.name.toUpperCase()}` : '✎ YOUR TRAVELER'}
        </button>
        <div className="mt-24 flex flex-col gap-14 sm:gap-20">
          {PLACES.map((p, i) => (
            <div key={p.id} ref={(el) => { rows.current[i] = el }} data-place={p.id} className={`w-[78%] sm:w-1/2 ${i % 2 ? 'ml-auto' : ''}`}>
              <Portal place={p} api={api} delay={i * 0.12} onVisit={visit} />
            </div>
          ))}
        </div>
        <Walker look={look} pose={pose} ready={Boolean(trail)} walkerRef={walker.el} />
      </section>
      {making && <TravelerMaker look={look} onSave={setLook} onClose={() => setMaking(false)} />}

      {api.mode !== 'locked' && api.mode !== 'loading' && api.notes.length > 0 && <Recent api={api} />}
    </>
  )
}

// The path itself: packed earth with pebbles, and a lantern at each portal's stop
function Trail({ d, stops, pathRef }) {
  const glow = Object.fromEntries(PLACES.map((p) => [p.id, p.glow]))
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <path d={d} fill="none" stroke="#9fe3b8" strokeOpacity="0.05" strokeWidth="64" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#21180f" strokeOpacity="0.85" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#3d2f20" strokeOpacity="0.9" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#8a7660" strokeOpacity="0.45" strokeWidth="3.5" strokeDasharray="1 19" strokeLinecap="round" />
      <path ref={pathRef} d={d} fill="none" stroke="none" />
      {stops.map((s) => {
        const x = s.x + (s.left ? 30 : -30)
        const c = glow[s.id]
        return (
          <g key={s.id}>
            <circle cx={x} cy={s.y - 34} r="22" fill={c} opacity="0.12" />
            <line x1={x} y1={s.y} x2={x} y2={s.y - 30} stroke="#3d3022" strokeWidth="3" strokeLinecap="round" />
            <rect x={x - 4} y={s.y - 40} width="8" height="10" rx="2" fill={c} className="flicker" />
            <path d={`M${x - 5} ${s.y - 40} L${x + 5} ${s.y - 40} L${x} ${s.y - 45} Z`} fill="#3d3022" />
          </g>
        )
      })}
    </svg>
  )
}

function Portal({ place, api, delay, onVisit }) {
  const Scene = SCENES[place.id]
  const stones = PROJECTS.filter((p) => p.area === place.id).length
  const notes = api.mode === 'locked' ? null : api.notes.filter((n) => place.id === 'journal' || n.section === place.id).length
  const bits = [place.id !== 'journal' && `${stones} ${stones === 1 ? 'stone' : 'stones'}`, notes !== null && `${notes} ${notes === 1 ? 'note' : 'notes'}`].filter(Boolean)
  return (
    <a href={`#/${place.id}`} data-place={place.id} onClick={(e) => onVisit(e, place)} className="portal rise group" style={{ '--glow': place.glow, animationDelay: `${delay}s` }}>
      <div className="portal-art"><Scene /></div>
      <div className="relative px-6 pb-6 pt-4">
        <div className="flex items-center gap-3">
          <span className="rune text-3xl" style={{ color: place.glow, textShadow: `0 0 14px ${place.glow}` }} aria-hidden="true">{place.rune}</span>
          <h2 className="font-display text-2xl font-bold tracking-wide text-white">{place.title}</h2>
        </div>
        <p className="mt-1 text-lg italic text-lichen/75">{place.subtitle}</p>
        <p className="mt-3 flex items-center justify-between font-display text-xs tracking-[0.25em]" style={{ color: place.glow }}>
          <span>{bits.join(' · ').toUpperCase()}</span>
          <span className="transition group-hover:translate-x-1">ENTER →</span>
        </p>
      </div>
    </a>
  )
}

function Recent({ api }) {
  const [editing, setEditing] = useState(null)
  const recent = api.notes.slice(0, 3)
  return (
    <section className="mt-20">
      <div className="flex items-end justify-between border-b border-moss/15 pb-3">
        <h2 className="font-display text-2xl font-bold tracking-wide text-white">Lately in the Journal</h2>
        <a href="#/journal" className="font-display text-xs tracking-[0.3em] text-moss/80 hover:text-moss">ALL NOTES →</a>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {recent.map((n) => <NoteCard key={n.id} note={n} showPlace onOpen={() => setEditing(n)} />)}
      </div>
      {editing && <NoteEditor note={editing} api={api} onClose={() => setEditing(null)} />}
    </section>
  )
}

function PlaceHeader({ place }) {
  const Scene = SCENES[place.id]
  return (
    <>
      <a href="#/" className="mt-8 inline-block font-display text-sm tracking-[0.25em] text-moss/80 hover:text-moss">← BACK TO THE CLEARING</a>
      <header className="place-banner rise mt-4" style={{ '--glow': place.glow }}>
        <div className="absolute inset-0"><Scene /></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#03070d] via-[#03070d]/30 to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-6 sm:p-10">
          <span className="rune text-5xl" style={{ color: place.glow, textShadow: `0 0 18px ${place.glow}` }} aria-hidden="true">{place.rune}</span>
          <h1 className="glow-title mt-2 text-4xl sm:text-6xl">{place.title}</h1>
          <p className="mt-2 text-xl italic text-lichen/85">{place.subtitle}</p>
        </div>
      </header>
    </>
  )
}

function PlacePage({ place, api }) {
  const items = PROJECTS.filter((p) => p.area === place.id)
  return (
    <>
      <PlaceHeader place={place} />
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold tracking-wide text-white">Stones</h2>
        <div className="mt-6 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => <Stone key={p.name} project={p} glow={place.glow} />)}
          {Array.from({ length: items.length ? 1 : 3 }, (_, i) => <Seed key={i} glow={place.glow} first={items.length === 0 && i === 0} />)}
        </div>
      </section>
      <NoteBoard api={api} section={place.id} heading={`Notes in ${place.title.replace('The ', 'the ')}`} />
    </>
  )
}

function JournalPage({ api }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return api.notes.filter((n) => (filter === 'all' || n.section === filter) && (!q || `${n.title} ${n.body}`.toLowerCase().includes(q)))
  }, [api.notes, filter, query])
  const chip = (on) => `rounded-full border px-4 py-1.5 font-display text-sm tracking-wide transition ${on ? 'border-moss bg-moss/15 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`
  return (
    <>
      <PlaceHeader place={JOURNAL} />
      {api.mode !== 'locked' && api.mode !== 'loading' && (
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button type="button" className={chip(filter === 'all')} onClick={() => setFilter('all')}>Everything</button>
          {PLACES.map((p) => <button key={p.id} type="button" className={chip(filter === p.id)} onClick={() => setFilter(p.id)}><span className="rune mr-1" style={{ color: p.glow }}>{p.rune}</span>{p.title.replace('The ', '')}</button>)}
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the pages…" aria-label="Search notes"
            className="ml-auto w-full rounded-full border border-white/15 bg-black/30 px-4 py-1.5 text-lg text-lichen placeholder:text-lichen/40 focus:border-moss/50 focus:outline-none sm:w-64" />
        </div>
      )}
      <NoteBoard api={api} section={filter === 'all' ? 'journal' : filter} notes={shown} heading={filter === 'all' ? 'Every note' : `Notes in ${PLACES.find((p) => p.id === filter)?.title.replace('The ', 'the ')}`} showPlace
        emptyText={query ? 'Nothing in the pages matches that.' : undefined} />
    </>
  )
}

function Footer({ session, api }) {
  return (
    <footer className="mt-24 flex flex-col items-center gap-2 text-center">
      <p className="font-display text-xs tracking-[0.35em] text-moss/50">ᚷ · THE GROVE · ᚷ</p>
      <p className="text-sm italic text-lichen/45">
        {api.mode === 'local' && 'Notes are kept in this browser.'}
        {api.mode === 'cloud' && <>Signed in as {session.user.email} · <button type="button" className="underline hover:text-lichen" onClick={() => cloud.auth.signOut()}>seal the journal</button></>}
        {api.mode === 'locked' && <a href="#/journal" className="underline hover:text-lichen">🔑 Unseal the journal</a>}
      </p>
    </footer>
  )
}
