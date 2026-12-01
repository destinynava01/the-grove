import { useState } from 'react'
import { CAST, wikiUrl } from './awakening'
import { useBonds } from './storyStore'

// Bonds and families: who is paired with whom in my telling, and so who each child from the future belongs to.
// Every child has one parent the game fixes (Lucina is always Chrom's); the other is whoever that parent marries.
// Each family is drawn as its two parents joined by a heart, with their children beneath.

const BY_ID = Object.fromEntries(CAST.map((c) => [c.id, c]))
const kidsOf = (id) => CAST.filter((c) => c.parent === id)
const hue = (id) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360; return h }
const initials = (name) => name.replace(/[^A-Za-z ]/g, '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

export function Bonds({ session, story, avatar, start }) {
  const bonds = useBonds(session, story, start)
  const [chosen, setChosen] = useState(null)
  const name = (id) => (id === 'robin' ? avatar : BY_ID[id]?.name ?? id)
  const partner = (id) => bonds.pairs.find((p) => p.includes(id))?.find((x) => x !== id) ?? null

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

  return (
    <section className="mt-8">
      <p className="max-w-2xl text-lg italic text-lichen/75">Who {avatar} and the Shepherds end up with, and so whose children come back from the future. Tap anyone to pair them.</p>
      {bonds.error && <p className="mt-4 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{bonds.error}</p>}

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {families.map((f) => <Family key={f.parents.join('+')} family={f} name={name} partner={partner} onPick={setChosen} avatar={avatar} />)}
      </div>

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

      {chosen && <Person id={chosen} name={name} partner={partner} bonds={bonds} onPick={setChosen} onClose={() => setChosen(null)} />}
    </section>
  )
}

// One family, drawn: parents joined across the top, a line down to their children
function Family({ family, name, partner, onPick, avatar }) {
  const [a, b] = family.parents
  const kids = family.kids
  const W = 260
  const kidX = kids.map((_, i) => (W / (kids.length + 1)) * (i + 1))
  const H = kids.length ? 200 : 104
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
        <Node id={a} x={70} y={38} name={name} onPick={onPick} star={a === 'robin'} />
        {b ? <Node id={b} x={190} y={38} name={name} onPick={onPick} star={b === 'robin'} note={BY_ID[b]?.gen === 2 ? 'from the future' : null} />
          : <Empty x={190} y={38} onPick={() => onPick(a)} />}
        {kids.map((k, i) => {
          const p = partner(k.id)
          return <Node key={k.id} id={k.id} x={kidX[i]} y={148} name={name} onPick={onPick} small note={p ? `♥ ${name(p)}` : null} />
        })}
      </svg>
      {ours && <figcaption className="text-center font-display text-[0.65rem] tracking-[0.3em] text-ember/70">{avatar.toUpperCase()}'S FAMILY</figcaption>}
    </figure>
  )
}

function Node({ id, x, y, name, onPick, small, star, note }) {
  const r = small ? 19 : 22
  const h = hue(id)
  const label = name(id)
  return (
    <g role="button" tabIndex={0} className="bond-node cursor-pointer" onClick={() => onPick(id)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id) } }} aria-label={label}>
      {star && <circle cx={x} cy={y} r={r + 6} fill="#fde68a" opacity="0.18" />}
      <circle cx={x} cy={y} r={r} fill={`hsl(${h} 45% 22%)`} stroke={star ? '#fde68a' : `hsl(${h} 70% 70%)`} strokeWidth="2" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={small ? 13 : 15} fontWeight="700" fill="#fff" className="font-display">{initials(label)}</text>
      <text x={x} y={y + r + 17} textAnchor="middle" fontSize="15" fill="#d8f3dc">{label}</text>
      {note && <text x={x} y={y + r + 33} textAnchor="middle" fontSize="12" fill="#f9a8d4" opacity="0.85">{note}</text>}
    </g>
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
function Person({ id, name, partner, bonds, onPick, onClose }) {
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
          <div>
            <h3 className="font-display text-2xl font-bold text-white">{name(id)}</h3>
            <p className="italic text-lichen/60">{c.gen === 2 ? 'A child from the future' : id === 'robin' ? 'The tactician (Robin, in the game)' : 'Of this time'}</p>
          </div>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close">×</button>
        </div>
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
        <a href={wikiUrl(c.wiki)} target="_blank" rel="noreferrer" className="mt-5 inline-block font-display text-sm tracking-wide text-sky-200/80 underline hover:text-sky-100">
          {c.wiki === 'Robin' ? 'Robin' : c.name}'s profile on the Fire Emblem Wiki ↗
        </a>
      </div>
    </div>
  )
}

const Who = ({ id, name, onPick }) => <button type="button" onClick={() => onPick(id)} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{name(id)}</button>
