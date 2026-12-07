import { useEffect, useMemo, useState } from 'react'
import { CHAPTERS, CREATED, GROUP_TABS, asAvatar, chapterLabel, draftIndex, draftsToScripts, inDraft, isCreated, loadScript, onlyPresent, parseCreated, textPage, versions, wikiUrl } from './awakening'
import DRAFTS from '../ideas/ales-awakening-supports.md?raw'

// Scripts of my own sit in a tab of their own, after the game's
const MY = 'Created'
const TABS = [...CHAPTERS.map(([g]) => g), MY]
const SCRIPT_KINDS = { paralogue: { label: 'Paralogue', mark: '✦' }, support: { label: 'Support', mark: '♥' }, lines: { label: 'Added lines', mark: '✎' } }
// Which group (Main story, Paralogues... or mine) a page is in
const groupOf = (page) => (isCreated(page) ? MY : CHAPTERS.find(([, list]) => list.some(([, p]) => p === page))?.[0])

// The game's script for the chapter I'm writing (or a DLC chapter, or a character's support conversations), read live
// from the Fire Emblem Wiki, beside my draft. Each part can be ticked off once my version covers it, so nothing in the
// pacing gets missed. Scenes the game tells several ways (Chrom's proposal, Lucina's judgement...) show the version
// that happens in my story, from my bonds (world); the others fold away, a tap from being read.

const MINE = 'grove-story-mine'
const recallMine = () => { try { return localStorage.getItem(MINE) !== 'all' } catch { return true } }

export function ScriptPanel({ chapter, api, avatar, world, scripts, onClose }) {
  const page = chapter.script_page ?? ''
  const [got, setGot] = useState({ page: null, sections: null, error: '' })
  const [asAle, setAsAle] = useState(true)
  const [mine, setMine] = useState(recallMine)
  const [opened, setOpened] = useState(() => new Set()) // versions not in my story that I've unfolded
  // The tab I'm browsing: the followed page's own group, until I pick another (and again when the page changes)
  const [browsing, setBrowsing] = useState({ page: null, group: null })
  const group = (browsing.page === page && browsing.group) || groupOf(page) || CHAPTERS[0][0]
  const mineList = scripts.scripts.filter((x) => x.kind !== 'lines').map((x) => [`${SCRIPT_KINDS[x.kind].mark} ${x.title || 'Untitled'}`, CREATED + x.id])
  const groupList = group === MY ? mineList : CHAPTERS.find(([g]) => g === group)?.[1] ?? []
  const own = isCreated(page) ? scripts.scripts.find((x) => CREATED + x.id === page) : null
  const pageLabel = (p) => (isCreated(p) ? (scripts.scripts.find((x) => CREATED + x.id === p)?.title || 'a script of your own') : chapterLabel(p))
  const [editing, setEditing] = useState(null) // a script of mine being written: { id?, kind, title, body, game_page }
  useEffect(() => {
    if (!page || isCreated(page)) return
    let live = true
    loadScript(page).then(
      (sections) => { if (live) setGot({ page, sections, error: '' }) },
      (e) => { if (live) setGot({ page, sections: null, error: e.message || 'The wiki couldn\'t be reached.' }) },
    )
    return () => { live = false }
  }, [page])

  // The game's script (or mine), and after it any lines I've added to this chapter
  const added = useMemo(() => (isCreated(page) ? [] : scripts.scripts.filter((x) => x.kind === 'lines' && x.game_page && x.game_page === page)), [page, scripts.scripts])
  const sections = useMemo(() => {
    const base = isCreated(page) ? (own ? parseCreated(own.body) : null) : got.page === page ? got.sections : null
    return base && [...base, ...added.flatMap((x) => [
      { level: 2, title: `✎ ${x.title || 'Added lines'}`, key: `added:${x.id}`, lines: [] },
      ...parseCreated(x.body).map((sec) => ({ ...sec, level: Math.min(5, sec.level + 1), key: `added:${x.id} › ${sec.key}` })),
    ])]
  }, [page, own, got, added])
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
          {TABS.map((g) => (
            <button key={g} type="button" role="tab" aria-selected={g === group} onClick={() => setBrowsing({ page, group: g })}
              className={`rounded-full px-2.5 py-0.5 font-display text-xs tracking-wide transition ${g === group ? 'bg-sky-200/20 text-white' : 'text-lichen/55 hover:text-lichen'}`}>
              {GROUP_TABS[g] ?? g}{groupOf(page) === g && g !== group ? ' •' : ''}
            </button>
          ))}
        </div>
        <select value={groupOf(page) === group ? page : ''} onChange={(e) => choose(e.target.value)} aria-label={`Which part of the game this follows: ${GROUP_TABS[group] ?? group}`}
          className="mt-2 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-sky-200/50 focus:outline-none">
          <option value="">{page && groupOf(page) !== group ? `Following ${pageLabel(page)}: pick here to change it`
            : group === MY ? (mineList.length ? 'Which of your scripts does this follow?' : 'No scripts of your own yet')
            : chapter.kind === 'canon' ? 'Which chapter does this follow?' : 'Where in the game does this fit?'}</option>
          {groupList.map(([label, p]) => <option key={p} value={p}>{label.replace(/^Supports: Robin/, `Supports: ${avatar} (Robin)`)}</option>)}
        </select>
        {group === MY && <MyScripts scripts={scripts} page={page} onWrite={setEditing} />}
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
            {own ? <button type="button" onClick={() => setEditing({ ...own })} className="ml-auto underline hover:text-lichen">Edit this script</button>
              : !isCreated(page) && <a href={wikiUrl(textPage(page))} target="_blank" rel="noreferrer" className="ml-auto underline hover:text-lichen">On the wiki ↗</a>}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {editing && <ScriptEditor script={editing} scripts={scripts} onClose={() => setEditing(null)}
          onSaved={(id, kind) => { setEditing(null); if (!page && kind !== 'lines') choose(CREATED + id) }} />}
        {!editing && (<>
        {!page && <p className="text-lg italic text-lichen/55">Pick the game chapter this {chapter.kind === 'canon' ? 'chapter follows' : 'scene sits in'} (or a DLC chapter, or someone's support conversations), and it will open here to write beside.</p>}
        {page && !sections && !got.error && !isCreated(page) && <p className="text-lg italic text-lichen/55">Fetching {chapterLabel(page)} from the wiki…</p>}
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
        {sections && !isCreated(page) && <p className="mt-4 text-sm italic text-lichen/40">From the Fire Emblem Wiki (fireemblemwiki.org), read live and never saved here.{added.length > 0 && ' The parts marked ✎ are lines of your own.'}</p>}
        {isCreated(page) && !own && <p className="text-lg italic text-lichen/55">This script of yours isn't here anymore. Pick another, or write a new one.</p>}
        </>)}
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

// The Created tab's tools: write a script of my own, bring in the support drafts, and the lines I've added to the
// game's chapters (they show at the end of the chapter they're added to)
function MyScripts({ scripts, page, onWrite }) {
  const drafts = draftsToScripts(DRAFTS).filter((d) => !scripts.scripts.some((x) => x.title === d.title))
  const lines = scripts.scripts.filter((x) => x.kind === 'lines')
  return (
    <div className="mt-2 space-y-2 text-sm">
      {scripts.error && <p className="rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{scripts.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onWrite({ kind: 'support', title: '', body: '', game_page: '' })}
          className="rounded-full border border-sky-200/40 px-3 py-1 font-display tracking-wide text-sky-100 hover:bg-sky-200/10">+ Write a script</button>
        {drafts.length > 0 && (
          <button type="button" onClick={() => scripts.save(drafts)} title={drafts.map((d) => d.title).join(', ')}
            className="rounded-full border border-[#f9a8d4]/40 px-3 py-1 font-display tracking-wide text-[#f9a8d4] hover:bg-[#f9a8d4]/10">
            Bring in {drafts.length} support {drafts.length === 1 ? 'draft' : 'drafts'}
          </button>
        )}
      </div>
      {lines.length > 0 && (
        <div>
          <p className="font-display text-[0.65rem] tracking-[0.25em] text-lichen/45">LINES ADDED TO THE GAME'S CHAPTERS</p>
          <ul className="mt-1 space-y-0.5">
            {lines.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => onWrite({ ...x })} className={`text-left hover:underline ${x.game_page === page ? 'text-white' : 'text-lichen/75'}`}>
                  ✎ {x.title || 'Untitled'} <span className="text-lichen/45">· {x.game_page ? chapterLabel(x.game_page) : 'no chapter yet'}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// Writing a script of my own, in the panel
function ScriptEditor({ script, scripts, onClose, onSaved }) {
  const [draft, setDraft] = useState(script)
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const field = 'mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-base text-lichen focus:border-sky-200/50 focus:outline-none'
  async function keep() {
    setBusy(true)
    const id = await scripts.save(draft)
    setBusy(false)
    if (id) onSaved(id, draft.kind)
  }
  async function letGo() {
    if (!window.confirm(`Let "${draft.title || 'this script'}" go? Its words can't be brought back.`)) return
    if (await scripts.remove(draft.id)) onClose()
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {Object.entries(SCRIPT_KINDS).map(([k, v]) => (
          <button key={k} type="button" onClick={() => set('kind', k)} aria-pressed={draft.kind === k}
            className={`rounded-full px-3 py-1 font-display text-xs tracking-wide ${draft.kind === k ? 'bg-sky-200/25 text-white' : 'text-lichen/60 hover:text-lichen'}`}>{v.mark} {v.label}</button>
        ))}
      </div>
      <input value={draft.title} onChange={(e) => set('title', e.target.value)} maxLength={160} aria-label="Title"
        placeholder={draft.kind === 'support' ? 'Who: Donnel ♥ Say\'ri' : draft.kind === 'paralogue' ? 'Orso\'s paralogue: …' : 'Orso in the arena'} className={field} />
      {draft.kind === 'lines' && (
        <label className="block font-display text-xs tracking-wide text-lichen/60">Added to
          <select value={draft.game_page} onChange={(e) => set('game_page', e.target.value)} className={field}>
            <option value="">Choose the game's chapter…</option>
            {CHAPTERS.filter(([g]) => g !== 'Support conversations').map(([g, list]) => (
              <optgroup key={g} label={g}>{list.map(([label, p]) => <option key={p} value={p}>{label}</option>)}</optgroup>
            ))}
          </select>
        </label>
      )}
      <textarea value={draft.body} onChange={(e) => set('body', e.target.value)} maxLength={60000} rows={16} aria-label="Script"
        placeholder={'## C\n**Orso:** Ha! A wager, then?\n**Kjelle:** No wagers.\n*(She lowers her lance.)*\n\n## B\n…'}
        className={`${field} resize-y font-mono text-sm leading-relaxed`} />
      <p className="text-xs italic text-lichen/45">"## Part" starts a part (a rank, a scene, a turn); "**Name:** words" is a line; anything else is a note.</p>
      <div className="flex items-center gap-3">
        <button type="button" onClick={keep} disabled={busy}
          className="rounded-full bg-sky-200/80 px-4 py-1.5 font-display text-sm font-bold tracking-wide text-[#0b1020] hover:bg-sky-100 disabled:opacity-50">{draft.id ? 'Save' : 'Keep it'}</button>
        <button type="button" onClick={onClose} className="text-sm text-lichen/60 hover:text-lichen">Cancel</button>
        {draft.id && <button type="button" onClick={letGo} className="ml-auto text-sm text-lichen/45 hover:text-red-300">Let it go</button>}
      </div>
    </div>
  )
}
