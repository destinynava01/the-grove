import { useEffect, useMemo, useState } from 'react'
import { PORTRAIT_CHOICE, castWith, portraitUrl, wikiUrl } from './awakening'
import { PLANNED, dayOfYear, forGender, keyOf, loadEntry, profileOf, withOrdinal } from './rosterData'
import { aboutCharacter } from './storyGuide'

// The army's roster, as the game keeps one: everyone's portrait, class and birthday, and a page for each with what the
// game says and what my story says of them. Children of my own have pages too. What I change is kept with the bonds.

const readVariants = () => { try { return JSON.parse(localStorage.getItem('grove-portrait-variants') || '{}') } catch { return {} } }
const initials = (name) => name.replace(/[^A-Za-z ]/g, '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
const FILTERS = [['all', 'Everyone'], ['first', 'The Shepherds'], ['future', 'From the future'], ['mine', 'Your own']]
const SORTS = [['joined', 'As they join'], ['name', 'Name'], ['birthday', 'Birthday'], ['class', 'Class']]

export function Roster({ bonds, chapters, avatar }) {
  const { tracker, pairs } = bonds
  const cast = useMemo(() => castWith(tracker.originals), [tracker.originals])
  const byId = useMemo(() => Object.fromEntries(cast.map((c) => [c.id, c])), [cast])
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('joined')
  const [chosen, setChosen] = useState(null)
  const [variants] = useState(readVariants)

  const name = (id) => (id === 'robin' ? avatar : byId[id]?.name ?? id)
  const partner = (id) => pairs.find((p) => p.includes(id))?.find((x) => x !== id) ?? null
  const profile = (c) => profileOf(c, tracker)
  const portrait = (c) => {
    if (c.original) return c.portrait || null
    if (!PORTRAIT_CHOICE.includes(c.id)) return portraitUrl(c.id)
    const v = c.id === 'robin' && variants.robin === undefined ? 'ale' : variants[c.id]
    return v ? portraitUrl(c.id, v) : null
  }

  const order = new Map(cast.map((c, i) => [c.id, i]))
  const shown = cast
    .filter((c) => filter === 'all' || (filter === 'mine' ? c.original : filter === 'first' ? c.gen === 1 : c.gen === 2 && !c.original))
    .sort((a, b) => (sort === 'name' ? name(a.id).localeCompare(name(b.id))
      : sort === 'birthday' ? dayOfYear(profile(a).birthday) - dayOfYear(profile(b).birthday)
        : sort === 'class' ? profile(a).cls.localeCompare(profile(b).cls) || order.get(a.id) - order.get(b.id)
          : order.get(a.id) - order.get(b.id)))

  // My planned children who haven't been made yet (on the Bonds page or here), made all at once
  const missing = PLANNED.filter(([n]) => !(tracker.originals ?? []).some((o) => keyOf(o.name) === keyOf(n)))
  const list = (names) => (names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
  async function addPlanned() {
    const made = missing.map(([n, parent]) => ({ id: `oc-${crypto.randomUUID().slice(0, 8)}`, name: n, parent, portrait: '' }))
    await bonds.setTracker({ ...tracker, originals: [...(tracker.originals ?? []), ...made] })
  }

  async function change(id, patch) {
    await bonds.setTracker({ ...tracker, roster: { ...tracker.roster, [id]: { ...tracker.roster[id], ...patch } } })
  }

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} aria-pressed={filter === k}
            className={`rounded-full px-3 py-1 font-display text-xs tracking-wide ${filter === k ? 'bg-sky-200/20 text-white' : 'text-lichen/60 hover:text-lichen'}`}>{label}</button>
        ))}
        <label className="ml-auto flex items-center gap-2 font-display text-xs tracking-wide text-lichen/60">Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-sm text-lichen">
            {SORTS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
      </div>
      {bonds.error && <p className="mt-3 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{bonds.error}</p>}
      {missing.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-ember/30 bg-ember/5 px-4 py-3">
          <p className="text-base text-lichen/80">{list(missing.map(([n]) => n))} {missing.length === 1 ? "isn't" : "aren't"} in the army yet.</p>
          <button type="button" onClick={addPlanned} className="rounded-full bg-ember/90 px-4 py-1.5 font-display text-sm font-bold tracking-wide text-[#1a1404] hover:bg-ember">
            Bring {missing.length === 1 ? 'them' : 'them all'} in
          </button>
        </div>
      )}
      {filter === 'mine' && !shown.length && (
        <p className="mt-6 text-lg italic text-lichen/55">No children of your own yet. Add them on the Bonds page ("+ A child of your own") and they'll join the roster.</p>
      )}

      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((c) => {
          const p = profile(c)
          return (
            <li key={c.id}>
              <button type="button" onClick={() => setChosen(c.id)}
                className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-2 text-left transition hover:border-sky-200/40 hover:bg-sky-200/5">
                <Face src={portrait(c)} name={name(c.id)} size="h-12 w-12" />
                <span className="min-w-0">
                  <span className="block truncate font-display text-sm font-bold text-white">{name(c.id)}</span>
                  <span className="block truncate text-sm text-lichen/70">{p.cls || '—'}</span>
                  <span className="block truncate text-xs text-lichen/45">{p.birthday || 'No birthday yet'}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {chosen && byId[chosen] && (
        <Page key={chosen} c={byId[chosen]} female={chosen === 'robin' ? variants.robin !== 'm' : chosen === 'morgan' && variants.morgan ? variants.morgan === 'f' : null} profile={profile(byId[chosen])} portrait={portrait(byId[chosen])} name={name} partner={partner}
          kids={cast.filter((k) => k.parent === chosen || (k.parent && partner(k.parent) === chosen))}
          met={chapters.find((ch) => ch.id === tracker.met?.[chosen])} onPick={setChosen} onChange={(patch) => change(chosen, patch)} onClose={() => setChosen(null)} />
      )}
    </section>
  )
}

function Face({ src, name, size }) {
  const [broken, setBroken] = useState(false)
  return src && !broken
    ? <img src={src} alt="" onError={() => setBroken(true)} className={`${size} shrink-0 rounded-lg bg-black/30 object-cover object-top`} />
    : <span aria-hidden="true" className={`${size} flex shrink-0 items-center justify-center rounded-lg bg-sky-200/10 font-display text-sm text-sky-100/70`}>{initials(name)}</span>
}

// A character's page: who they are in the game, who they are to the others in my story, and my own notes on them
function Page({ c, female, profile, portrait, name, partner, kids, met, onPick, onChange, onClose }) {
  const [draft, setDraft] = useState(profile)
  const [saved, setSaved] = useState(true)
  const set = (k, v) => { setDraft((d) => ({ ...d, [k]: v })); setSaved(false) }
  const field = 'mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-base text-lichen focus:border-sky-200/50 focus:outline-none'
  const love = partner(c.id)
  const parents = c.parent ? [c.parent, partner(c.parent)].filter(Boolean) : []
  const link = (id) => <button key={id} type="button" onClick={() => onPick(id)} className="underline decoration-dotted hover:text-white">{name(id)}</button>
  const join = (ids) => ids.flatMap((id, i) => (i ? [', ', link(id)] : [link(id)]))
  // The roster description: mine if I've written one (or my child's), else the game's from the wiki
  const [game, setGame] = useState(null)
  useEffect(() => {
    if (profile.blurb !== null || c.original) return
    let live = true
    loadEntry(c.id).then((b) => { if (live) setGame(b && forGender(b, female)) })
    return () => { live = false }
  }, [c.id, c.original, female, profile.blurb])
  const blurb = draft.blurb ?? game ?? ''
  async function keep() {
    await onChange({ cls: draft.cls, birthday: draft.birthday, about: draft.about, blurb: draft.blurb === game ? null : draft.blurb })
    setSaved(true)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <article className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-sky-200/20 bg-night p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-4">
          <Face src={portrait} name={name(c.id)} size="h-28 w-28" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-2xl font-bold text-white">{name(c.id)}</h3>
              <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close">×</button>
            </div>
            {c.id === 'robin' && name('robin') !== 'Robin' && <p className="text-sm text-lichen/50">Robin, in the game</p>}
            <p className="mt-1 font-display text-sm tracking-wide text-sky-100/70">
              {draft.cls || '—'}{draft.birthday && <> · Birthday: {draft.birthday}</>}
            </p>
            <div className="mt-2 space-y-0.5 text-base text-lichen/80">
              {love && <p>♥ {link(love)}</p>}
              {parents.length > 0 && <p>Child of {join(parents)}</p>}
              {kids.length > 0 && <p>Parent of {join(kids.map((k) => k.id))}</p>}
              {met && <p className="text-lichen/60">Introduced in "{met.title || 'Untitled'}"</p>}
            </div>
          </div>
        </div>

        {(blurb || draft.birthday) && (
          <p className="mt-4 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-lg leading-relaxed text-white/90">
            {blurb}{draft.birthday && `${blurb ? ' ' : ''}Born on ${withOrdinal(draft.birthday)}.`}
          </p>
        )}

        {!c.original && aboutCharacter(c.id, name) && <p className="mt-4 text-sm italic text-lichen/60">{aboutCharacter(c.id, name)}</p>}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="font-display text-xs tracking-wide text-lichen/60">Class
            <input value={draft.cls} onChange={(e) => set('cls', e.target.value)} maxLength={60} className={field} />
          </label>
          <label className="font-display text-xs tracking-wide text-lichen/60">Birthday
            <input value={draft.birthday} onChange={(e) => set('birthday', e.target.value)} maxLength={40}
              placeholder={c.id === 'robin' ? 'Yours to choose' : 'Month day'} className={field} />
          </label>
        </div>

        <label className="mt-3 block font-display text-xs tracking-wide text-lichen/60">Barracks roster entry
          <textarea value={blurb} onChange={(e) => set('blurb', e.target.value)} maxLength={600} rows={4}
            placeholder={'Who they are, then a "The most…" (the birthday is added after it)'} className={`${field} resize-y`} />
        </label>
        <label className="mt-3 block font-display text-xs tracking-wide text-lichen/60">In your story
          <textarea value={draft.about} onChange={(e) => set('about', e.target.value)} maxLength={4000} rows={6}
            placeholder="Who they are in your telling: things to remember, where they're headed…"
            className={`${field} resize-y`} />
        </label>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={keep} disabled={saved}
            className="rounded-full bg-sky-200/80 px-4 py-1.5 font-display text-sm font-bold tracking-wide text-[#0b1020] hover:bg-sky-100 disabled:opacity-40">{saved ? 'Saved' : 'Save'}</button>
          {c.wiki && <a href={wikiUrl(c.wiki)} target="_blank" rel="noreferrer" className="ml-auto font-display text-xs tracking-wide text-lichen/55 underline hover:text-lichen">On the wiki ↗</a>}
        </div>
      </article>
    </div>
  )
}
