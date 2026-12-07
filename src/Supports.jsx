import { useMemo, useState } from 'react'
import { castWith } from './awakening'
import { aboutCharacter, aboutSupport, gamePoints, introWarnings, joinAt, originalJoin, suggestTimes } from './storyGuide'
import { pairKey, supportsOf } from './supportRanks'

// The bond tracker: which chapter of my story each character is introduced in, and a suggested time for each of
// their support conversations, from when both are in the army in the game. An S only for a couple I've paired in
// Bonds & families; the game's other S supports won't happen in my story.

export function Supports({ bonds, chapters, avatar, female }) {
  const [who, setWho] = useState('robin')
  const { tracker } = bonds
  // The game's cast and any children of my own
  const CAST = useMemo(() => castWith(tracker.originals), [tracker.originals])
  const BY_ID = useMemo(() => Object.fromEntries(CAST.map((c) => [c.id, c])), [CAST])
  const name = (id) => (id === 'robin' ? avatar : BY_ID[id]?.name ?? id)
  const partner = (id) => bonds.pairs.find((p) => p.includes(id))?.find((x) => x !== id) ?? null
  const order = useMemo(() => new Map(chapters.map((c, i) => [c.id, i])), [chapters])
  const label = (c, i) => `${i + 1}. ${c.title || 'Untitled'}`
  const metAt = (id) => (id === 'robin' ? -1 : order.get(tracker.met[id]) ?? null)
  // Where each chapter sits in the game (from the game chapter it follows), for the guide's hints and warnings
  const points = useMemo(() => gamePoints(chapters), [chapters])

  const meet = (id, chapter) => bonds.setTracker({ ...tracker, met: { ...tracker.met, [id]: chapter || undefined } })
  // When someone's in the army: the game's chapter, or for a child of my own, after their parents' S
  const joinOf = (id) => (BY_ID[id]?.original ? originalJoin(BY_ID[id].parent, partner(BY_ID[id].parent)) : joinAt(id))
  // Supports of my own making (the game never wrote them): up to C, B or A; a couple I pair still reaches S
  const [adding, setAdding] = useState({ other: '', max: 'A' })
  const invent = () => {
    if (!adding.other) return
    bonds.setTracker({ ...tracker, custom: [...tracker.custom, { a: who, b: adding.other, max: adding.max }] })
    setAdding({ other: '', max: 'A' })
  }
  const unmake = (other) => {
    const key = pairKey(who, other)
    bonds.setTracker({ ...tracker, custom: tracker.custom.filter((c) => pairKey(c.a, c.b) !== key) })
  }

  // Their supports: my partner first, then whoever they've met, then everyone else
  const rows = supportsOf(who, { female, partner, custom: tracker.custom }).map((r) => ({
    ...r, times: suggestTimes(who, r.other, { paired: r.paired, top: r.top, joinOf }),
  })).sort((x, y) => Number(y.paired) - Number(x.paired) || Number(metAt(y.other) !== null) - Number(metAt(x.other) !== null) || name(x.other).localeCompare(name(y.other)))
  const met = rows.filter((r) => metAt(r.other) !== null)

  const select = 'w-full rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-base text-lichen focus:border-sky-200/50 focus:outline-none'

  return (
    <section className="mt-8">
      <p className="max-w-2xl text-lg italic text-lichen/75">Who has met whom, and a suggested time for each support conversation, from when both are in the army in the game. An S only for a couple you've paired.</p>
      {bonds.error && <p className="mt-4 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{bonds.error}</p>}
      {chapters.length === 0 && <p className="mt-4 rounded-lg bg-black/30 px-3 py-2 text-lichen/70">Write a first chapter, and you'll be able to place introductions and supports in it.</p>}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[20rem_1fr]">
        {/* Introductions */}
        <aside className="h-fit rounded-2xl border border-white/10 bg-night/60 p-4 backdrop-blur-sm">
          <h3 className="font-display text-lg font-bold tracking-wide text-white">Introduced in</h3>
          <p className="mt-1 text-sm italic text-lichen/50">{avatar} is there from the first page.</p>
          {['Of this time', 'From the future'].map((g, gi) => (
            <div key={g} className="mt-4">
              <p className="font-display text-[0.7rem] tracking-[0.3em] text-lichen/45">{g.toUpperCase()}</p>
              <div className="mt-2 max-h-[50vh] space-y-1.5 overflow-y-auto pr-1">
                {CAST.filter((c) => c.gen === gi + 1 && c.id !== 'robin').map((c) => (
                  <label key={c.id} className="grid grid-cols-[6.5rem_1fr] items-center gap-2">
                    <button type="button" onClick={() => setWho(c.id)} className={`truncate text-left text-base ${who === c.id ? 'text-white underline' : metAt(c.id) !== null ? 'text-lichen/90' : 'text-lichen/45'} hover:text-white`}>{c.name}</button>
                    <select value={order.has(tracker.met[c.id]) ? tracker.met[c.id] : ''} onChange={(e) => meet(c.id, e.target.value)} className={select} aria-label={`Chapter ${c.name} is introduced in`}>
                      <option value="">Not yet</option>
                      {chapters.map((ch, i) => <option key={ch.id} value={ch.id}>{label(ch, i)}</option>)}
                    </select>
                    <Hints className="col-span-2 -mt-0.5 pb-1"
                      notes={[c.original ? `Your own: ${name(c.parent)}${partner(c.parent) ? ` and ${name(partner(c.parent))}` : ''}'s child. Bring them in after their parents' S.` : aboutCharacter(c.id, name)]}
                      warnings={introWarnings(c.id, { met: tracker.met[c.id], points, order, partner, name, parentOf: (x) => BY_ID[x]?.original && BY_ID[x].parent })} />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </aside>

        {/* One character's supports */}
        <div className="rounded-2xl border border-white/10 bg-night/60 p-4 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-3">
            <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Whose supports"
              className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 font-display text-lg font-bold text-white focus:outline-none">
              {['Of this time', 'From the future'].map((g, gi) => (
                <optgroup key={g} label={g}>
                  {CAST.filter((c) => c.gen === gi + 1).map((c) => <option key={c.id} value={c.id}>{name(c.id)}</option>)}
                </optgroup>
              ))}
            </select>
            <p className="font-display text-xs tracking-wide text-lichen/55">
              {metAt(who) === null ? 'Not introduced yet' : `${met.length} of ${rows.length} partners met`}
            </p>
          </div>
          <ul className="mt-4 space-y-2">
            {rows.map((r) => (
              <li key={r.other} className={`rounded-xl border p-3 ${r.paired ? 'border-[#f9a8d4]/40 bg-[#f9a8d4]/5' : 'border-white/10 bg-black/20'} ${metAt(r.other) === null || metAt(who) === null ? 'opacity-60' : ''}`}>
                <div className="flex flex-wrap items-baseline gap-2">
                  <button type="button" onClick={() => setWho(r.other)} className="font-display text-lg font-bold text-white hover:underline">{name(r.other)}</button>
                  {r.paired && <span className="text-[#f9a8d4]">♥ paired</span>}
                  {r.own && <span className="rounded-full bg-sky-200/10 px-2 py-0.5 font-display text-[0.65rem] tracking-[0.15em] text-sky-200/80">YOUR OWN</span>}
                  {r.made && <button type="button" onClick={() => unmake(r.other)} className="ml-auto text-sm text-lichen/45 hover:text-red-300" aria-label={`Remove the support between ${name(who)} and ${name(r.other)}`}>Remove</button>}
                  {r.paired && !r.own && r.max !== 'S' && <span className="text-xs italic text-lichen/50">the game stops at {r.max}; the S is yours</span>}
                  {metAt(r.other) === null && <span className="text-sm italic text-lichen/45">not introduced yet</span>}
                </div>
                <Hints className="mt-1" {...aboutSupport(who, r.other, { paired: r.paired, joinOf, name })} />
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {r.times.map((t) => (
                    <li key={t.rank} className={`flex items-baseline gap-2 rounded-lg border px-2 py-1 text-sm ${t.rank === 'S' ? 'border-[#f9a8d4]/40 text-[#fbcfe8]' : 'border-white/15 bg-black/30 text-lichen'}`}>
                      <span className="font-display font-bold">{t.rank}</span>
                      <span>{t.label[0].toUpperCase() + t.label.slice(1)}</span>
                    </li>
                  ))}
                </ul>
                {r.times.length === 0 && <p className="mt-2 text-sm italic text-lichen/45">No suggestion: one of them has no place in the game's timeline.</p>}
              </li>
            ))}
            {rows.length === 0 && <li className="italic text-lichen/55">{name(who)} has no supports in the game. Make one of your own below, or pair them with someone in Bonds & families.</li>}
          </ul>

          <div className="mt-5 rounded-xl border border-dashed border-sky-200/25 p-3">
            <p className="font-display text-sm tracking-wide text-sky-200/80">+ A support of your own</p>
            <p className="mt-0.5 text-sm italic text-lichen/50">One the game never wrote. Pair them in Bonds & families too, and it reaches S.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-lichen/75">{name(who)} and</span>
              <select value={adding.other} onChange={(e) => setAdding({ ...adding, other: e.target.value })} aria-label="Who with"
                className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-base text-lichen focus:outline-none">
                <option value="">Choose…</option>
                {['Of this time', 'From the future'].map((g, gi) => (
                  <optgroup key={g} label={g}>
                    {CAST.filter((c) => c.gen === gi + 1 && c.id !== who && !rows.some((r) => r.other === c.id)).map((c) => <option key={c.id} value={c.id}>{name(c.id)}</option>)}
                  </optgroup>
                ))}
              </select>
              <span className="text-lichen/75">up to</span>
              <select value={adding.max} onChange={(e) => setAdding({ ...adding, max: e.target.value })} aria-label="Highest rank"
                className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-base text-lichen focus:outline-none">
                {['C', 'B', 'A'].map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <button type="button" disabled={!adding.other} onClick={invent}
                className="rounded-full border border-sky-200/40 bg-sky-200/10 px-4 py-1 font-display text-sm tracking-wide text-sky-100 transition hover:bg-sky-200/20 disabled:opacity-40">Add</button>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm italic text-lichen/40">Who can support whom, and how far, from the Fire Emblem Wiki's support pages. The game's timeline (who joins when, when each child can return) is from its chapters and paralogues; the suggested times spread each support from when both are in the army, and a couple's S to the wedding or before their child.</p>
    </section>
  )
}

// The guide's notes on someone or a support (quiet), and anything that runs against the game (amber)
function Hints({ notes = [], warnings = [], className = '' }) {
  const shown = notes.filter(Boolean)
  if (!shown.length && !warnings.length) return null
  return (
    <div className={`text-xs leading-snug ${className}`}>
      {shown.length > 0 && <p className="italic text-lichen/45">{shown.join(' · ')}</p>}
      {warnings.map((w) => <p key={w} className="text-amber-200/90">⚠ {w}</p>)}
    </div>
  )
}
