import { createContext, useContext, useMemo, useState } from 'react'
import { PORTRAIT_CHOICE, castWith, portraitUrl, wikiUrl } from './awakening'
import { CHILD_HAIR, HAIR, tintTables } from './hair'
import { shrinkPicture } from './storyStore'

// Robin's and Morgan's portraits are a choice (male or female); nothing is shown for them until it's made
const VARIANTS = 'grove-portrait-variants'
const readVariants = () => { try { return JSON.parse(localStorage.getItem(VARIANTS) || '{}') } catch { return {} } }

// Bonds and families: who is paired with whom in my telling, and so who each child from the future belongs to.
// Every child has one parent the game fixes (Lucina is always Chrom's); the other is whoever that parent marries.
// Each family is drawn as its two parents joined by a heart, with their children beneath.

// The cast: the game's, plus any children of my own (kept with the bonds), shared with everything drawn below
const castTools = (originals) => {
  const cast = castWith(originals)
  return { cast, byId: Object.fromEntries(cast.map((c) => [c.id, c])), kidsOf: (id) => cast.filter((c) => c.parent === id) }
}
const CastContext = createContext(castTools([]))
const useCast = () => useContext(CastContext)
const hue = (id) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360; return h }
const initials = (name) => name.replace(/[^A-Za-z ]/g, '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

// bonds: the story's pairings (useBonds), shared with the script panel so it knows which versions are mine
export function Bonds({ bonds, avatar }) {
  const [chosen, setChosen] = useState(null)
  const [pairing, setPairing] = useState(false)
  const [newChild, setNewChild] = useState(false)
  const originals = bonds.tracker?.originals
  const tools = useMemo(() => castTools(originals ?? []), [originals])
  const { cast: CAST, byId: BY_ID, kidsOf } = tools
  const [variants, setVariants] = useState(readVariants)
  const setVariant = (id, v) => setVariants((prev) => {
    const next = { ...prev, [id]: v }
    try { localStorage.setItem(VARIANTS, JSON.stringify(next)) } catch { /* storage blocked */ }
    return next
  })
  // Ale's own portrait is Robin's unless another is picked ('None' is an explicit null)
  const variantOf = (id) => (id === 'robin' && variants.robin === undefined ? 'ale' : variants[id])
  const basePortrait = (id) => (BY_ID[id]?.original ? BY_ID[id].portrait || null
    : PORTRAIT_CHOICE.includes(id) ? (variantOf(id) ? portraitUrl(id, variantOf(id)) : null) : portraitUrl(id))
  // A child's hair takes the color of their chosen parent (the one the game doesn't fix)
  const hairOf = (id) => {
    const child = CHILD_HAIR[PORTRAIT_CHOICE.includes(id) ? `${id}:${variants[id]}` : id]
    const other = child && partner(BY_ID[id].parent)
    const own = other === 'robin' ? (variantOf('robin') ? HAIR[`robin:${variantOf('robin')}`] : null) : HAIR[other]
    const hex = other && (child.colors?.[other] ?? own)
    return hex ? { mask: child.mask, tables: tintTables(hex, child.mid), key: `${id}-${other}` } : null
  }
  const portrait = Object.assign((id) => basePortrait(id), { hair: hairOf })
  const name = (id) => (id === 'robin' ? avatar : BY_ID[id]?.name ?? id)
  const partner = (id) => bonds.pairs.find((p) => p.includes(id))?.find((x) => x !== id) ?? null
  // Two children from the future paired with each other get a card of their own
  const futureCouples = bonds.pairs.filter(([a, b]) => BY_ID[a]?.gen === 2 && BY_ID[b]?.gen === 2)

  // Families: a Shepherd with their partner and any children either of them is fixed as a parent of
  const families = []
  const placed = new Set()
  for (const c of CAST.filter((x) => x.gen === 1)) {
    if (placed.has(c.id)) continue
    const p = partner(c.id)
    const both = p && BY_ID[p]?.gen === 1
    const kids = [...kidsOf(c.id), ...(both ? kidsOf(p) : [])]
    if (!both && !kids.length) continue
    families.push({ parents: [c.id, p], kids })
    placed.add(c.id)
    if (both) placed.add(p)
  }
  families.sort((a, b) => Number(b.parents.includes('robin')) - Number(a.parents.includes('robin')))
  const others = CAST.filter((c) => c.gen === 1 && !placed.has(c.id))

  // Children of my own: made, changed and let go here (they're kept in the bonds' tracker)
  const children = {
    add: async ({ name: n, parent }) => {
      const id = `oc-${crypto.randomUUID().slice(0, 8)}`
      await bonds.setTracker({ ...bonds.tracker, originals: [...(originals ?? []), { id, name: n.trim(), parent, portrait: '' }] })
      return id
    },
    change: (id, fields) => bonds.setTracker({ ...bonds.tracker, originals: originals.map((o) => (o.id === id ? { ...o, ...fields } : o)) }),
    remove: async (id) => {
      const t = bonds.tracker
      const { [id]: _met, ...met } = t.met
      const ranks = Object.fromEntries(Object.entries(t.ranks).filter(([k]) => !k.split('+').includes(id)))
      await bonds.setTracker({ ...t, met, ranks, custom: t.custom.filter((c) => c.a !== id && c.b !== id), originals: originals.filter((o) => o.id !== id) })
      if (partner(id)) await bonds.pair(id, null)
    },
  }

  return (
    <CastContext.Provider value={tools}>
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-2xl text-lg italic text-lichen/75">Who {avatar} and the Shepherds end up with, and so whose children come back from the future. Tap anyone to pair them, or pair any two people, children from the future too.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setNewChild(true)} className="rounded-full border border-sky-200/40 bg-sky-200/10 px-4 py-2 font-display text-sm tracking-wide text-sky-100 transition hover:bg-sky-200/20">+ A child of your own</button>
          <button type="button" onClick={() => setPairing(true)} className="rounded-full border border-[#f9a8d4]/50 bg-[#f9a8d4]/10 px-4 py-2 font-display text-sm tracking-wide text-[#f9a8d4] transition hover:bg-[#f9a8d4]/20">♥ Pair two people</button>
        </div>
      </div>
      {bonds.error && <p className="mt-4 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{bonds.error}</p>}

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {families.map((f) => <Family key={f.parents.join('+')} family={f} name={name} partner={partner} onPick={setChosen} avatar={avatar} portrait={portrait} />)}
      </div>

      {futureCouples.length > 0 && (
        <>
          <h3 className="mt-10 font-display text-lg font-bold tracking-wide text-white">Couples from the future</h3>
          <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {futureCouples.map(([a, b]) => <FutureCouple key={`${a}+${b}`} a={a} b={b} name={name} partner={partner} onPick={setChosen} portrait={portrait} />)}
          </div>
        </>
      )}

      <h3 className="mt-10 font-display text-lg font-bold tracking-wide text-white">Everyone else</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {others.map((c) => {
          const p = partner(c.id)
          return (
            <button key={c.id} type="button" onClick={() => setChosen(c.id)}
              className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-lg text-lichen/80 transition hover:border-white/40 hover:text-white">
              {name(c.id)}{p && <span className="text-[#f9a8d4]"> ♥ {name(p)}</span>}
            </button>
          )
        })}
      </div>

      {chosen && BY_ID[chosen] && <Person id={chosen} name={name} partner={partner} bonds={bonds} onPick={setChosen} onClose={() => setChosen(null)} portrait={portrait} variant={variantOf(chosen) ?? null} setVariant={setVariant} avatar={avatar} own={children} />}
      {pairing && <PairTwo name={name} partner={partner} bonds={bonds} onClose={() => setPairing(false)} />}
      {newChild && <NewChild name={name} onClose={() => setNewChild(false)} onMake={async (fields) => { const id = await children.add(fields); setNewChild(false); setChosen(id) }} />}
    </section>
    </CastContext.Provider>
  )
}

// One family, drawn: parents joined across the top, a line down to their children
function Family({ family, name, partner, onPick, avatar, portrait }) {
  const { byId: BY_ID } = useCast()
  const [a, b] = family.parents
  const kids = family.kids
  const W = 260
  const kidX = kids.map((_, i) => (W / (kids.length + 1)) * (i + 1))
  const H = kids.length ? 214 : 104
  const ours = a === 'robin' || b === 'robin'
  return (
    <figure className="rounded-2xl border bg-night/60 p-3 backdrop-blur-sm" style={{ borderColor: ours ? '#fde68a55' : 'rgba(255,255,255,0.1)' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="group" aria-label={`${name(a)}${b ? ` and ${name(b)}` : ''}${kids.length ? `, with ${kids.map((k) => name(k.id)).join(' and ')}` : ''}`}>
        <line x1="70" y1="38" x2="190" y2="38" stroke={b ? '#f9a8d4' : '#ffffff'} strokeOpacity={b ? 0.6 : 0.2} strokeWidth="2" strokeDasharray={b ? '0' : '4 5'} />
        <text x="130" y="44" textAnchor="middle" fontSize="16" fill={b ? '#f9a8d4' : '#ffffff55'}>{b ? '♥' : '?'}</text>
        {kids.length > 0 && (
          <g stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1.5" fill="none">
            <path d={`M130 50 V110`} />
            <path d={`M${Math.min(...kidX)} 110 H${Math.max(...kidX)}`} />
            {kidX.map((x) => <path key={x} d={`M${x} 110 V126`} />)}
          </g>
        )}
        <Node id={a} x={70} y={38} name={name} onPick={onPick} star={a === 'robin'} portrait={portrait} />
        {b ? <Node id={b} x={190} y={38} name={name} onPick={onPick} star={b === 'robin'} portrait={portrait} note={BY_ID[b]?.gen === 2 ? 'from the future' : null} />
          : <Empty x={190} y={38} onPick={() => onPick(a)} />}
        {kids.map((k, i) => {
          const p = partner(k.id)
          return <Node key={k.id} id={k.id} x={kidX[i]} y={148} name={name} onPick={onPick} small portrait={portrait} note={p ? `♥ ${name(p)}` : null} />
        })}
      </svg>
      {ours && <figcaption className="text-center font-display text-[0.65rem] tracking-[0.3em] text-ember/70">{avatar.toUpperCase()}'S FAMILY</figcaption>}
    </figure>
  )
}

// Two children from the future paired with each other: a heart between them, and whose children they are beneath
function FutureCouple({ a, b, name, partner, onPick, portrait }) {
  const { byId: BY_ID } = useCast()
  const parentsOf = (id) => {
    const fixed = BY_ID[id].parent
    const other = partner(fixed)
    return other ? `${name(fixed)} & ${name(other)}'s` : `${name(fixed)}'s`
  }
  return (
    <figure className="rounded-2xl border border-white/10 bg-night/60 p-3 backdrop-blur-sm">
      <svg viewBox="0 0 260 104" className="w-full" role="group" aria-label={`${name(a)} and ${name(b)}`}>
        <line x1="70" y1="38" x2="190" y2="38" stroke="#f9a8d4" strokeOpacity="0.6" strokeWidth="2" />
        <text x="130" y="44" textAnchor="middle" fontSize="16" fill="#f9a8d4">♥</text>
        <Node id={a} x={70} y={38} name={name} onPick={onPick} portrait={portrait} note={`${parentsOf(a)} child`} />
        <Node id={b} x={190} y={38} name={name} onPick={onPick} portrait={portrait} note={`${parentsOf(b)} child`} />
      </svg>
    </figure>
  )
}

function Node({ id, x, y, name, onPick, small, star, note, portrait }) {
  const r = small ? 19 : 22
  const h = hue(id)
  const label = name(id)
  const src = portrait?.(id)
  const [broken, setBroken] = useState(false)
  const clip = `clip-${id}-${x}-${y}`
  return (
    <g role="button" tabIndex={0} className="bond-node cursor-pointer" onClick={() => onPick(id)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id) } }} aria-label={label}>
      {star && <circle cx={x} cy={y} r={r + 6} fill="#fde68a" opacity="0.18" />}
      <circle cx={x} cy={y} r={r} fill={`hsl(${h} 45% 22%)`} />
      {src && !broken ? (
        <>
          <clipPath id={clip}><circle cx={x} cy={y} r={r - 1} /></clipPath>
          <g clipPath={`url(#${clip})`}>
            <PortraitLayers src={src} hair={portrait.hair?.(id)} x={x - r} y={y - r} size={r * 2} onError={() => setBroken(true)} />
          </g>
        </>
      ) : <text x={x} y={y + 5} textAnchor="middle" fontSize={small ? 13 : 15} fontWeight="700" fill="#fff" className="font-display">{initials(label)}</text>}
      <circle cx={x} cy={y} r={r} fill="none" stroke={star ? '#fde68a' : `hsl(${h} 70% 70%)`} strokeWidth="2" />
      <text x={x} y={y + r + 17} textAnchor="middle" fontSize="15" fill="#d8f3dc">{label}</text>
      {note && <text x={x} y={y + r + 33} textAnchor="middle" fontSize="12" fill="#f9a8d4" opacity="0.85">{note}</text>}
    </g>
  )
}

// A portrait, and when a child takes a parent's hair, a re-tinted copy laid over it, cut to the hair's silhouette
function PortraitLayers({ src, hair, x, y, size, onError }) {
  const tag = hair ? `${hair.key}-${Math.round(x)}-${Math.round(y)}-${size}` : ''
  return (
    <>
      <image href={src} x={x} y={y} width={size} height={size} preserveAspectRatio="xMidYMin slice" onError={onError} />
      {hair && (
        <>
          <mask id={`hm-${tag}`} maskUnits="userSpaceOnUse" x={x} y={y} width={size} height={size}>
            <image href={hair.mask} x={x} y={y} width={size} height={size} preserveAspectRatio="xMidYMin slice" />
          </mask>
          <filter id={`hf-${tag}`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0" />
            <feComponentTransfer>
              <feFuncR type="table" tableValues={hair.tables[0]} />
              <feFuncG type="table" tableValues={hair.tables[1]} />
              <feFuncB type="table" tableValues={hair.tables[2]} />
            </feComponentTransfer>
          </filter>
          <g mask={`url(#hm-${tag})`}>
            <image href={src} x={x} y={y} width={size} height={size} preserveAspectRatio="xMidYMin slice" filter={`url(#hf-${tag})`} />
          </g>
        </>
      )}
    </>
  )
}

function Empty({ x, y, onPick }) {
  return (
    <g role="button" tabIndex={0} className="cursor-pointer" onClick={onPick} onKeyDown={(e) => { if (e.key === 'Enter') onPick() }} aria-label="Choose a partner">
      <circle cx={x} cy={y} r="22" fill="none" stroke="#ffffff" strokeOpacity="0.3" strokeDasharray="4 4" strokeWidth="1.5" />
      <text x={x} y={y + 6} textAnchor="middle" fontSize="18" fill="#ffffff66">?</text>
      <text x={x} y={y + 39} textAnchor="middle" fontSize="14" fill="#d8f3dc88" fontStyle="italic">no one yet</text>
    </g>
  )
}

// Someone up close: who they're with, who their parents or children are, and a way to their wiki profile
function Person({ id, name, partner, bonds, onPick, onClose, portrait, variant, setVariant, avatar, own }) {
  const { cast: CAST, byId: BY_ID, kidsOf } = useCast()
  const c = BY_ID[id]
  const p = partner(id)
  const parents = c.parent ? [c.parent, partner(c.parent)] : null
  const kids = [...kidsOf(id), ...(p ? kidsOf(p) : [])]
  function choose(next) {
    const theirs = next && partner(next)
    if (theirs && theirs !== id && !window.confirm(`${name(next)} is with ${name(theirs)} right now. Pair ${name(next)} with ${name(id)} instead?`)) return
    bonds.pair(id, next || null)
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label={name(id)}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#070c1c] p-6">
        <div className="flex items-start justify-between gap-3">
          {portrait(id) && (
            <svg viewBox="0 0 128 128" className="h-20 w-20 shrink-0 rounded-xl border border-white/15 bg-black/30" aria-hidden="true">
              <PortraitLayers src={portrait(id)} hair={portrait.hair?.(id)} x={0} y={0} size={128} />
            </svg>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-2xl font-bold text-white">{name(id)}</h3>
            <p className="italic text-lichen/60">{c.original ? 'A child of your own, from the future' : c.gen === 2 ? 'A child from the future' : id === 'robin' ? 'The tactician (Robin, in the game)' : 'Of this time'}</p>
          </div>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close">×</button>
        </div>
        {c.original && <OwnChild child={c} name={name} own={own} onGone={onClose} />}
        {PORTRAIT_CHOICE.includes(id) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-lichen/75">
            <span className="font-display tracking-wide">Portrait</span>
            {[...(id === 'robin' ? [['ale', avatar]] : []), ['m', 'Male'], ['f', 'Female'], [null, 'None']].map(([v, label]) => (
              <button key={label} type="button" onClick={() => setVariant(id, v)}
                className={`rounded-full border px-3 py-1 ${variant === v ? 'border-[#f9a8d4]/60 bg-[#f9a8d4]/15 text-white' : 'border-white/15 hover:border-white/40'}`}>{label}</button>
            ))}
          </div>
        )}
        <label className="mt-5 block font-display text-sm tracking-wide text-lichen/75">
          Paired with
          <select value={p ?? ''} onChange={(e) => choose(e.target.value)} autoFocus
            className="mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-[#f9a8d4]/60 focus:outline-none">
            <option value="">No one</option>
            {['Of this time', 'From the future'].map((g, gi) => (
              <optgroup key={g} label={g}>
                {CAST.filter((o) => o.gen === gi + 1 && o.id !== id).map((o) => (
                  <option key={o.id} value={o.id}>{name(o.id)}{partner(o.id) && partner(o.id) !== id ? ` (with ${name(partner(o.id))})` : ''}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {parents && (
          <p className="mt-4 text-lg text-lichen/85">Parents: <Who id={parents[0]} name={name} onPick={onPick} /> and {parents[1] ? <Who id={parents[1]} name={name} onPick={onPick} /> : <span className="italic text-lichen/50">whoever {name(parents[0])} is paired with</span>}</p>
        )}
        {kids.length > 0 && <p className="mt-2 text-lg text-lichen/85">Children: {kids.map((k, i) => <span key={k.id}>{i ? ' and ' : ''}<Who id={k.id} name={name} onPick={onPick} /></span>)}</p>}
        {c.wiki && (
          <a href={wikiUrl(c.wiki)} target="_blank" rel="noreferrer" className="mt-5 inline-block font-display text-sm tracking-wide text-sky-200/80 underline hover:text-sky-100">
            {c.wiki === 'Robin' ? 'Robin' : c.name}'s profile on the Fire Emblem Wiki ↗
          </a>
        )}
      </div>
    </div>
  )
}

// Pair any two people at once (anyone, of this time or from the future)
function PairTwo({ name, partner, bonds, onClose }) {
  const { cast: CAST } = useCast()
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const options = (other) => ['Of this time', 'From the future'].map((g, gi) => (
    <optgroup key={g} label={g}>
      {CAST.filter((o) => o.gen === gi + 1 && o.id !== other).map((o) => (
        <option key={o.id} value={o.id}>{name(o.id)}{partner(o.id) ? ` (with ${name(partner(o.id))})` : ''}</option>
      ))}
    </optgroup>
  ))
  function pair() {
    const taken = [a, b].filter((x) => partner(x) && partner(x) !== (x === a ? b : a))
    if (taken.length && !window.confirm(`${taken.map((x) => `${name(x)} is with ${name(partner(x))}`).join(', and ')}. Pair ${name(a)} with ${name(b)} instead?`)) return
    bonds.pair(a, b)
    onClose()
  }
  const select = 'mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-[#f9a8d4]/60 focus:outline-none'
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label="Pair two people"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#070c1c] p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-2xl font-bold text-white">♥ Pair two people</h3>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close">×</button>
        </div>
        <p className="mt-1 italic text-lichen/60">Anyone with anyone: a couple with no children of their own, or two children from the future.</p>
        <label className="mt-4 block font-display text-sm tracking-wide text-lichen/75">One
          <select value={a} onChange={(e) => setA(e.target.value)} className={select} autoFocus><option value="">Choose…</option>{options(b)}</select>
        </label>
        <label className="mt-3 block font-display text-sm tracking-wide text-lichen/75">And
          <select value={b} onChange={(e) => setB(e.target.value)} className={select}><option value="">Choose…</option>{options(a)}</select>
        </label>
        <button type="button" disabled={!a || !b} onClick={pair}
          className="mt-5 w-full rounded-full border border-[#f9a8d4]/50 bg-[#f9a8d4]/15 px-4 py-2 font-display tracking-wide text-[#f9a8d4] transition hover:bg-[#f9a8d4]/25 disabled:opacity-40">Pair them</button>
      </div>
    </div>
  )
}

const Who = ({ id, name, onPick }) => <button type="button" onClick={() => onPick(id)} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{name(id)}</button>

// A child of my own, up close: their name, the parent they're fixed to (the other is whoever that parent is with),
// a portrait if I have one, and a way to let them go
function OwnChild({ child, name, own, onGone }) {
  const { cast } = useCast()
  const [draftName, setDraftName] = useState(child.name)
  const [problem, setProblem] = useState('')
  const field = 'mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-sky-200/50 focus:outline-none'
  async function takePortrait(file) {
    if (!file) return
    setProblem('')
    try { await own.change(child.id, { portrait: await shrinkPicture(file, { limit: 150000, sides: [256, 192, 128] }) }) }
    catch (e) { setProblem(e.message || 'That file isn\'t a picture this browser can read.') }
  }
  return (
    <div className="mt-4 space-y-3 rounded-xl border border-sky-200/20 bg-sky-200/5 p-3">
      <label className="block font-display text-sm tracking-wide text-lichen/75">Name
        <input value={draftName} onChange={(e) => setDraftName(e.target.value)} onBlur={() => draftName.trim() && draftName !== child.name && own.change(child.id, { name: draftName.trim() })}
          maxLength={40} className={field} />
      </label>
      <label className="block font-display text-sm tracking-wide text-lichen/75">Child of
        <select value={child.parent} onChange={(e) => own.change(child.id, { parent: e.target.value })} className={field}>
          {cast.filter((x) => x.gen === 1).map((x) => <option key={x.id} value={x.id}>{name(x.id)}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="cursor-pointer rounded-full border border-sky-200/40 px-3 py-1 font-display tracking-wide text-sky-100 hover:bg-sky-200/10">
          {child.portrait ? 'Change portrait' : 'Add a portrait'}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => takePortrait(e.target.files[0])} />
        </label>
        {child.portrait && <button type="button" onClick={() => own.change(child.id, { portrait: '' })} className="text-lichen/50 hover:text-lichen">Remove portrait</button>}
        <button type="button" className="ml-auto text-lichen/45 hover:text-red-300"
          onClick={async () => { if (window.confirm(`Let ${child.name} go? Their pairing, introduction and supports will be forgotten.`)) { await own.remove(child.id); onGone() } }}>Let them go</button>
      </div>
      {problem && <p className="text-red-300">{problem}</p>}
    </div>
  )
}

// Making a child of my own: a name, and the parent the child is fixed to
function NewChild({ name, onClose, onMake }) {
  const { cast } = useCast()
  const [n, setN] = useState('')
  const [parent, setParent] = useState('')
  const field = 'mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-sky-200/50 focus:outline-none'
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label="A child of your own"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#070c1c] p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-2xl font-bold text-white">+ A child of your own</h3>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close">×</button>
        </div>
        <p className="mt-1 italic text-lichen/60">Like the game's children, they're fixed to one parent; the other is whoever that parent is paired with.</p>
        <label className="mt-4 block font-display text-sm tracking-wide text-lichen/75">Name
          <input value={n} onChange={(e) => setN(e.target.value)} maxLength={40} autoFocus className={field} placeholder="Aurelia, Vesper…" />
        </label>
        <label className="mt-3 block font-display text-sm tracking-wide text-lichen/75">Child of
          <select value={parent} onChange={(e) => setParent(e.target.value)} className={field}>
            <option value="">Choose…</option>
            {cast.filter((x) => x.gen === 1).map((x) => <option key={x.id} value={x.id}>{name(x.id)}</option>)}
          </select>
        </label>
        <button type="button" disabled={!n.trim() || !parent} onClick={() => onMake({ name: n, parent })}
          className="mt-5 w-full rounded-full border border-sky-200/40 bg-sky-200/15 px-4 py-2 font-display tracking-wide text-sky-100 transition hover:bg-sky-200/25 disabled:opacity-40">Bring them back from the future</button>
      </div>
    </div>
  )
}
