import { useEffect, useMemo, useState } from 'react'
import { BOND_KINDS, BY_ID, CAST, FACTS, HOPES_PEAK, STARTING_BONDS, YEARS, loadPortraits, loadReportCard, wikiUrl } from './hopesPeakData'
import { HopesPeakPages } from './HopesPeakPages'
import { Sealed } from './Notes'
import { StoryNotes } from './StoryNotes'
import { shrinkPicture, useBonds, useStoryNotes } from './storyStore'

// Hope's Peak University, a planet in the Starfall Well: a Danganronpa college AU. It holds the chapters (the same
// writing desk as Ale's Awakening, in HopesPeakPages), the student files (everyone's report card, major and my notes
// on them), the bonds between them (a web, not pairs: a triangle needs more than one line per person) and a notes
// board. The files and bonds are kept with the story's bonds row; the chapters in the same table as Awakening's.

const PINK = '#ff2e88'
const STRIPES = { backgroundImage: `repeating-linear-gradient(-45deg, ${PINK} 0 10px, #11040a 10px 20px)` }
const recall = (key) => { try { return localStorage.getItem(`grove-hopespeak-${key}`) } catch { return null } }
const remember = (key, value) => { try { localStorage.setItem(`grove-hopespeak-${key}`, value) } catch { /* storage blocked */ } }
const initials = (name) => name.replace(/[^A-Za-z0-9 ]/g, '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
const yearOf = (id) => YEARS.find((y) => y.id === id)

export function HopesPeakPage({ session }) {
  const bonds = useBonds(session, HOPES_PEAK.id, [])
  const notes = useStoryNotes(session, HOPES_PEAK.id)
  const { tracker } = bonds
  const [tab, setTab] = useState(() => (['pages', 'bonds', 'notes'].includes(recall('tab')) ? recall('tab') : 'students'))
  const [open, setOpen] = useState(null)
  const [wiki, setWiki] = useState({})
  useEffect(() => { let live = true; loadPortraits().then((p) => { if (live) setWiki(p) }); return () => { live = false } }, [])
  const show = (t) => { setTab(t); remember('tab', t) }

  const roster = tracker.roster ?? {}
  const links = tracker.links ?? STARTING_BONDS
  const portrait = (id) => roster[id]?.portrait || wiki[id] || null
  const majorOf = (id) => roster[id]?.major ?? BY_ID[id]?.major ?? ''
  const change = (id, patch) => bonds.setTracker({ ...tracker, roster: { ...roster, [id]: { ...roster[id], ...patch } } })
  const setLinks = (next) => bonds.setTracker({ ...tracker, roster, links: next })
  const people = { portrait, majorOf, onOpen: setOpen }

  return (
    <div className="hopes-peak">
      <a href="#/wishes" className="mt-8 inline-block font-display text-sm tracking-[0.25em] text-moss/80 hover:text-moss">← BACK DOWN THE STARFALL WELL</a>
      <header className="rise relative mt-4 overflow-hidden rounded-2xl border border-[#ff2e88]/30 bg-[#0b0508]/80 p-6 backdrop-blur-sm sm:p-8">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2" style={STRIPES} />
        <Emblem className="absolute -right-6 -top-6 h-40 w-40 opacity-25 sm:h-52 sm:w-52" />
        <p className="font-display text-xs font-bold italic tracking-[0.5em]" style={{ color: PINK }}>{HOPES_PEAK.kicker}</p>
        <h1 className="mt-2 font-display text-4xl font-black italic uppercase tracking-tight text-white sm:text-6xl" style={{ textShadow: `4px 4px 0 ${PINK}` }}>{HOPES_PEAK.title}</h1>
        <p className="mt-3 max-w-2xl text-xl italic text-white/75">{HOPES_PEAK.tagline}</p>
        <p className="mt-3 inline-block -skew-x-12 bg-white px-3 py-0.5 font-display text-xs font-bold tracking-[0.3em] text-black">A SEED · STILL BEING PLANNED</p>
      </header>

      {bonds.mode === 'loading' ? <p className="mt-8 text-lg italic text-white/60">Pulling the student files…</p>
        : bonds.mode === 'locked' ? <Sealed />
        : (
          <>
            <div className="mt-8 flex w-fit -skew-x-12 border-2 border-white/80 bg-black" role="tablist" aria-label="Hope's Peak views">
              {[['pages', 'Chapters'], ['students', 'Student files'], ['bonds', 'Bonds'], ['notes', 'Notes']].map(([t, label]) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => show(t)}
                  className={`px-5 py-2 font-display text-sm font-bold uppercase tracking-widest transition ${tab === t ? 'text-black' : 'text-white/70 hover:text-white'}`}
                  style={tab === t ? { background: PINK } : undefined}>
                  <span className="inline-block skew-x-12">{label}</span>
                </button>
              ))}
            </div>
            {bonds.error && <p className="mt-4 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{bonds.error}</p>}
            {tab === 'pages' && <HopesPeakPages session={session} />}
            {tab === 'students' && <Students {...people} links={links} />}
            {tab === 'bonds' && <BondWeb {...people} links={links} setLinks={setLinks} />}
            {tab === 'notes' && <StoryNotes api={notes} />}
          </>
        )}

      {open && BY_ID[open] && (
        <StudentFile key={open} c={BY_ID[open]} own={roster[open] ?? {}} {...people} links={links}
          onChange={(patch) => change(open, patch)} onClose={() => setOpen(null)} />
      )}
    </div>
  )
}

// A black-and-white split circle with a pink slash: Hope's Peak's own mark
function Emblem({ className }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#fff" />
      <path d="M50 4 A46 46 0 0 0 50 96 Z" fill="#000" />
      <circle cx="50" cy="50" r="46" fill="none" stroke={PINK} strokeWidth="4" />
      <path d="M22 78 L78 22" stroke={PINK} strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

function Face({ src, name, className = 'h-14 w-14', round }) {
  const [broken, setBroken] = useState(false)
  const shape = round ? 'rounded-full' : 'rounded-md'
  return src && !broken
    ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className={`${className} ${shape} shrink-0 bg-white/5 object-cover object-top`} />
    : <span aria-hidden="true" className={`${className} ${shape} flex shrink-0 items-center justify-center bg-[#ff2e88]/15 font-display font-bold text-[#ff9cc8]`}>{initials(name)}</span>
}

// Everyone, by year: a card each, opening their student file
function Students({ portrait, majorOf, onOpen, links }) {
  const [find, setFind] = useState('')
  const [onlyBonded, setOnlyBonded] = useState(false)
  const bonded = useMemo(() => new Set(links.flatMap((l) => [l.a, l.b])), [links])
  const q = find.trim().toLowerCase()
  const matches = (c) => (!q || `${c.name} ${c.ultimate} ${majorOf(c.id)}`.toLowerCase().includes(q)) && (!onlyBonded || bonded.has(c.id))
  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a student, a talent, a major…" aria-label="Find a student"
          className="min-w-0 flex-1 rounded-none border-b-2 border-white/30 bg-transparent px-1 py-1.5 text-lg text-white placeholder:text-white/35 focus:border-[#ff2e88] focus:outline-none sm:max-w-sm" />
        <label className="flex items-center gap-2 font-display text-xs uppercase tracking-widest text-white/65">
          <input type="checkbox" checked={onlyBonded} onChange={(e) => setOnlyBonded(e.target.checked)} className="accent-[#ff2e88]" />
          Only those with bonds
        </label>
      </div>
      {YEARS.map((y) => {
        const shown = CAST.filter((c) => c.year === y.id && matches(c))
        if (!shown.length) return null
        return (
          <div key={y.id} className="mt-8">
            <h2 className="flex items-baseline gap-3">
              <span className="-skew-x-12 bg-white px-3 py-0.5 font-display text-lg font-black uppercase italic tracking-wider text-black">{y.label}</span>
              <span className="font-display text-xs uppercase tracking-[0.3em] text-white/50">{y.from}</span>
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => onOpen(c.id)}
                    className={`group flex w-full items-center gap-3 border-l-4 bg-black/55 p-2 text-left transition hover:bg-[#ff2e88]/10 ${c.mine ? 'border-[#ff2e88]' : 'border-white/20 hover:border-[#ff2e88]'}`}>
                    <Face src={portrait(c.id)} name={c.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-display text-base font-bold text-white">{c.name}{c.mine && <span className="ml-2 text-xs tracking-widest" style={{ color: PINK }}>YOURS</span>}</span>
                      <span className="block truncate font-display text-xs font-bold uppercase italic tracking-wide" style={{ color: PINK }}>{c.ultimate}</span>
                      <span className="block truncate text-sm text-white/55">{majorOf(c.id) || 'No major yet'}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

// One student's file, styled after the games' report cards: the wiki's facts, their major and my notes on them.
// Ale is mine, so her portrait and facts are mine to fill in.
function StudentFile({ c, own, portrait, majorOf, links, onOpen, onChange, onClose }) {
  const [draft, setDraft] = useState({ major: majorOf(c.id), about: own.about ?? '', facts: own.facts ?? {} })
  const [saved, setSaved] = useState(true)
  const [card, setCard] = useState({ facts: null, error: '' })
  const [problem, setProblem] = useState('')
  useEffect(() => {
    if (!c.wiki) return
    let live = true
    loadReportCard(c.wiki).then((facts) => { if (live) setCard({ facts, error: '' }) }, (e) => { if (live) setCard({ facts: null, error: e.message }) })
    return () => { live = false }
  }, [c.wiki])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const set = (patch) => { setDraft((d) => ({ ...d, ...patch })); setSaved(false) }
  async function keep() {
    await onChange({ major: draft.major === c.major ? undefined : draft.major, about: draft.about, ...(c.mine ? { facts: draft.facts } : {}) })
    setSaved(true)
  }
  async function takePortrait(file) {
    if (!file) return
    setProblem('')
    try { await onChange({ portrait: await shrinkPicture(file, { limit: 150000, sides: [320, 256, 192] }) }) }
    catch (e) { setProblem(e.message || 'That file isn\'t a picture this browser can read.') }
  }
  const mine = links.filter((l) => l.a === c.id || l.b === c.id)
  const field = 'mt-1 block w-full border border-white/15 bg-black/50 px-3 py-1.5 text-base text-white focus:border-[#ff2e88] focus:outline-none'
  const year = yearOf(c.year)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${c.name}'s student file`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <article className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border-2 border-white/80 bg-[#0b0508]">
        <div className="flex items-center justify-between px-4 py-2" style={{ background: PINK }}>
          <p className="font-display text-xs font-black uppercase italic tracking-[0.35em] text-black">Student file · Hope's Peak University</p>
          <button type="button" onClick={onClose} className="text-2xl font-bold leading-none text-black/70 hover:text-black" aria-label="Close">×</button>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[11rem_1fr]">
          <div>
            <Face src={portrait(c.id)} name={c.name} className="h-44 w-44" />
            {c.mine && (
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <label className="cursor-pointer border border-[#ff2e88]/60 px-2 py-1 font-display uppercase tracking-wide text-[#ff9cc8] hover:bg-[#ff2e88]/10">
                  {own.portrait ? 'Change portrait' : 'Add a portrait'}
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => takePortrait(e.target.files[0])} />
                </label>
                {own.portrait && <button type="button" onClick={() => onChange({ portrait: '' })} className="text-white/50 hover:text-white">Remove</button>}
              </div>
            )}
            {problem && <p className="mt-1 text-sm text-red-300">{problem}</p>}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-3xl font-black uppercase italic leading-none text-white">{c.name}</h3>
            <p className="mt-2 inline-block -skew-x-12 bg-white px-2 py-0.5 font-display text-sm font-bold uppercase tracking-wider text-black">{c.ultimate}</p>
            <p className="mt-2 font-display text-xs uppercase tracking-[0.3em] text-white/55">{year?.one} · {year?.from}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-base">
              {FACTS.map(([k, label]) => {
                const value = c.mine ? draft.facts[k] ?? '' : card.facts?.[k]
                if (!c.mine && !value) return null
                return (
                  <div key={k} className="contents">
                    <dt className="font-display text-xs uppercase leading-7 tracking-widest" style={{ color: PINK }}>{label}</dt>
                    <dd className="text-white/85">
                      {c.mine
                        ? <input value={value} onChange={(e) => set({ facts: { ...draft.facts, [k]: e.target.value } })} maxLength={120} aria-label={label}
                          className="w-full border-b border-white/15 bg-transparent py-0.5 text-white focus:border-[#ff2e88] focus:outline-none" />
                        : value}
                    </dd>
                  </div>
                )
              })}
            </dl>
            {!c.mine && !card.facts && !card.error && <p className="mt-2 text-sm italic text-white/45">Reading the report card from the wiki…</p>}
            {card.error && <p className="mt-2 text-sm text-red-300">{card.error}</p>}
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-4">
          <label className="block font-display text-xs uppercase tracking-widest text-white/60">Major
            <input value={draft.major} onChange={(e) => set({ major: e.target.value })} maxLength={120} className={field} />
          </label>
          {mine.length > 0 && (
            <div className="mt-4">
              <p className="font-display text-xs uppercase tracking-widest text-white/60">Bonds</p>
              <ul className="mt-1 space-y-1">
                {mine.map((l) => {
                  const k = BOND_KINDS[l.kind] ?? BOND_KINDS.friends
                  const other = l.a === c.id ? l.b : l.a
                  const dir = k.oneWay ? (l.a === c.id ? 'has a crush on' : 'is the crush of') : null
                  return (
                    <li key={l.id} className="text-base text-white/85">
                      <span style={{ color: k.color }}>{k.mark} {dir ?? k.label}</span>{' '}
                      <button type="button" onClick={() => onOpen(other)} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{BY_ID[other]?.name ?? other}</button>
                      {l.note && <span className="text-white/50">: {l.note}</span>}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <label className="mt-4 block font-display text-xs uppercase tracking-widest text-white/60">In your story
            <textarea value={draft.about} onChange={(e) => set({ about: e.target.value })} maxLength={4000} rows={5}
              placeholder="Who they are in your telling: what they want, who they're tangled up with, where they're headed…" className={`${field} resize-y`} />
          </label>
          <div className="mt-3 flex items-center gap-3">
            <button type="button" onClick={keep} disabled={saved}
              className="-skew-x-12 px-5 py-1.5 font-display text-sm font-black uppercase tracking-widest text-black disabled:opacity-40" style={{ background: PINK }}>
              <span className="inline-block skew-x-12">{saved ? 'Saved' : 'Save'}</span>
            </button>
            {c.wiki && <a href={wikiUrl(c.wiki)} target="_blank" rel="noreferrer" className="ml-auto font-display text-xs uppercase tracking-wide text-white/55 underline hover:text-white">On the Danganronpa Wiki ↗</a>}
          </div>
        </div>
      </article>
    </div>
  )
}

// The web of bonds: everyone with at least one, Ale in the middle, a line for each bond in its own color (two
// people can share several, so they bow apart), and the list beneath to make, change and let go of them
function BondWeb({ portrait, onOpen, links, setLinks }) {
  const W = 760
  const H = 560
  const ids = [...new Set(links.flatMap((l) => [l.a, l.b]))].filter((id) => BY_ID[id])
  const centre = ids.includes('ale') ? 'ale' : null
  const ring = ids.filter((id) => id !== centre)
  const R = Math.min(230, 120 + ring.length * 12)
  const at = Object.fromEntries(ring.map((id, i) => {
    const t = (i / ring.length) * Math.PI * 2 - Math.PI / 2
    return [id, { x: W / 2 + R * Math.cos(t), y: H / 2 + R * Math.sin(t) }]
  }))
  if (centre) at[centre] = { x: W / 2, y: H / 2 }
  if (!centre && ring.length === 1) at[ring[0]] = { x: W / 2, y: H / 2 }

  // Bonds between the same two people, numbered so each bows out its own way
  const between = {}
  const curves = links.filter((l) => at[l.a] && at[l.b]).map((l) => {
    const key = [l.a, l.b].sort().join('+')
    between[key] = (between[key] ?? 0) + 1
    return { l, key, n: between[key] - 1 }
  })
  const path = ({ l, key, n }) => {
    const total = between[key]
    const [p, q] = [at[l.a], at[l.b]]
    const [mx, my] = [(p.x + q.x) / 2, (p.y + q.y) / 2]
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1
    // The bow is measured from the pair in a fixed order, so it doesn't flip with who's "a"
    const flip = l.a < l.b ? 1 : -1
    const bow = (n - (total - 1) / 2) * 34 * flip
    const [nx, ny] = [-(q.y - p.y) / len, (q.x - p.x) / len]
    return `M${p.x} ${p.y} Q${mx + nx * bow} ${my + ny * bow} ${q.x} ${q.y}`
  }

  const [draft, setDraft] = useState({ a: 'ale', b: '', kind: 'friends', note: '' })
  const add = () => {
    if (!draft.a || !draft.b || draft.a === draft.b) return
    setLinks([...links, { id: `b-${crypto.randomUUID().slice(0, 8)}`, ...draft, note: draft.note.trim() }])
    setDraft((d) => ({ ...d, b: '', note: '' }))
  }
  const edit = (id, patch) => setLinks(links.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const letGo = (l) => { if (window.confirm(`Let go of this bond between ${BY_ID[l.a]?.name} and ${BY_ID[l.b]?.name}?`)) setLinks(links.filter((x) => x.id !== l.id)) }

  const select = 'border border-white/20 bg-black/60 px-2 py-1.5 text-base text-white focus:border-[#ff2e88] focus:outline-none'
  const options = (not) => YEARS.map((y) => (
    <optgroup key={y.id} label={y.label}>
      {CAST.filter((c) => c.year === y.id && c.id !== not).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </optgroup>
  ))

  return (
    <section className="mt-6">
      <p className="max-w-2xl text-lg italic text-white/70">Who's tangled up with whom. A bond can be anything, and two people can have more than one: best friends and history, rivals and something else.</p>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
        {Object.entries(BOND_KINDS).map(([k, b]) => (
          <span key={k} className="font-display text-xs uppercase tracking-wide" style={{ color: b.color }} title={b.hint}>{b.mark} {b.label}</span>
        ))}
      </div>

      {ids.length > 0 ? (
        <figure className="mt-4 border border-white/10 bg-black/50">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="The web of bonds">
            <defs>
              {Object.entries(BOND_KINDS).filter(([, b]) => b.oneWay).map(([k, b]) => (
                <marker key={k} id={`hp-arrow-${k}`} viewBox="0 0 10 10" refX="26" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 Z" fill={b.color} />
                </marker>
              ))}
            </defs>
            {curves.map((c) => {
              const b = BOND_KINDS[c.l.kind] ?? BOND_KINDS.friends
              return (
                <path key={c.l.id} d={path(c)} fill="none" stroke={b.color} strokeWidth="3" strokeOpacity="0.85"
                  strokeDasharray={c.l.kind === 'history' ? '7 6' : undefined} markerEnd={b.oneWay ? `url(#hp-arrow-${c.l.kind})` : undefined}>
                  <title>{`${BY_ID[c.l.a]?.name} ${b.oneWay ? '→' : '&'} ${BY_ID[c.l.b]?.name}: ${b.label}${c.l.note ? `. ${c.l.note}` : ''}`}</title>
                </path>
              )
            })}
            {ids.map((id) => <WebNode key={id} id={id} {...at[id]} big={id === centre} src={portrait(id)} onOpen={onOpen} />)}
          </svg>
        </figure>
      ) : <p className="mt-6 text-lg italic text-white/55">No bonds yet. Make the first one below.</p>}

      <div className="mt-6 border-l-4 bg-black/55 p-4" style={{ borderColor: PINK }}>
        <p className="font-display text-sm font-black uppercase italic tracking-widest text-white">+ Make a bond</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select value={draft.a} onChange={(e) => setDraft({ ...draft, a: e.target.value })} className={select} aria-label="One">{options(draft.b)}</select>
          <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })} className={select} aria-label="Kind of bond">
            {Object.entries(BOND_KINDS).map(([k, b]) => <option key={k} value={k}>{b.mark} {b.label}</option>)}
          </select>
          <select value={draft.b} onChange={(e) => setDraft({ ...draft, b: e.target.value })} className={select} aria-label="And">
            <option value="">Choose…</option>{options(draft.a)}
          </select>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <input value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} maxLength={300} placeholder="A note (optional): how it started, where it's going…"
            onKeyDown={(e) => { if (e.key === 'Enter') add() }} className={`${select} min-w-0 flex-1`} aria-label="Note" />
          <button type="button" onClick={add} disabled={!draft.a || !draft.b}
            className="-skew-x-12 px-4 py-1.5 font-display text-sm font-black uppercase tracking-widest text-black disabled:opacity-40" style={{ background: PINK }}>
            <span className="inline-block skew-x-12">Bond them</span>
          </button>
        </div>
      </div>

      {links.length > 0 && (
        <ul className="mt-4 space-y-2">
          {links.map((l) => {
            const b = BOND_KINDS[l.kind] ?? BOND_KINDS.friends
            return (
              <li key={l.id} className="flex flex-wrap items-center gap-2 border-l-4 bg-black/40 px-3 py-2" style={{ borderColor: b.color }}>
                <button type="button" onClick={() => onOpen(l.a)} className="font-display font-bold text-white hover:underline">{BY_ID[l.a]?.name ?? l.a}</button>
                <select value={l.kind} onChange={(e) => edit(l.id, { kind: e.target.value })} className="border border-white/15 bg-black/60 px-1 py-0.5 text-sm" style={{ color: b.color }} aria-label="Kind of bond">
                  {Object.entries(BOND_KINDS).map(([k, x]) => <option key={k} value={k}>{x.mark} {x.label}</option>)}
                </select>
                <button type="button" onClick={() => onOpen(l.b)} className="font-display font-bold text-white hover:underline">{BY_ID[l.b]?.name ?? l.b}</button>
                <NoteField value={l.note} onSave={(note) => edit(l.id, { note })} />
                <button type="button" onClick={() => letGo(l)} className="text-lg leading-none text-white/40 hover:text-red-300" aria-label="Let go of this bond">×</button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// A bond's note, saved when I leave the field (not on every key, since the whole web saves at once)
function NoteField({ value, onSave }) {
  const [v, setV] = useState(value ?? '')
  return (
    <input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v.trim() !== (value ?? '') && onSave(v.trim())} maxLength={300}
      placeholder="Add a note…" aria-label="Note" className="min-w-0 flex-1 basis-48 border-b border-white/10 bg-transparent px-1 py-0.5 text-sm text-white/70 focus:border-[#ff2e88] focus:outline-none" />
  )
}

function WebNode({ id, x, y, big, src, onOpen }) {
  const r = big ? 38 : 28
  const [broken, setBroken] = useState(false)
  const c = BY_ID[id]
  return (
    <g role="button" tabIndex={0} className="cursor-pointer" onClick={() => onOpen(id)} aria-label={c.name}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(id) } }}>
      <circle cx={x} cy={y} r={r + 3} fill="#0b0508" stroke={big ? PINK : '#ffffff'} strokeWidth={big ? 4 : 2} />
      {src && !broken ? (
        // An HTML picture inside the drawing, so it can be fetched with no referrer: the wiki answers other sites with a placeholder
        <foreignObject x={x - r} y={y - r} width={r * 2} height={r * 2}>
          <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)}
            style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
        </foreignObject>
      ) : <text x={x} y={y + 6} textAnchor="middle" fontSize={big ? 20 : 16} fontWeight="800" fill="#ff9cc8">{initials(c.name)}</text>}
      <text x={x} y={y + r + 20} textAnchor="middle" fontSize={big ? 17 : 14} fontWeight="700" fill="#fff" stroke="#0b0508" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">{c.name.split(' ')[0]}</text>
    </g>
  )
}
