import { useEffect, useState } from 'react'
import { CHAPTERS, asAvatar, chapterLabel, loadScript, wikiUrl } from './awakening'

// The game's script for the chapter I'm writing, read live from the Fire Emblem Wiki, beside my draft. Each part
// of it can be ticked off once my version covers it, so nothing in the pacing gets missed.
export function ScriptPanel({ chapter, api, avatar, onClose }) {
  const page = chapter.script_page ?? ''
  const [got, setGot] = useState({ page: null, sections: null, error: '' })
  const [asAle, setAsAle] = useState(true)
  useEffect(() => {
    if (!page) return
    let live = true
    loadScript(page).then(
      (sections) => { if (live) setGot({ page, sections, error: '' }) },
      (e) => { if (live) setGot({ page, sections: null, error: e.message || 'The wiki couldn\'t be reached.' }) },
    )
    return () => { live = false }
  }, [page])

  const beats = Array.isArray(chapter.beats) ? chapter.beats : []
  const toggle = (key) => api.update(chapter.id, { beats: beats.includes(key) ? beats.filter((k) => k !== key) : [...beats, key] })
  const choose = (p) => {
    if (p === page) return
    if (beats.length && !window.confirm('Follow a different game chapter? The parts you\'ve ticked off will be cleared.')) return
    api.update(chapter.id, { script_page: p || null, beats: [] })
  }
  const text = (s) => asAvatar(s, asAle ? avatar : null)
  const sections = got.page === page ? got.sections : null
  const done = sections ? sections.filter((s) => beats.includes(s.key)).length : 0

  // Top-level parts (Opening, In battle, Ending) with their smaller parts inside
  const groups = []
  for (const s of sections ?? []) {
    if (s.level <= 2 || !groups.length) groups.push({ head: s, parts: [] })
    else groups[groups.length - 1].parts.push(s)
  }

  return (
    <aside className="script-panel flex max-h-[85vh] flex-col rounded-2xl border border-sky-200/15 bg-night/80 backdrop-blur-sm lg:sticky lg:top-6">
      <div className="border-b border-white/10 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-xs tracking-[0.3em] text-sky-200/70">THE GAME'S SCRIPT</p>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close the script">×</button>
        </div>
        <select value={page} onChange={(e) => choose(e.target.value)} aria-label="Which game chapter this follows"
          className="mt-3 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-sky-200/50 focus:outline-none">
          <option value="">{chapter.kind === 'canon' ? 'Which chapter does this follow?' : 'Where in the game does this fit?'}</option>
          {CHAPTERS.map(([group, list]) => (
            <optgroup key={group} label={group}>
              {list.map(([label, p]) => <option key={p} value={p}>{label}</option>)}
            </optgroup>
          ))}
        </select>
        {page && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-display text-xs tracking-wide text-lichen/55">
            {sections && <span>{done} of {sections.length} parts covered</span>}
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={asAle} onChange={(e) => setAsAle(e.target.checked)} className="h-3.5 w-3.5 accent-sky-300" /> Call Robin {avatar}
            </label>
            <a href={wikiUrl(`${page}/Script`)} target="_blank" rel="noreferrer" className="ml-auto underline hover:text-lichen">On the wiki ↗</a>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {!page && <p className="text-lg italic text-lichen/55">Pick the game chapter this {chapter.kind === 'canon' ? 'chapter follows' : 'scene sits in'}, and its script will open here to write beside.</p>}
        {page && !sections && !got.error && <p className="text-lg italic text-lichen/55">Fetching {chapterLabel(page)} from the wiki…</p>}
        {page && got.page === page && got.error && <p className="rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{got.error}</p>}
        {groups.map(({ head, parts }) => (
          <details key={head.key} open={head.title !== 'In battle'} className="script-part mb-3">
            <summary className="flex cursor-pointer items-center gap-2 py-1 font-display text-base font-bold text-white">
              <Beat on={beats.includes(head.key)} onToggle={() => toggle(head.key)} label={head.title} />
              {head.title}
            </summary>
            <Lines lines={head.lines} text={text} />
            {parts.map((s) => (
              <div key={s.key} className="mt-3" style={{ paddingLeft: `${(s.level - 3) * 0.75}rem` }}>
                <p className="flex items-center gap-2 font-display text-sm text-sky-100/80">
                  <Beat on={beats.includes(s.key)} onToggle={() => toggle(s.key)} label={s.title} />
                  {s.title}
                </p>
                <Lines lines={s.lines} text={text} />
              </div>
            ))}
          </details>
        ))}
        {sections && <p className="mt-4 text-sm italic text-lichen/40">Script from the Fire Emblem Wiki (fireemblemwiki.org), read live and never saved here.</p>}
      </div>
    </aside>
  )
}

function Beat({ on, onToggle, label }) {
  return (
    <input type="checkbox" checked={on} aria-label={`I've covered "${label}"`} title="Covered in my version"
      onClick={(e) => e.stopPropagation()} onChange={onToggle} className="h-4 w-4 shrink-0 accent-emerald-400" />
  )
}

function Lines({ lines, text }) {
  if (!lines.length) return null
  return (
    <div className="mt-1 space-y-1.5 text-base leading-snug">
      {lines.map((l, i) => ('who' in l
        ? <p key={i}><span className="font-bold text-ember/90">{text(l.who) || '???'}:</span> <span className="text-lichen/85">{text(l.says)}</span></p>
        : <p key={i} className={l.choice ? 'pt-2 font-display text-sm font-bold tracking-wide text-sky-200/85' : 'italic text-lichen/50'}>{text(l.note)}</p>))}
    </div>
  )
}
