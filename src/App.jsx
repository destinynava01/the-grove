import { useMemo, useRef, useState } from 'react'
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
import { HOME_Y, useWalker } from './walker'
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

function Clearing({ api, look, setLook }) {
  const area = useRef(null)
  const { s, walkTo, enter } = useWalker(area)
  const [making, setMaking] = useState(false)
  // Clicking a portal: the traveler walks up to it and steps through (down the Wishing Well, they fall)
  const visit = (e, place) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const a = area.current.getBoundingClientRect()
    const art = e.currentTarget.querySelector('.portal-art').getBoundingClientRect()
    walkTo(art.left - a.left + art.width / 2, art.bottom - a.top - 4, () => enter(() => go(place.id, place.id === 'wishes' ? 'fall' : null)))
  }
  // Clicking the ground: wander there
  const wander = (e) => {
    if (e.target.closest('a, button')) return
    const a = area.current.getBoundingClientRect()
    walkTo(e.clientX - a.left, Math.max(HOME_Y, e.clientY - a.top))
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

      <section id="portals" ref={area} onClick={wander} className="relative scroll-mt-8">
        <p className="text-center font-display text-xs tracking-[0.5em] text-moss/70">FOUR PATHS LEAD FROM THE CLEARING</p>
        <button type="button" onClick={() => setMaking(true)} className="absolute right-0 top-9 font-display text-xs tracking-[0.25em] text-moss/60 transition hover:text-moss">
          {look.name ? `✎ ${look.name.toUpperCase()}` : '✎ YOUR TRAVELER'}
        </button>
        <div className="mt-24 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {PLACES.map((p, i) => <Portal key={p.id} place={p} api={api} delay={i * 0.12} onVisit={visit} />)}
        </div>
        <Walker look={look} s={s} />
      </section>
      {making && <TravelerMaker look={look} onSave={setLook} onClose={() => setMaking(false)} />}

      {api.mode !== 'locked' && api.mode !== 'loading' && api.notes.length > 0 && <Recent api={api} />}
    </>
  )
}

function Portal({ place, api, delay, onVisit }) {
  const Scene = SCENES[place.id]
  const stones = PROJECTS.filter((p) => p.area === place.id).length
  const notes = api.mode === 'locked' ? null : api.notes.filter((n) => place.id === 'journal' || n.section === place.id).length
  const bits = [place.id !== 'journal' && `${stones} ${stones === 1 ? 'stone' : 'stones'}`, notes !== null && `${notes} ${notes === 1 ? 'note' : 'notes'}`].filter(Boolean)
  return (
    <a href={`#/${place.id}`} onClick={(e) => onVisit(e, place)} className="portal rise group" style={{ '--glow': place.glow, animationDelay: `${delay}s` }}>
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
