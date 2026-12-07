import { useEffect, useMemo, useState } from 'react'
import { CHAPTERS, GROUP_TABS, asAvatar, chapterLabel, draftIndex, inDraft, loadScript, onlyPresent, textPage, versions, wikiUrl } from './awakening'

// Which group (Main story, Paralogues...) a wiki page is in
const groupOf = (page) => CHAPTERS.find(([, list]) => list.some(([, p]) => p === page))?.[0]

// The game's script for the chapter I'm writing (or a DLC chapter, or a character's support conversations), read live
// from the Fire Emblem Wiki, beside my draft. Each part can be ticked off once my version covers it, so nothing in the
// pacing gets missed. Scenes the game tells several ways (Chrom's proposal, Lucina's judgement...) show the version
// that happens in my story, from my bonds (world); the others fold away, a tap from being read.

const MINE = 'grove-story-mine'
const recallMine = () => { try { return localStorage.getItem(MINE) !== 'all' } catch { return true } }

export function ScriptPanel({ chapter, api, avatar, world, onClose }) {
  const page = chapter.script_page ?? ''
  const [got, setGot] = useState({ page: null, sections: null, error: '' })
  const [asAle, setAsAle] = useState(true)
  const [mine, setMine] = useState(recallMine)
  const [opened, setOpened] = useState(() => new Set()) // versions not in my story that I've unfolded
  // The tab I'm browsing: the followed page's own group, until I pick another (and again when the page changes)
  const [browsing, setBrowsing] = useState({ page: null, group: null })
  const group = (browsing.page === page && browsing.group) || groupOf(page) || CHAPTERS[0][0]
  const groupList = CHAPTERS.find(([g]) => g === group)?.[1] ?? []
  useEffect(() => {
    if (!page) return
    let live = true
    loadScript(page).then(
      (sections) => { if (live) setGot({ page, sections, error: '' }) },
      (e) => { if (live) setGot({ page, sections: null, error: e.message || 'The wiki couldn\'t be reached.' }) },
    )
    return () => { live = false }
  }, [page])

  const sections = got.page === page ? got.sections : null
  const fate = useMemo(() => (sections ? versions(sections, world) : new Map()), [sections, world])
  const beats = Array.isArray(chapter.beats) ? chapter.beats : []
  const toggle = (key) => api.update(chapter.id, { beats: beats.includes(key) ? beats.filter((k) => k !== key) : [...beats, key] })
  const choose = (p) => {
    if (p === page) return
    if (beats.length && !window.confirm('Follow a different part of the game? The parts you\'ve ticked off will be cleared.')) return
    api.update(chapter.id, { script_page: p || null, beats: [] })
  }
  const showMine = (on) => { setMine(on); try { localStorage.setItem(MINE, on ? 'mine' : 'all') } catch { /* storage blocked */ } }
  const unfold = (key) => setOpened((o) => new Set(o).add(key))
  const text = (s) => asAvatar(s, asAle ? avatar : null)

  // Lines my draft already says (in my own words or the game's): 2 written, 1 partly, 0 not yet. Follows the saved
  // draft, so it catches up a moment after I stop typing.
  const index = useMemo(() => draftIndex(chapter.body), [chapter.body])
  const written = (says) => {
    const share = inDraft(says, index, { avatar, female: world.female })
    if (share >= 0.8) return 2
    return share >= 0.5 && says.split(/\s+/).length >= 8 ? 1 : 0
  }

  // In "my story" mode, a version that isn't mine shows as one folded line (its parts inside it fold with it)
  const notMine = (s) => mine && fate.get(s.key) === false
  const parentKey = (key) => key.split(' › ').slice(0, -1).join(' › ')
  const insideFolded = (s) => {
    for (let k = parentKey(s.key); k; k = parentKey(k)) if (fate.get(k) === false && !opened.has(k)) return true
    return false
  }
  const counted = (sections ?? []).filter((s) => !notMine(s))
  const done = counted.filter((s) => beats.includes(s.key)).length

  // Top-level parts (Opening, In battle, Ending; or each partner, in supports) with their smaller parts inside
  const groups = []
  for (const s of sections ?? []) {
    if (s.level <= 2 || !groups.length) groups.push({ head: s, parts: [] })
    else groups[groups.length - 1].parts.push(s)
  }
  const supports = page.includes('/Supports')
  const lines = (s) => (mine ? onlyPresent(s, world) : null) ?? s.lines

  return (
    <aside className="script-panel flex max-h-[85vh] flex-col rounded-2xl border border-sky-200/15 bg-night/80 backdrop-blur-sm lg:sticky lg:top-6">
      <div className="border-b border-white/10 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-xs tracking-[0.3em] text-sky-200/70">THE GAME'S SCRIPT</p>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close the script">×</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1" role="tablist" aria-label="Part of the game">
          {CHAPTERS.map(([g]) => (
            <button key={g} type="button" role="tab" aria-selected={g === group} onClick={() => setBrowsing({ page, group: g })}
              className={`rounded-full px-2.5 py-0.5 font-display text-xs tracking-wide transition ${g === group ? 'bg-sky-200/20 text-white' : 'text-lichen/55 hover:text-lichen'}`}>
              {GROUP_TABS[g] ?? g}{groupOf(page) === g && g !== group ? ' •' : ''}
            </button>
          ))}
        </div>
        <select value={groupOf(page) === group ? page : ''} onChange={(e) => choose(e.target.value)} aria-label={`Which part of the game this follows: ${GROUP_TABS[group] ?? group}`}
          className="mt-2 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-sky-200/50 focus:outline-none">
          <option value="">{page && groupOf(page) !== group ? `Following ${chapterLabel(page)}: pick here to change it`
            : chapter.kind === 'canon' ? 'Which chapter does this follow?' : 'Where in the game does this fit?'}</option>
          {groupList.map(([label, p]) => <option key={p} value={p}>{label.replace(/^Supports: Robin/, `Supports: ${avatar} (Robin)`)}</option>)}
        </select>
        {page && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-display text-xs tracking-wide text-lichen/55">
            {sections && <span>{done} of {counted.length} parts covered</span>}
            <label className="flex items-center gap-1.5" title="Scenes the game tells several ways show the version from your bonds">
              <input type="checkbox" checked={mine} onChange={(e) => showMine(e.target.checked)} className="h-3.5 w-3.5 accent-sky-300" /> Only my story's versions
            </label>
            <span className="flex items-center gap-1.5" title="Lines your draft already says, in the game's words or close to them (it checks what's saved)">
              <span className="h-3 w-1 rounded-full bg-emerald-400/80" aria-hidden="true" /> Written
            </span>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={asAle} onChange={(e) => setAsAle(e.target.checked)} className="h-3.5 w-3.5 accent-sky-300" /> Call Robin {avatar}
            </label>
            <a href={wikiUrl(textPage(page))} target="_blank" rel="noreferrer" className="ml-auto underline hover:text-lichen">On the wiki ↗</a>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {!page && <p className="text-lg italic text-lichen/55">Pick the game chapter this {chapter.kind === 'canon' ? 'chapter follows' : 'scene sits in'} (or a DLC chapter, or someone's support conversations), and it will open here to write beside.</p>}
        {page && !sections && !got.error && <p className="text-lg italic text-lichen/55">Fetching {chapterLabel(page)} from the wiki…</p>}
        {page && got.page === page && got.error && <p className="rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{got.error}</p>}
        {groups.map(({ head, parts }) => (notMine(head) && !opened.has(head.key)
          ? <Folded key={head.key} title={head.title} onOpen={() => unfold(head.key)} />
          : (
            <details key={head.key} open={!supports} className={`script-part mb-3 ${notMine(head) ? 'opacity-60' : ''}`}>
              <summary className="flex cursor-pointer items-center gap-2 py-1 font-display text-base font-bold text-white">
                <Beat on={beats.includes(head.key)} onToggle={() => toggle(head.key)} label={head.title} />
                {head.title}
                {fate.get(head.key) === true && <Yours />}
              </summary>
              <Lines lines={lines(head)} text={text} written={written} />
              {parts.filter((s) => !(mine && insideFolded(s))).map((s) => (
                <div key={s.key} className={`mt-3 ${notMine(s) && opened.has(s.key) ? 'opacity-60' : ''}`} style={{ paddingLeft: `${(s.level - 3) * 0.75}rem` }}>
                  {notMine(s) && !opened.has(s.key) ? <Folded title={s.title} onOpen={() => unfold(s.key)} /> : (
                    <>
                      <p className="flex items-center gap-2 font-display text-sm text-sky-100/80">
                        <Beat on={beats.includes(s.key)} onToggle={() => toggle(s.key)} label={s.title} />
                        {s.title}
                        {fate.get(s.key) === true && <Yours />}
                      </p>
                      <Lines lines={lines(s)} text={text} written={written} />
                      {mine && onlyPresent(s, world)?.length === 0 && s.lines.length > 0 && (
                        <p className="mt-1 italic text-lichen/45">Whoever speaks here in your story has no line of their own in this list, so none of these are said.</p>
                      )}
                    </>
                  )}
                </div>
              ))}
            </details>
          )))}
        {sections && <p className="mt-4 text-sm italic text-lichen/40">From the Fire Emblem Wiki (fireemblemwiki.org), read live and never saved here.</p>}
      </div>
    </aside>
  )
}

const Yours = () => <span className="rounded-full bg-ember/15 px-2 py-0.5 font-display text-[0.65rem] tracking-[0.15em] text-ember">YOUR STORY</span>

function Folded({ title, onOpen }) {
  return (
    <button type="button" onClick={onOpen} className="mb-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-white/10 px-3 py-1.5 text-left font-display text-xs tracking-wide text-lichen/40 transition hover:border-white/25 hover:text-lichen/70">
      <span aria-hidden="true">▸</span> Not in your story: {title}
    </button>
  )
}

function Beat({ on, onToggle, label }) {
  return (
    <input type="checkbox" checked={on} aria-label={`I've covered "${label}"`} title="Covered in my version"
      onClick={(e) => e.stopPropagation()} onChange={onToggle} className="h-4 w-4 shrink-0 accent-emerald-400" />
  )
}

// A line my draft has gets a green bar and wash (a faint bar when it's only partly there)
const MARK = [
  'border-transparent',
  'border-emerald-400/35',
  'rounded-r border-emerald-400/80 bg-emerald-400/10',
]
const MARK_TITLE = [undefined, 'Partly in your draft', 'In your draft']

function Lines({ lines, text, written }) {
  if (!lines.length) return null
  return (
    <div className="mt-1 space-y-1.5 text-base leading-snug">
      {lines.map((l, i) => ('who' in l
        ? <p key={i} className={`-ml-2 border-l-2 py-0.5 pl-2 ${MARK[written(l.says)]}`} title={MARK_TITLE[written(l.says)]}><span className="font-bold text-ember/90">{text(l.who) || '???'}:</span> <span className="text-lichen/85">{text(l.says)}</span></p>
        : <p key={i} className={l.choice ? 'pt-2 font-display text-sm font-bold tracking-wide text-sky-200/85' : 'italic text-lichen/50'}>{text(l.note)}</p>))}
    </div>
  )
}
