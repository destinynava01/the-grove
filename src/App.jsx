import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cloud } from './cloud'
import Forest from './Forest'
import { NoteBoard, NoteCard, NoteEditor } from './Notes'
import { useNotes, useSession } from './noteStore'
import { AREAS, PROJECTS } from './projects'
import { go, useRoute } from './router'
import { GladeScene, JournalScene, WellScene, WorkshopScene } from './Scenes'
import { Seed, Stone } from './Stones'
import { PetWalker, Resident, Walker } from './Traveler'
import { WardrobePage } from './Wardrobe'
import { Workbench } from './Workshop'
import { Cabinet } from './Cabinet'
import { AmbienceControl } from './Ambience'
import { MonarchsPage } from './Monarchs'
import { StoryPage } from './Story'
import { HopesPeakPage } from './HopesPeak'
import { SharedStoryPage } from './SharedStory'
import { AnimatePresence, motion } from 'motion/react'
import { Reveal } from './Reveal'
import { JukeboxProp, MusicBoundary, MusicPlayer } from './Jukebox'
import { RECORDS } from './music'
import { useTraveler } from './travelerLook'
import { smoothPath, useArrowKeys, useIdlePose, usePathWalker } from './walker'
import { WellPage } from './Well'

// The Grove: my home page. The clearing (#/) shows four portals; each opens its own place: the Workshop, the Memory
// Glade, the Starfall Well (projects and notes) and the Journal (every note). Wells drop you into their own world.
const JOURNAL = { id: 'journal', title: 'The Journal', subtitle: 'Every note I\'ve left in the Grove', rune: 'ᚨ', glow: '#86efac' }
const PLACES = [...AREAS, JOURNAL]
const OWN_SCENES = { workshop: WorkshopScene, memories: GladeScene, journal: JournalScene }
const SCENES = Object.fromEntries(PLACES.map((p) => [p.id, OWN_SCENES[p.id] ?? (p.kind === 'well' ? WellScene : JournalScene)]))

export default function App() {
  const route = useRoute()
  const session = useSession()
  const api = useNotes(session)
  const [look, setLook, lookSynced] = useTraveler(session)
  const place = PLACES.find((p) => p.id === route)
  // A story shared with a friend: #/read/<token>
  const shared = route.startsWith('read/') ? route.slice('read/'.length) : null
  // The jukebox's player lives up here so the music keeps playing from page to page
  const [music, setMusic] = useState({ open: false, playing: false, small: false, record: 0 })
  const playMusic = () => setMusic((m) => ({ ...m, open: true, small: false }))
  return (
    <>
      <Forest />
      <main className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-8">
        {!place && route === 'wardrobe' && <WardrobePage look={look} setLook={setLook} synced={lookSynced} />}
        {!place && route === 'monarchs' && <MonarchsPage session={session} />}
        {!place && route === 'story' && <StoryPage session={session} />}
        {!place && route === 'hopes-peak' && <HopesPeakPage session={session} />}
        {!place && shared && <SharedStoryPage token={shared} />}
        {!place && !shared && !['wardrobe', 'monarchs', 'story', 'hopes-peak'].includes(route) && <Clearing api={api} look={look} music={music} playMusic={playMusic} />}
        {place?.kind === 'well' && <WellPage place={place} api={api} look={look} />}
        {place && place.id !== 'journal' && place.kind !== 'well' && <PlacePage place={place} api={api} look={look} />}
        {place?.id === 'journal' && <JournalPage api={api} look={look} />}
        {!shared && <Footer session={session} api={api} />}
      </main>
      <AnimatePresence>
        {music.open && (
          <motion.div key="jukebox" className="relative z-[55]" initial={{ opacity: 0, y: 40, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.96 }} transition={{ type: 'spring', stiffness: 180, damping: 20 }}>
            <MusicBoundary><MusicPlayer music={music} setMusic={setMusic} /></MusicBoundary>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

// Where the traveler last went in, so they come back out beside the same portal
let lastStop = null

// The path along the trail: it runs left to right beneath the portals, dipping and rising between them, with a stop
// under each portal's door. Measured from where the portals actually sit, so it fits any screen.
function useTrail(track, cards) {
  const [trail, setTrail] = useState(null)
  useLayoutEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () => {
      const cs = cards.current.filter(Boolean)
      if (!cs.length) return
      const y = Math.max(...cs.map((c) => c.offsetTop + c.offsetHeight)) + 54
      const stops = cs.map((c) => ({ id: c.dataset.place, x: c.offsetLeft + c.offsetWidth / 2, y }))
      const pts = [{ x: 24, y: y + 6 }]
      stops.forEach((s, i) => {
        const prev = i ? stops[i - 1].x : 24
        pts.push({ x: (prev + s.x) / 2, y: y + (i % 2 ? -16 : 16) }, { x: s.x, y })
      })
      const last = stops[stops.length - 1].x
      pts.push({ x: (last + el.scrollWidth - 24) / 2, y: y + (stops.length % 2 ? -16 : 16) }, { x: el.scrollWidth - 24, y })
      const d = smoothPath(pts)
      setTrail((t) => (t?.d === d ? t : { d, stops, width: el.scrollWidth }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [track, cards])
  return trail
}

// The stops along the path: the jukebox (if it has records) and then each place
const STOPS = [...(RECORDS.length ? [{ id: 'jukebox', glow: '#f472b6' }] : []), ...PLACES]

function Clearing({ api, look, music, playMusic }) {
  const scroller = useRef(null)
  const track = useRef(null)
  const cards = useRef([])
  const pathRef = useRef(null)
  const trail = useTrail(track, cards)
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
    const portal = i === null ? null : cards.current[i]?.querySelector('a.portal, .jukebox') ?? null
    if (near.current === portal) return
    near.current?.classList.remove('near')
    portal?.classList.add('near')
    near.current = portal
  }
  // Slide the view sideways so the traveler stays in the middle part of it
  const follow = (x, smooth = false) => {
    const sc = scroller.current
    if (!sc) return
    const margin = sc.clientWidth * 0.3
    let to = sc.scrollLeft
    if (x < sc.scrollLeft + margin) to = x - margin
    else if (x > sc.scrollLeft + sc.clientWidth - margin) to = x - sc.clientWidth + margin
    if (to !== sc.scrollLeft) sc.scrollTo({ left: to, behavior: smooth ? 'smooth' : 'instant' })
  }

  // While walking: light up the portal you're beside, and keep you in view
  const walker = usePathWalker(pathRef, trail?.d, (L, p, byKeys) => {
    const i = stopL.current.findIndex((s) => Math.abs(s - L) < 40)
    setNear(i >= 0 ? i : null)
    follow(p.x)
    sprinkle(L, p)
    if (!byKeys) return
    const r = scroller.current.getBoundingClientRect()
    if (r.top < 0 || r.bottom > window.innerHeight) window.scrollBy(0, r.top < 0 ? r.top - 20 : r.bottom - window.innerHeight + 20)
  })
  const { pose, walkTo, jump, enter } = walker
  const idle = useIdlePose(pose.walking || pose.entering)

  // Walking trails: every few steps, drop a sparkle (or petal, star, bubble, footprint) behind you
  const fx = useRef(null)
  const lastFx = useRef({ L: 0, n: 0 })
  function sprinkle(L, p) {
    const kind = look.trail
    if (!kind || kind === 'none' || !fx.current || Math.abs(L - lastFx.current.L) < 15) return
    const n = ++lastFx.current.n
    lastFx.current.L = L
    const dot = document.createElement('span')
    dot.className = `fx fx-${kind}`
    const side = kind === 'footprints' ? (n % 2 ? -3 : 3) : (Math.random() - 0.5) * 18
    dot.style.left = `${p.x + (kind === 'footprints' ? 0 : side)}px`
    dot.style.top = `${p.y - (kind === 'footprints' ? 2 + side / 3 : 6 + Math.random() * 22)}px`
    dot.style.setProperty('--c', look.light)
    dot.addEventListener('animationend', () => dot.remove())
    fx.current.appendChild(dot)
  }

  // Once the path is drawn: find each stop on it, and put the traveler back where they left
  useLayoutEffect(() => {
    if (!trail || !pathRef.current) return
    stopL.current = trail.stops.map((s) => lengthNear(s.x, s.y))
    const back = trail.stops.findIndex((s) => s.id === lastStop)
    if (back >= 0 && walker.st.current.L === 0) {
      jump(stopL.current[back])
      setNear(back)
      follow(trail.stops[back].x)
    }
  }, [trail]) // eslint-disable-line react-hooks/exhaustive-deps

  // The portal you go through (or came back out of) is the one whose picture morphs to and from the place's banner
  const markPortal = (id) => {
    for (const art of document.querySelectorAll('.portal-art')) art.style.viewTransitionName = ''
    const art = document.querySelector(`a.portal[data-place="${id}"] .portal-art`)
    if (art) art.style.viewTransitionName = 'place-art'
  }
  useLayoutEffect(() => { if (lastStop) markPortal(lastStop) }, [])
  const goThrough = (id) => {
    lastStop = id
    markPortal(id)
    const place = PLACES.find((p) => p.id === id)
    enter(() => go(id, place?.kind === 'well' ? 'fall' : null))
  }

  useArrowKeys({
    walker,
    enabled: Boolean(trail),
    onAction: () => {
      if (!near.current) return false
      if (near.current.dataset.place === 'jukebox') playMusic()
      else goThrough(near.current.dataset.place)
      return true
    },
  })

  // Clicking a portal: walk the path to its door and step through (down a well, you fall)
  const visit = (e, place) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !trail) return
    e.preventDefault()
    const i = trail.stops.findIndex((s) => s.id === place.id)
    walkTo(stopL.current[i], () => goThrough(place.id))
  }
  // Clicking the jukebox: walk over to it and start the music
  const toJukebox = () => {
    if (!trail) return playMusic()
    walkTo(stopL.current[trail.stops.findIndex((s) => s.id === 'jukebox')], playMusic)
  }
  // Clicking the ground: walk to the nearest bit of path
  const wander = (e) => {
    if (e.target.closest('a, button') || !trail) return
    const r = track.current.getBoundingClientRect()
    walkTo(lengthNear(e.clientX - r.left, e.clientY - r.top))
  }
  // The ‹ › buttons slide the view without moving the traveler
  const slide = (dir) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.7, behavior: 'smooth' })

  return (
    <>
      <header className="flex min-h-[64vh] flex-col items-center justify-center text-center">
        <p className="rise font-display text-xs tracking-[0.6em] text-moss/80 sm:text-sm">ENTER QUIETLY</p>
        <h1 className="glow-title title-shimmer mt-4 text-[13vw] leading-none sm:text-8xl" aria-label="The Grove">
          {[...'The Grove'].map((ch, i) => <span key={i} className="title-letter" style={{ animationDelay: `${0.15 + i * 0.07}s` }} aria-hidden="true">{ch === ' ' ? '\u00a0' : ch}</span>)}
        </h1>
        <p className="rise mt-6 max-w-xl text-xl italic text-lichen/85 sm:text-2xl" style={{ animationDelay: '0.3s' }}>
          A hidden clearing for the things I make: experiments, memories turned into games, and fan worlds to fall into.
        </p>
        <button type="button" onClick={() => document.getElementById('portals')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          className="rise mt-12 flex flex-col items-center gap-2 text-moss/70 transition hover:text-moss" style={{ animationDelay: '0.45s' }} aria-label="Walk into the forest">
          <span className="font-display text-xs tracking-[0.4em]">WALK IN</span>
          <svg width="22" height="34" viewBox="0 0 22 34" className="animate-bounce" aria-hidden="true"><path d="M11 2 L11 30 M3 22 L11 31 L19 22" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
        </button>
      </header>

      <section id="portals" className="relative scroll-mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <a href="#/wardrobe" className="font-display text-xs tracking-[0.25em] text-moss/60 transition hover:text-moss">
            {look.name ? `✎ ${look.name.toUpperCase()} · DRESS-UP ROOM` : '✎ DRESS-UP ROOM'}
          </a>
          <p className="font-display text-xs tracking-[0.45em] text-moss/70">A PATH WINDS THROUGH THE GROVE</p>
          <p className="hidden font-display text-[0.65rem] tracking-[0.3em] text-moss/40 sm:block">← → TO WALK · ENTER TO GO IN</p>
        </div>

        <div className="trail-view relative mt-6 -mx-4 sm:-mx-8">
          <div ref={scroller} className="trail-scroller overflow-x-auto overflow-y-hidden">
            <div ref={track} onClick={wander} className="relative flex w-max items-start gap-24 px-28 pb-28 pt-6 sm:gap-32 sm:px-40">
              {trail && <Trail d={trail.d} stops={trail.stops} width={trail.width} pathRef={pathRef} />}
              {STOPS.map((p, i) => (p.id === 'jukebox' ? (
                <div key={p.id} ref={(el) => { cards.current[i] = el }} data-place={p.id} className="relative w-[120px] shrink-0 self-end sm:w-[140px]">
                  <JukeboxProp playing={music.open && music.playing} onPlay={toJukebox} />
                </div>
              ) : (
                <div key={p.id} ref={(el) => { cards.current[i] = el }} data-place={p.id} className="relative w-[min(78vw,330px)] shrink-0">
                  <Portal place={p} api={api} delay={i * 0.12} onVisit={visit} />
                </div>
              )))}
              <div ref={fx} className="pointer-events-none absolute inset-0 z-[15]" aria-hidden="true" />
              <PetWalker look={look} ready={Boolean(trail)} petRef={walker.pet} />
              <Walker look={look} pose={pose} idle={idle} ready={Boolean(trail)} walkerRef={walker.el} />
            </div>
          </div>
          <button type="button" onClick={() => slide(-1)} className="trail-arrow left-1 sm:left-2" aria-label="Look left along the path">‹</button>
          <button type="button" onClick={() => slide(1)} className="trail-arrow right-1 sm:right-2" aria-label="Look right along the path">›</button>
        </div>
      </section>

      {api.mode !== 'locked' && api.mode !== 'loading' && api.notes.length > 0 && <Recent api={api} />}
    </>
  )
}

// The path itself: packed earth with pebbles, a glowing stepping stone under each portal, lanterns between
function Trail({ d, stops, width, pathRef }) {
  const glow = Object.fromEntries(STOPS.map((p) => [p.id, p.glow]))
  const lanterns = stops.slice(1).map((s, i) => ({ x: (stops[i].x + s.x) / 2, y: s.y }))
  return (
    <svg className="pointer-events-none absolute left-0 top-0 h-full overflow-visible" width={width} aria-hidden="true">
      <path d={d} fill="none" stroke="#9fe3b8" strokeOpacity="0.05" strokeWidth="64" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#21180f" strokeOpacity="0.85" strokeWidth="34" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#3d2f20" strokeOpacity="0.9" strokeWidth="24" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#8a7660" strokeOpacity="0.45" strokeWidth="3.5" strokeDasharray="1 19" strokeLinecap="round" />
      <path ref={pathRef} d={d} fill="none" stroke="none" />
      {stops.map((s) => (
        <g key={s.id}>
          <line x1={s.x} y1={s.y - 54} x2={s.x} y2={s.y - 12} stroke={glow[s.id]} strokeOpacity="0.25" strokeWidth="2" strokeDasharray="2 5" />
          <ellipse cx={s.x} cy={s.y} rx="22" ry="7" fill={glow[s.id]} opacity="0.35" />
          <ellipse cx={s.x} cy={s.y} rx="42" ry="14" fill={glow[s.id]} opacity="0.08" />
        </g>
      ))}
      {lanterns.map((l, i) => (
        <g key={i}>
          <circle cx={l.x} cy={l.y + 2 - 34 - 18} r="20" fill="#fde68a" opacity="0.1" />
          <line x1={l.x} y1={l.y - 22} x2={l.x} y2={l.y - 48} stroke="#3d3022" strokeWidth="3" strokeLinecap="round" />
          <rect x={l.x - 4} y={l.y - 58} width="8" height="10" rx="2" fill="#fde68a" className="flicker" />
          <path d={`M${l.x - 5} ${l.y - 58} L${l.x + 5} ${l.y - 58} L${l.x} ${l.y - 63} Z`} fill="#3d3022" />
        </g>
      ))}
    </svg>
  )
}

function Portal({ place, api, delay, onVisit }) {
  const Scene = SCENES[place.id]
  const stones = PROJECTS.filter((p) => p.area === place.id).length
  const notes = api.mode === 'locked' ? null : api.notes.filter((n) => place.id === 'journal' || n.section === place.id).length
  const bits = [place.id !== 'journal' && `${stones} ${stones === 1 ? 'stone' : 'stones'}`, notes !== null && `${notes} ${notes === 1 ? 'note' : 'notes'}`].filter(Boolean)
  return (
    <a href={`#/${place.id}`} data-place={place.id} onClick={(e) => onVisit(e, place)} data-tilt className="portal rise group" style={{ '--glow': place.glow, animationDelay: `${delay}s` }}>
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
        {recent.map((n, i) => <Reveal key={n.id} delay={i * 0.08}><NoteCard note={n} showPlace onOpen={() => setEditing(n)} /></Reveal>)}
      </div>
      {editing && <NoteEditor note={editing} api={api} onClose={() => setEditing(null)} />}
    </section>
  )
}

// Where the traveler stands in each place's scene
const RESIDENT_AT = { workshop: '76%', memories: '78%', journal: '76%' }

function PlaceHeader({ place, look }) {
  const Scene = SCENES[place.id]
  return (
    <>
      <a href="#/" className="mt-8 inline-block font-display text-sm tracking-[0.25em] text-moss/80 hover:text-moss">← BACK TO THE CLEARING</a>
      <header className="place-banner rise mt-4" style={{ '--glow': place.glow, viewTransitionName: 'place-art' }}>
        <div className="absolute inset-0"><Scene /></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#03070d] via-[#03070d]/30 to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-6 sm:p-10">
          <span className="rune text-5xl" style={{ color: place.glow, textShadow: `0 0 18px ${place.glow}` }} aria-hidden="true">{place.rune}</span>
          <h1 className="glow-title mt-2 text-4xl sm:text-6xl">{place.title}</h1>
          <p className="mt-2 text-xl italic text-lichen/85">{place.subtitle}</p>
        </div>
        {look && <Resident look={look} at={RESIDENT_AT[place.id] ?? '76%'} />}
      </header>
    </>
  )
}

function PlacePage({ place, api, look }) {
  const items = PROJECTS.filter((p) => p.area === place.id)
  return (
    <>
      <PlaceHeader place={place} look={look} />
      {place.id === 'workshop' && <><Workbench /><Cabinet /><AmbienceControl /></>}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold tracking-wide text-white">Stones</h2>
        <div className="mt-6 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => <Reveal key={p.name} delay={i * 0.08}><Stone project={p} glow={place.glow} /></Reveal>)}
          {Array.from({ length: items.length ? 1 : 3 }, (_, i) => <Seed key={i} glow={place.glow} first={items.length === 0 && i === 0} />)}
        </div>
      </section>
      <NoteBoard api={api} section={place.id} heading={`Notes in ${place.title.replace('The ', 'the ')}`} />
    </>
  )
}

function JournalPage({ api, look }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return api.notes.filter((n) => (filter === 'all' || n.section === filter) && (!q || `${n.title} ${n.body}`.toLowerCase().includes(q)))
  }, [api.notes, filter, query])
  const chip = (on) => `rounded-full border px-4 py-1.5 font-display text-sm tracking-wide transition ${on ? 'border-moss bg-moss/15 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`
  return (
    <>
      <PlaceHeader place={JOURNAL} look={look} />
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
