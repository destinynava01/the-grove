import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { castWith } from './awakening'
import { keyOf, PLANNED } from './rosterData'

// The trimming table: the whole story laid out chapter by chapter, to plan a rewrite.
// Everything measured here (length, scenes, how much is talk, the voice, habits, who's on the page) is read live
// from the chapters, so it changes as I write. What I decide (a summary, a verdict, a note on the flow, the plan
// for the whole book) saves with the bonds, in tracker.trim:
//   { plan, acts: [{ name, from, to, note }], chapters: { [chapter id]: { summary, verdict, note } } }
// Notes written somewhere else can come in from a .json file ({ plan, acts, chapters: [{ position, title, ... }] }),
// matched to chapters by place and title.

const KIND_COLOR = { canon: '#d28e05', extra: '#e24d8b' } // checked against the night sky for contrast and colorblindness
const BLUE = '#338ced'
const BREAK = /^\s*-{20,}\s*$/m
const MAIN = new Set(['Prologue', 'Chapter', 'Endgame'])
const HABITS = [
  ['for a long time', /\bfor a long time\b/gi],
  ['a long moment', /\ba long moment\b/gi],
  ['did not say anything', /\b(?:did not|didn['’]t) say anything\b/gi],
  ['for a moment', /\bfor a moment\b/gi],
  ['very still', /\bvery still\b/gi],
]
const VERDICTS = {
  keep: { label: 'Keep', mark: '✓' },
  tighten: { label: 'Tighten', mark: '✂' },
  rewrite: { label: 'Rewrite', mark: '✎' },
  merge: { label: 'Merge', mark: '⇄' },
  move: { label: 'Move', mark: '↕' },
  cut: { label: 'Cut', mark: '✕' },
}
const CONTRACTION = /\b(?:[A-Za-z]+n['’]t|(?:I|you|we|they|he|she|it|that|there|who|what|here|where)['’](?:d|ll|re|ve|m|s)|let['’]s)\b/gi
const QUOTE = /["“][^"”]*["”]/g
const count = (s) => (s.match(/\S+/g) ?? []).length
const norm = (s = '') => s.toLowerCase().replace(/[‘’`]/g, "'").replace(/\s+/g, ' ').trim()
const short = (t) => (t.length > 34 ? `${t.slice(0, 33)}…` : t)
const kilo = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`)

// ---- Reading the chapters ----
function measure(chapter, i, cast) {
  const text = chapter.body ?? ''
  const title = chapter.title || `Untitled ${i + 1}`
  const words = count(text)
  const narration = text.replace(QUOTE, ' ')
  const told = count(narration)
  const habits = HABITS.map(([, re]) => (text.match(re) ?? []).length)
  const names = new Map()
  for (const m of text.matchAll(/[A-Z][a-z]+(?:['’][a-z]+)?/g)) {
    const w = m[0].replace(/’/g, "'").replace(/'s$/, '')
    names.set(w, (names.get(w) ?? 0) + 1)
  }
  const present = new Map()
  for (const c of cast) { const n = names.get(c.name); if (n) present.set(c.id, n) }
  return {
    id: chapter.id, i, title, kind: chapter.kind === 'extra' ? 'extra' : 'canon',
    cat: title.includes(':') ? title.split(':')[0].trim().split(/\s+/)[0] : '', // 'Chapter 12: …' is a Chapter
    words, scenes: text.trim() ? text.split(BREAK).length : 0,
    talk: words ? (words - told) / words : 0,
    voice: told ? ((narration.match(CONTRACTION) ?? []).length / told) * 1000 : 0,
    habits, habitRate: words ? (habits.reduce((a, b) => a + b, 0) / words) * 1000 : 0,
    present, text,
  }
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0 }

// What the numbers say, without my having to look: places the flow sags, people who vanish, habits, slips in format
function findFlags(rows, cast, avatar) {
  const flags = []
  const seen = new Map()
  for (const r of rows) {
    const k = norm(r.title)
    if (seen.has(k)) flags.push({ type: 'format', text: `Two chapters share the title "${r.title}"`, at: [seen.get(k), r.i] })
    else seen.set(k, r.i)
    const first = r.text.split('\n').find((l) => l.trim())
    if (first && norm(first) === k) flags.push({ type: 'format', text: `"${r.title}" repeats its title as the first line of the chapter`, at: [r.i] })
    if (/\n[ \t]*\n/.test(r.text.trim())) flags.push({ type: 'format', text: `"${r.title}" has blank lines`, at: [r.i] })
    const dashes = r.text.split('\n').filter((l) => /^\s*-{3,}\s*$/.test(l) && l.trim().length !== 62).length
    if (dashes) flags.push({ type: 'format', text: `"${r.title}" has ${dashes} scene ${dashes === 1 ? 'break' : 'breaks'} that aren't 62 dashes`, at: [r.i] })
    if (avatar && avatar !== 'Robin' && /\bRobin\b/.test(r.text)) flags.push({ type: 'format', text: `"${r.title}" says Robin`, at: [r.i] })
  }

  // Long stretches with no main-story chapter
  const mains = rows.filter((r) => MAIN.has(r.cat))
  for (let j = 1; j < mains.length; j++) {
    const a = mains[j - 1], b = mains[j], gap = b.i - a.i - 1
    if (gap >= 8) {
      const w = rows.slice(a.i + 1, b.i).reduce((n, r) => n + r.words, 0)
      flags.push({ type: 'flow', text: `${gap} chapters (${kilo(w)} words) between "${a.title}" and "${b.title}" with no main-story chapter`, at: [a.i, b.i] })
    }
  }

  // The voice drifting: contractions in the narration, against the first third of the book
  const body = rows.filter((r) => r.words > 500)
  if (body.length > 12) {
    const third = Math.floor(body.length / 3)
    const base = median(body.slice(0, third).map((r) => r.voice))
    const roll = body.map((_, j) => { const w = body.slice(Math.max(0, j - 2), j + 3); return w.reduce((n, r) => n + r.voice, 0) / w.length })
    const k = roll.findIndex((v, j) => j >= third && v < base / 2 && roll.slice(j, j + 6).every((x) => x < base / 2))
    if (base > 3 && k >= 0) {
      const after = median(body.slice(k).map((r) => r.voice))
      flags.push({ type: 'voice', text: `The narration turns formal around "${body[k].title}": about ${after.toFixed(1)} contractions per 1,000 words from there on, against ${base.toFixed(1)} in the first third`, at: [body[k].i] })
    }
  }

  // Habit phrases
  const total = rows.reduce((n, r) => n + r.words, 0)
  HABITS.forEach(([phrase], h) => {
    const n = rows.reduce((s, r) => s + r.habits[h], 0)
    if (!n || (n / total) * 1000 < 0.15) return
    const worst = rows.reduce((a, r) => (r.habits[h] > a.habits[h] ? r : a), rows[0])
    flags.push({ type: 'habit', text: `"${phrase}" ${n} times, ${worst.habits[h]} of them in "${worst.title}"`, at: [worst.i] })
  })

  // People who vanish for a long stretch after they've joined
  const gone = []
  for (const c of cast) {
    const at = rows.filter((r) => r.present.has(c.id)).map((r) => r.i)
    if (at.length < 4) continue
    let best = [0, 0]
    for (let j = 1; j < at.length; j++) if (at[j] - at[j - 1] > best[1] - best[0]) best = [at[j - 1], at[j]]
    const span = best[1] - best[0] - 1
    if (span >= 20) gone.push({ c, span, best })
  }
  gone.sort((a, b) => b.span - a.span).slice(0, 10).forEach(({ c, span, best }) => {
    flags.push({ type: 'cast', text: `${c.name} is off the page for ${span} chapters, from "${rows[best[0]].title}" to "${rows[best[1]].title}"`, at: best })
  })
  return flags
}

// ---- Charts ----
function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(900)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(320, Math.floor(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}
// The top of an axis: a round number whose half is round too
const niceMax = (v) => { const step = 10 ** Math.floor(Math.log10(v || 1)); return [1, 2, 4, 6, 8, 10].map((m) => m * step).find((m) => m >= (v || 1)) }
const topRounded = (x, y, w, h, r) => {
  r = Math.min(r, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

function Tip({ x, y, width, children }) {
  return (
    <div className="pointer-events-none absolute z-20 w-max max-w-[16rem] -translate-x-1/2 -translate-y-full rounded-lg border border-white/15 bg-black/90 px-3 py-2 text-sm leading-snug text-white shadow-lg"
      style={{ left: Math.min(Math.max(x, 120), width - 120), top: y - 8 }}>{children}</div>
  )
}

const LEFT = 44
function hoverIndex(e, n, width) {
  const box = e.currentTarget.getBoundingClientRect()
  const i = Math.floor(((e.clientX - box.left) - LEFT) / ((width - LEFT) / n))
  return i >= 0 && i < n ? i : null
}

function ActBands({ acts, n, step, y, onPick }) {
  return acts.map((a, j) => {
    const from = Math.max(0, a.from), to = Math.min(n - 1, a.to)
    if (to < from) return null
    const x = LEFT + from * step, w = (to - from + 1) * step
    return (
      <g key={j} onClick={() => onPick(from)} className="cursor-pointer">
        <line x1={x + 1} x2={x + w - 1} y1={y + 4} y2={y + 4} stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        <line x1={x + 1} x2={x + 1} y1={y} y2={y + 6} stroke="rgba(255,255,255,0.35)" />
        <line x1={x + w - 1} x2={x + w - 1} y1={y} y2={y + 6} stroke="rgba(255,255,255,0.35)" />
        <text x={x + w / 2} y={y + 18} textAnchor="middle" className="fill-white/55" fontSize="11">{w > 70 ? short(a.name) : w > 24 ? `${j + 1}` : ''}</text>
      </g>
    )
  })
}

function LengthStrip({ rows, acts, picked, onPick, kinds }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const H = 150, top = 8, bands = acts?.length ? 26 : 0
  const max = niceMax(Math.max(...rows.map((r) => r.words)))
  const step = (width - LEFT) / rows.length, gap = step > 6 ? 2 : 1
  const y = (v) => top + H - (v / max) * H
  const h = hover != null ? rows[hover] : null
  return (
    <div ref={ref} className="relative">
      <svg width={width} height={top + H + 6 + bands} role="img" aria-label="Words in each chapter"
        onMouseMove={(e) => setHover(hoverIndex(e, rows.length, width))} onMouseLeave={() => setHover(null)}
        onClick={(e) => { const i = hoverIndex(e, rows.length, width); if (i != null) onPick(rows[i].id) }} className="cursor-pointer">
        {[0, max / 2, max].map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={width} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" />
            <text x={LEFT - 6} y={y(t) + 4} textAnchor="end" fontSize="11" className="fill-white/45">{kilo(t)}</text>
          </g>
        ))}
        {rows.map((r, i) => (
          <path key={r.id} d={topRounded(LEFT + i * step + gap / 2, y(r.words), Math.max(1, step - gap), Math.max(0, top + H - y(r.words)), 4)}
            fill={KIND_COLOR[r.kind]} opacity={hover == null || hover === i ? 1 : 0.55}
            stroke={picked === r.id ? '#fff' : 'none'} strokeWidth="1.5" />
        ))}
        {bands > 0 && <ActBands acts={acts} n={rows.length} step={step} y={top + H + 4} onPick={(i) => onPick(rows[i].id)} />}
      </svg>
      {h && (
        <Tip x={LEFT + (hover + 0.5) * step} y={y(h.words)} width={width}>
          <p className="font-display text-xs tracking-wide text-white/60">{h.i} · {kinds[h.kind]?.label}</p>
          <p className="font-semibold">{h.title}</p>
          <p>{h.words.toLocaleString()} words · {h.scenes} {h.scenes === 1 ? 'scene' : 'scenes'}</p>
        </Tip>
      )}
    </div>
  )
}

function LineStrip({ rows, value, label, fmt, onPick }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const H = 90, top = 10
  const vals = rows.map(value)
  const max = niceMax(Math.max(...vals))
  const step = (width - LEFT) / rows.length
  const x = (i) => LEFT + (i + 0.5) * step
  const y = (v) => top + H - (v / max) * H
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  return (
    <div ref={ref} className="relative">
      <svg width={width} height={top + H + 6} role="img" aria-label={label} className="cursor-pointer"
        onMouseMove={(e) => setHover(hoverIndex(e, rows.length, width))} onMouseLeave={() => setHover(null)}
        onClick={(e) => { const i = hoverIndex(e, rows.length, width); if (i != null) onPick(rows[i].id) }}>
        {[0, max / 2, max].map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={width} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" />
            <text x={LEFT - 6} y={y(t) + 4} textAnchor="end" fontSize="11" className="fill-white/45">{Math.round(t)}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke={BLUE} strokeWidth="2" strokeLinejoin="round" />
        {hover != null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={top} y2={top + H} stroke="rgba(255,255,255,0.3)" />
            <circle cx={x(hover)} cy={y(vals[hover])} r="4.5" fill={BLUE} stroke="#0b1020" strokeWidth="2" />
          </>
        )}
      </svg>
      {hover != null && (
        <Tip x={x(hover)} y={y(vals[hover])} width={width}>
          <p className="font-semibold">{rows[hover].i} · {rows[hover].title}</p>
          <p>{fmt(vals[hover])}</p>
        </Tip>
      )}
    </div>
  )
}

function Presence({ rows, cast, acts, onPick }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const LABEL = 96, CELL = 11
  const people = useMemo(() => cast
    .map((c) => {
      const at = rows.filter((r) => r.present.has(c.id))
      return { ...c, first: at[0]?.i ?? Infinity, total: at.reduce((n, r) => n + r.present.get(c.id), 0), chapters: at.length }
    })
    .filter((c) => c.chapters > 0)
    .sort((a, b) => a.first - b.first || b.total - a.total), [rows, cast])
  const step = (width - LABEL) / rows.length, gap = step > 6 ? 2 : 1
  const shade = (n) => (n ? 0.18 + 0.82 * Math.min(1, Math.log1p(n) / Math.log1p(40)) : 0)
  const at = hover && { p: people[hover.p], r: rows[hover.r] }
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const r = Math.floor((e.clientX - box.left - LABEL) / step), p = Math.floor((e.clientY - box.top) / CELL)
    setHover(r >= 0 && r < rows.length && p >= 0 && p < people.length ? { r, p } : null)
  }
  return (
    <div ref={ref} className="relative">
      <svg width={width} height={people.length * CELL + 2} role="img" aria-label="Who is on the page in each chapter"
        onMouseMove={move} onMouseLeave={() => setHover(null)} className="cursor-pointer"
        onClick={() => hover && onPick(rows[hover.r].id)}>
        {(acts ?? []).slice(1).map((a, j) => a.from > 0 && a.from < rows.length && (
          <line key={j} x1={LABEL + a.from * step - 0.5} x2={LABEL + a.from * step - 0.5} y1="0" y2={people.length * CELL} stroke="rgba(255,255,255,0.18)" strokeDasharray="2 3" />
        ))}
        {people.map((c, p) => (
          <g key={c.id}>
            <text x={LABEL - 8} y={p * CELL + CELL - 2} textAnchor="end" fontSize="10.5"
              className={hover?.p === p ? 'fill-white' : 'fill-white/60'}>{c.name}</text>
            {rows.map((r, i) => {
              const n = r.present.get(c.id)
              return n ? <rect key={r.id} x={LABEL + i * step + gap / 2} y={p * CELL + 1} width={Math.max(1, step - gap)} height={CELL - 2} rx="1.5"
                fill={BLUE} opacity={shade(n)} /> : null
            })}
          </g>
        ))}
        {hover && <rect x={LABEL + hover.r * step} y="0" width={step} height={people.length * CELL} fill="rgba(255,255,255,0.06)" />}
      </svg>
      {at && (
        <Tip x={LABEL + (hover.r + 0.5) * step} y={hover.p * CELL} width={width}>
          <p className="font-semibold">{at.p.name}</p>
          <p className="text-white/80">{at.r.i} · {at.r.title}</p>
          <p>{at.r.present.get(at.p.id) ? `named ${at.r.present.get(at.p.id)} ${at.r.present.get(at.p.id) === 1 ? 'time' : 'times'}` : 'not on the page'}</p>
        </Tip>
      )}
      <div className="mt-2 flex items-center gap-2 pl-24 text-xs text-lichen/60">
        <span>named once</span>
        <span className="h-2.5 w-24 rounded-sm" style={{ background: `linear-gradient(to right, ${BLUE}2e, ${BLUE})` }} />
        <span>40 times or more</span>
      </div>
    </div>
  )
}

function CastTable({ rows, cast }) {
  const list = cast.map((c) => {
    const at = rows.filter((r) => r.present.has(c.id)).map((r) => r.i)
    let gap = 0
    for (let j = 1; j < at.length; j++) gap = Math.max(gap, at[j] - at[j - 1] - 1)
    return { ...c, at, total: at.reduce((n, i) => n + rows[i].present.get(c.id), 0), gap }
  }).filter((c) => c.at.length).sort((a, b) => b.total - a.total)
  return (
    <div className="max-h-96 overflow-auto rounded-xl border border-white/10">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 bg-night font-display text-xs tracking-wide text-lichen/60">
          <tr><th className="px-3 py-2">Who</th><th className="px-3 py-2 text-right">Named</th><th className="px-3 py-2 text-right">Chapters</th><th className="px-3 py-2">First</th><th className="px-3 py-2">Last</th><th className="px-3 py-2 text-right">Longest gone</th></tr>
        </thead>
        <tbody className="text-lichen/85">
          {list.map((c) => (
            <tr key={c.id} className="border-t border-white/5">
              <td className="px-3 py-1.5 text-white">{c.name}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">{c.total.toLocaleString()}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">{c.at.length}</td>
              <td className="px-3 py-1.5">{short(rows[c.at[0]].title)}</td>
              <td className="px-3 py-1.5">{short(rows[c.at[c.at.length - 1]].title)}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">{c.gap ? `${c.gap} ch` : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---- Notes ----
// Edits save after a pause, so typing doesn't write the whole tracker on every key
function useTrim(bonds) {
  const saved = bonds.tracker.trim
  const [draft, setDraft] = useState(() => saved ?? { plan: '', acts: [], chapters: {} })
  const [state, setState] = useState('saved')
  const timer = useRef(null)
  const latest = useRef({ bonds, draft })
  useEffect(() => { latest.current.bonds = bonds }, [bonds])
  useEffect(() => { if (!timer.current && saved) setDraft(saved) }, [saved])
  const flush = useCallback(async () => {
    clearTimeout(timer.current); timer.current = null
    const { bonds: b, draft: d } = latest.current
    await b.setTracker({ ...b.tracker, trim: d })
    setState('saved')
  }, [])
  useEffect(() => () => { if (timer.current) flush() }, [flush])
  const change = useCallback((next) => {
    setDraft(next); latest.current.draft = next; setState('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 700)
  }, [flush])
  return { trim: draft, change, state }
}

function readNotes(file, chapters, trim) {
  return file.text().then((raw) => {
    const data = JSON.parse(raw)
    const list = Array.isArray(data?.chapters) ? data.chapters : null
    if (!list) throw new Error('That file has no chapters in it.')
    const byTitle = new Map()
    chapters.forEach((c) => { const k = norm(c.title); byTitle.set(k, byTitle.has(k) ? null : c) })
    const found = [], moved = [], missing = []
    for (const n of list) {
      let c = chapters[n.position]
      if (!c || norm(c.title) !== norm(n.title)) {
        c = byTitle.get(norm(n.title)) ?? null
        if (c) moved.push(n.title)
      }
      if (c) found.push([c.id, { summary: n.summary ?? '', verdict: VERDICTS[n.verdict] ? n.verdict : '', note: n.note ?? '' }])
      else missing.push(n.title || `#${n.position}`)
    }
    const written = found.filter(([id]) => { const o = trim.chapters?.[id]; return o && (o.summary || o.note || o.verdict) })
    const replace = !written.length || window.confirm(`${written.length} of these chapters already have notes. Replace them? (Cancel keeps what's there and fills in the rest.)`)
    const chaptersNext = { ...trim.chapters }
    for (const [id, n] of found) if (replace || !chaptersNext[id] || !(chaptersNext[id].summary || chaptersNext[id].note || chaptersNext[id].verdict)) chaptersNext[id] = n
    return {
      next: { plan: replace || !trim.plan ? data.plan ?? trim.plan ?? '' : trim.plan, acts: Array.isArray(data.acts) && (replace || !trim.acts?.length) ? data.acts : trim.acts ?? [], chapters: chaptersNext },
      report: `Matched ${found.length} of ${list.length}.${moved.length ? ` Found ${moved.length} by title in a new place.` : ''}${missing.length ? ` No chapter for: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? '…' : ''}.` : ''}`,
    }
  })
}

function exportNotes(trim, chapters) {
  const data = {
    kind: 'trim-notes', version: 1, plan: trim.plan ?? '', acts: trim.acts ?? [],
    chapters: chapters.map((c, i) => ({ position: i, title: c.title, ...(trim.chapters?.[c.id] ?? {}) })),
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url; a.download = 'trimming-notes.json'; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const field = 'mt-1 w-full rounded-lg font-body tracking-normal border border-white/15 bg-black/40 px-3 py-2 text-base text-lichen placeholder:text-lichen/30 focus:border-ember/50 focus:outline-none'

function ChapterNotes({ row, notes, onChange }) {
  const set = (k, v) => onChange({ ...notes, [k]: v })
  const who = [...row.present.entries()].sort((a, b) => b[1] - a[1])
  return (
    <div className="grid gap-4 px-3 pb-4 pt-2 lg:grid-cols-[1fr_16rem]">
      <div>
        <label className="font-display text-xs tracking-wide text-lichen/60">What happens
          <textarea value={notes.summary ?? ''} onChange={(e) => set('summary', e.target.value)} rows={3} maxLength={2000} className={field}
            placeholder="The chapter in a few lines…" />
        </label>
        <p className="mt-3 font-display text-xs tracking-wide text-lichen/60">In the rewrite</p>
        <div className="mt-1 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Verdict">
          {Object.entries(VERDICTS).map(([k, v]) => (
            <button key={k} type="button" role="radio" aria-checked={notes.verdict === k} onClick={() => set('verdict', notes.verdict === k ? '' : k)}
              className={`rounded-full border px-3 py-1 text-sm transition ${notes.verdict === k ? 'border-ember bg-ember text-[#1a1404]' : 'border-white/15 text-lichen/75 hover:border-white/40 hover:text-white'}`}>
              {v.mark} {v.label}
            </button>
          ))}
        </div>
        <label className="mt-3 block font-display text-xs tracking-wide text-lichen/60">The flow
          <textarea value={notes.note ?? ''} onChange={(e) => set('note', e.target.value)} rows={2} maxLength={2000} className={field}
            placeholder="Where it sits, what to fold in, what to let go…" />
        </label>
      </div>
      <div className="text-sm text-lichen/80">
        <p className="font-display text-xs tracking-wide text-lichen/60">On the page</p>
        <p className="mt-1 leading-relaxed">{who.length ? who.map(([id, n], j) => <span key={id}>{j ? ', ' : ''}<span className="text-white">{row.castName(id)}</span> <span className="text-lichen/50">{n}</span></span>) : 'Nobody named'}</p>
        <p className="mt-3 font-display text-xs tracking-wide text-lichen/60">Habits</p>
        <p className="mt-1">{HABITS.map(([p], h) => row.habits[h] ? `"${p}" ×${row.habits[h]}` : null).filter(Boolean).join(' · ') || 'None'}</p>
      </div>
    </div>
  )
}

export function Trimming({ chapters, bonds, kinds, avatar }) {
  const { trim, change, state } = useTrim(bonds)
  const [open, setOpen] = useState(null)
  const [filter, setFilter] = useState('')
  const [castView, setCastView] = useState('chart')
  const [report, setReport] = useState('')
  const fileRef = useRef(null)

  const cast = useMemo(() => {
    const list = castWith(bonds.tracker.originals).filter((c) => c.id !== 'robin')
    const have = new Set(list.map((c) => keyOf(c.name)))
    return [...list, ...PLANNED.filter(([n]) => !have.has(keyOf(n))).map(([n]) => ({ id: `planned-${keyOf(n)}`, name: n }))]
  }, [bonds.tracker.originals])
  const rows = useMemo(() => {
    const names = new Map(cast.map((c) => [c.id, c.name]))
    return chapters.map((c, i) => Object.assign(measure(c, i, cast), { castName: (id) => names.get(id) ?? id }))
  }, [chapters, cast])
  const flags = useMemo(() => findFlags(rows, cast, avatar), [rows, cast, avatar])
  const notesOf = (id) => trim.chapters?.[id] ?? {}
  const setNotes = (id, n) => change({ ...trim, chapters: { ...trim.chapters, [id]: n } })
  const pick = (id) => {
    setOpen(id); setFilter('')
    requestAnimationFrame(() => document.getElementById(`trim-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }
  const total = rows.reduce((n, r) => n + r.words, 0)
  const tally = Object.keys(VERDICTS).map((k) => [k, rows.filter((r) => notesOf(r.id).verdict === k)])
  const shown = filter === 'none' ? rows.filter((r) => !notesOf(r.id).verdict) : filter ? rows.filter((r) => notesOf(r.id).verdict === filter) : rows
  const acts = (trim.acts ?? []).filter((a) => Number.isFinite(a.from) && Number.isFinite(a.to))

  async function load(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const { next, report: r } = await readNotes(file, chapters, trim)
      change(next); setReport(r)
    } catch (err) { setReport(`Couldn't read that file: ${err.message}`) }
  }

  if (!rows.length) return <p className="mt-8 text-lg italic text-lichen/60">Nothing to trim yet: write a chapter first.</p>

  return (
    <div className="mt-6 space-y-8">
      <section className="rounded-2xl border border-white/10 bg-night/60 p-5 backdrop-blur-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl text-white">The shape of it</h2>
          <p className="font-display text-xs tracking-[0.25em] text-lichen/50">{rows.length} CHAPTERS · {total.toLocaleString()} WORDS · {state === 'saving' ? 'SAVING…' : 'SAVED'}</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-lichen/75">
          {Object.entries(KIND_COLOR).map(([k, c]) => (
            <span key={k} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: c }} />{kinds[k]?.label}</span>
          ))}
          <span className="text-lichen/45">Words per chapter. Click a bar to open its notes.</span>
        </div>
        <div className="mt-3"><LengthStrip rows={rows} acts={acts} picked={open} onPick={pick} kinds={kinds} /></div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-sm tracking-wide text-white">The voice</h3>
            <p className="text-sm text-lichen/55">Contractions per 1,000 words of narration (outside the quotes). Higher is warmer, lower is more formal.</p>
            <div className="mt-2"><LineStrip rows={rows} value={(r) => r.voice} label="Contractions per 1,000 words of narration" fmt={(v) => `${v.toFixed(1)} per 1,000 words`} onPick={pick} /></div>
          </div>
          <div>
            <h3 className="font-display text-sm tracking-wide text-white">Habits</h3>
            <p className="text-sm text-lichen/55">{HABITS.map(([p]) => `"${p}"`).join(', ')}, per 1,000 words.</p>
            <div className="mt-2"><LineStrip rows={rows} value={(r) => r.habitRate} label="Habit phrases per 1,000 words" fmt={(v) => `${v.toFixed(2)} per 1,000 words`} onPick={pick} /></div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-night/60 p-5 backdrop-blur-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl text-white">Who's on the page</h2>
          <div className="flex gap-1" role="tablist" aria-label="Cast view">
            {[['chart', 'Chart'], ['table', 'Table']].map(([v, label]) => (
              <button key={v} type="button" role="tab" aria-selected={castView === v} onClick={() => setCastView(v)}
                className={`rounded-full px-3 py-1 font-display text-xs tracking-wide ${castView === v ? 'bg-sky-200/20 text-white' : 'text-lichen/60 hover:text-lichen'}`}>{label}</button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-sm text-lichen/55">Each row is a person, each column a chapter, in order of first appearance. {avatar} is left out: she's in all of them.</p>
        <div className="mt-3">{castView === 'table' ? <CastTable rows={rows} cast={cast} /> : <Presence rows={rows} cast={cast} acts={acts} onPick={pick} />}</div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-night/60 p-5 backdrop-blur-sm">
        <h2 className="font-display text-2xl text-white">What the numbers notice</h2>
        {flags.length === 0 ? <p className="mt-2 text-lichen/60">Nothing stands out.</p> : (
          <ul className="mt-3 space-y-1.5">
            {flags.map((f, j) => (
              <li key={j} className="flex gap-3 text-base text-lichen/85">
                <span className="w-16 shrink-0 pt-0.5 font-display text-[0.65rem] tracking-[0.2em] text-lichen/45">{{ flow: 'FLOW', voice: 'VOICE', habit: 'HABIT', cast: 'CAST', format: 'FORMAT' }[f.type]}</span>
                <span>{f.text}{' '}
                  {f.at.map((i) => <button key={i} type="button" onClick={() => pick(rows[i].id)} className="ml-1 text-sm text-ember/80 underline decoration-ember/30 hover:text-ember">#{i}</button>)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-white/10 bg-night/60 p-5 backdrop-blur-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl text-white">The plan</h2>
          <div className="flex gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-white/15 px-3 py-1 text-sm text-lichen/80 hover:border-white/40 hover:text-white">Bring in notes…</button>
            <button type="button" onClick={() => exportNotes(trim, chapters)} className="rounded-full border border-white/15 px-3 py-1 text-sm text-lichen/80 hover:border-white/40 hover:text-white">Save a copy</button>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={load} className="hidden" aria-label="Notes file" />
          </div>
        </div>
        {report && <p className="mt-2 rounded-lg bg-white/5 px-3 py-2 text-sm text-lichen/80">{report}</p>}
        <textarea value={trim.plan ?? ''} onChange={(e) => change({ ...trim, plan: e.target.value })} rows={6} maxLength={12000}
          placeholder="What the rewrite is for: what moves, what merges, what the book should feel like…" className={field} aria-label="The plan for the rewrite" />
        {acts.length > 0 && (
          <ol className="mt-4 space-y-2">
            {acts.map((a, j) => {
              const inside = rows.slice(Math.max(0, a.from), a.to + 1)
              return (
                <li key={j} className="grid gap-x-4 sm:grid-cols-[14rem_1fr]">
                  <p><span className="font-display text-white">{j + 1}. {a.name}</span><br />
                    <span className="text-sm text-lichen/55">#{a.from}–{a.to} · {inside.length} chapters · {kilo(inside.reduce((n, r) => n + r.words, 0))} words</span></p>
                  <p className="text-base text-lichen/80">{a.note}</p>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setFilter('')} aria-pressed={!filter}
            className={`rounded-full px-3 py-1 text-sm ${!filter ? 'bg-sky-200/20 text-white' : 'text-lichen/60 hover:text-lichen'}`}>All {rows.length}</button>
          {tally.map(([k, list]) => list.length > 0 && (
            <button key={k} type="button" onClick={() => setFilter(filter === k ? '' : k)} aria-pressed={filter === k}
              className={`rounded-full px-3 py-1 text-sm ${filter === k ? 'bg-sky-200/20 text-white' : 'text-lichen/60 hover:text-lichen'}`}>
              {VERDICTS[k].mark} {VERDICTS[k].label} {list.length} <span className="text-lichen/40">· {kilo(list.reduce((n, r) => n + r.words, 0))}</span>
            </button>
          ))}
          {rows.some((r) => !notesOf(r.id).verdict) && (
            <button type="button" onClick={() => setFilter(filter === 'none' ? '' : 'none')} aria-pressed={filter === 'none'}
              className={`rounded-full px-3 py-1 text-sm ${filter === 'none' ? 'bg-sky-200/20 text-white' : 'text-lichen/60 hover:text-lichen'}`}>Undecided {rows.filter((r) => !notesOf(r.id).verdict).length}</button>
          )}
        </div>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-white/10 bg-night/60">
          <table className="w-full min-w-[46rem] text-left">
            <thead className="font-display text-xs tracking-wide text-lichen/55">
              <tr>
                <th className="px-3 py-2">#</th><th className="px-3 py-2">Chapter</th>
                <th className="px-3 py-2 text-right">Words</th><th className="px-3 py-2 text-right">Scenes</th>
                <th className="px-3 py-2 text-right" title="Share of words spoken aloud">Talk</th>
                <th className="px-3 py-2 text-right" title="Contractions per 1,000 words of narration">Voice</th>
                <th className="px-3 py-2 text-right" title="Habit phrases per 1,000 words">Habits</th>
                <th className="px-3 py-2 text-right" title="People named">Cast</th>
                <th className="px-3 py-2">Plan</th>
              </tr>
            </thead>
            {shown.map((r) => {
              const n = notesOf(r.id), isOpen = open === r.id
              return (
                <tbody key={r.id} id={`trim-${r.id}`} className={`border-t border-white/5 ${isOpen ? 'bg-white/[0.04]' : ''}`}>
                  <tr onClick={() => setOpen(isOpen ? null : r.id)} className="cursor-pointer text-lichen/85 hover:bg-white/[0.03]">
                    <td className="px-3 py-2 align-top text-sm tabular-nums text-lichen/45">{r.i}</td>
                    <td className="px-3 py-2 align-top">
                      <button type="button" aria-expanded={isOpen} className="text-left">
                        <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: KIND_COLOR[r.kind] }} aria-label={kinds[r.kind]?.label} />
                        <span className="text-white">{r.title}</span>
                      </button>
                      {n.summary && !isOpen && <p className="mt-0.5 line-clamp-1 text-sm text-lichen/55">{n.summary}</p>}
                    </td>
                    <td className="px-3 py-2 text-right align-top tabular-nums">{r.words.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right align-top tabular-nums">{r.scenes}</td>
                    <td className="px-3 py-2 text-right align-top tabular-nums">{Math.round(r.talk * 100)}%</td>
                    <td className="px-3 py-2 text-right align-top tabular-nums">{r.voice.toFixed(1)}</td>
                    <td className="px-3 py-2 text-right align-top tabular-nums">{r.habitRate.toFixed(1)}</td>
                    <td className="px-3 py-2 text-right align-top tabular-nums">{r.present.size}</td>
                    <td className="whitespace-nowrap px-3 py-2 align-top text-sm">{n.verdict ? `${VERDICTS[n.verdict].mark} ${VERDICTS[n.verdict].label}` : <span className="text-lichen/35">—</span>}</td>
                  </tr>
                  {isOpen && <tr><td colSpan={9}><ChapterNotes row={r} notes={n} onChange={(next) => setNotes(r.id, next)} /></td></tr>}
                </tbody>
              )
            })}
          </table>
        </div>
      </section>
    </div>
  )
}
