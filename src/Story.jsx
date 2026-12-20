import { useCallback, useEffect, useRef, useState } from 'react'
import { Bonds } from './Bonds'
import { Sealed } from './Notes'
import { Roster } from './Roster'
import { ScriptPanel } from './ScriptPanel'
import { Supports } from './Supports'
import { Trimming } from './Trimming'
import { StoryNotes } from './StoryNotes'
import { useBonds, useShare, useStory, useStoryNotes, useStoryScripts } from './storyStore'
import { KINDS, ONESHOTS, STORY } from './storyInfo'
import { Reading } from './StoryReading'

// A writing desk in the Starfall Well: a retelling of Fire Emblem Awakening as Ale lived it. Chapters either follow
// the game ('canon', with my own take on the dialogue) or are scenes of my own in the gaps between ('extra').
// Everything saves as I type, and lives in the Grove's database so I can pick it up on any device. Oneshots (what-ifs
// outside the story) have a tab of their own, and are private: they're never on the shared link.

const words = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0)
const recall = (key) => { try { return localStorage.getItem(`grove-story-${key}`) } catch { return null } }
const remember = (key, value) => { try { localStorage.setItem(`grove-story-${key}`, value) } catch { /* storage blocked */ } }

// What the script needs to know about my story: who is paired with whom, and which Robin (from the portrait picked in
// the bonds: Ale's own and the female one are female Robin, 'm' the male one)
function storyWorld(pairs) {
  let robin
  try { robin = JSON.parse(localStorage.getItem('grove-portrait-variants') || '{}').robin } catch { robin = undefined }
  return { partner: (x) => pairs.find((p) => p.includes(x))?.find((y) => y !== x) ?? null, female: robin !== 'm' }
}

export function StoryPage({ session }) {
  const bonds = useBonds(session, STORY.id, STORY.bonds)
  const world = storyWorld(bonds.pairs)
  const api = useStory(session, STORY.id)
  const notes = useStoryNotes(session, STORY.id)
  const scripts = useStoryScripts(session, STORY.id)
  const sharing = useShare(session, STORY.id)
  const [picked, setPicked] = useState(() => recall('chapter'))
  const [reading, setReading] = useState(false)
  const [tab, setTab] = useState(() => (['oneshots', 'bonds', 'supports', 'notes', 'trim'].includes(recall('tab')) ? recall('tab') : 'pages'))
  const [scriptOpen, setScriptOpen] = useState(() => recall('script') === 'open')
  // the story's chapters (from the game, and scenes of my own), apart from the oneshots; each moves and is
  // replaced in among its own
  const chapters = api.chapters.filter((c) => c.kind !== 'oneshot')
  const oneshots = api.chapters.filter((c) => c.kind === 'oneshot')
  const pagesApi = { ...api, move: (id, dir) => api.move(id, dir, chapters), replaceAll: (f, r, open) => api.replaceAll(f, r, open, chapters) }
  const index = Math.max(0, chapters.findIndex((c) => c.id === picked))
  const current = chapters[index]
  const pick = (id) => { setPicked(id); remember('chapter', id) }
  const showTab = (t) => { setTab(t); remember('tab', t) }
  const [noteView, setNoteView] = useState(() => (recall('notes') === 'roster' ? 'roster' : 'board'))
  const showNotes = (v) => { setNoteView(v); remember('notes', v) }
  const showScript = (open) => { setScriptOpen(open); remember('script', open ? 'open' : 'closed') }
  const side = scriptOpen && !reading && current
  async function add(kind) {
    const id = await api.add(kind)
    if (id) { pick(id); setReading(false) }
  }
  async function remove(chapter) {
    if (!window.confirm(`Let "${chapter.title || 'this chapter'}" go? Its words can't be brought back.`)) return
    if (await api.remove(chapter.id)) pick(chapters[index + 1]?.id ?? chapters[index - 1]?.id ?? null)
  }
  const total = chapters.reduce((n, c) => n + words(c.body), 0)

  return (
    <>
      <a href="#/wishes" className="mt-8 inline-block font-display text-sm tracking-[0.25em] text-moss/80 hover:text-moss">← BACK DOWN THE STARFALL WELL</a>
      <header className="rise mt-4">
        <p className="font-display text-xs tracking-[0.5em] text-ember/75">{STORY.kicker}</p>
        <h1 className="glow-title mt-2 text-4xl sm:text-6xl">{STORY.title}</h1>
        <p className="mt-2 max-w-2xl text-xl italic text-lichen/80">{STORY.tagline}</p>
        {sharing.on && sharing.ready && <ShareLink sharing={sharing} />}
      </header>

      {api.mode === 'loading' || !api.loaded ? <p className="mt-8 text-lg italic text-lichen/60">Finding the pages…</p>
        : api.mode === 'locked' ? <Sealed />
        : (
          <>
            <div className="mt-8 flex w-fit rounded-full border border-white/15 p-1" role="tablist" aria-label="Story views">
              {[['pages', '✦ The pages'], ['oneshots', '\u2727 Oneshots'], ['bonds', '♥ Bonds & families'], ['supports', '✧ Supports'], ['notes', '✎ Notes'], ['trim', '✂ Trimming']].map(([t, label]) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => showTab(t)}
                  className={`rounded-full px-4 py-1.5 font-display text-sm tracking-wide transition ${tab === t ? 'bg-ember text-[#1a1404]' : 'text-lichen/70 hover:text-white'}`}>{label}</button>
              ))}
            </div>
            {tab === 'oneshots' ? <Oneshots api={api} oneshots={oneshots} />
              : tab === 'trim' ? <Trimming chapters={chapters} bonds={bonds} kinds={KINDS} avatar={STORY.avatar} />
              : tab === 'bonds' ? <Bonds bonds={bonds} avatar={STORY.avatar} />
              : tab === 'notes' ? (<>
                <div className="mt-6 flex gap-1" role="tablist" aria-label="Notes">
                  {[['board', 'The board'], ['roster', 'The roster']].map(([v, label]) => (
                    <button key={v} type="button" role="tab" aria-selected={noteView === v} onClick={() => showNotes(v)}
                      className={`rounded-full px-3 py-1 font-display text-xs tracking-wide ${noteView === v ? 'bg-sky-200/20 text-white' : 'text-lichen/60 hover:text-lichen'}`}>{label}</button>
                  ))}
                </div>
                {noteView === 'roster' ? <Roster bonds={bonds} chapters={chapters} avatar={STORY.avatar} /> : <StoryNotes api={notes} />}
              </>)
              : tab === 'supports' ? <Supports bonds={bonds} chapters={chapters} avatar={STORY.avatar} female={world.female} /> : (<>
            {api.error && <p className="mt-6 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{api.error}</p>}
            {chapters.length === 0 ? <Beginning onAdd={add} /> : (
              <div className={`mt-6 grid grid-cols-1 gap-6 ${side ? 'lg:grid-cols-2' : 'lg:grid-cols-[17rem_1fr]'}`}>
                {side ? (
                  <select value={current.id} onChange={(e) => pick(e.target.value)} aria-label="Chapter"
                    className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:outline-none lg:col-span-2">
                    {chapters.map((c, i) => <option key={c.id} value={c.id}>{KINDS[c.kind]?.mark} {c.title || `Untitled ${i + 1}`}</option>)}
                  </select>
                ) : <aside className="story-shelf h-fit rounded-2xl border border-ember/15 bg-night/60 p-4 backdrop-blur-sm lg:sticky lg:top-6">
                  <p className="font-display text-[0.7rem] tracking-[0.3em] text-lichen/50">{chapters.length} {chapters.length === 1 ? 'CHAPTER' : 'CHAPTERS'} · {total.toLocaleString()} {total === 1 ? 'WORD' : 'WORDS'}</p>
                  <ol className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1 lg:max-h-[60vh]">
                    {chapters.map((c, i) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => pick(c.id)} aria-current={c.id === current?.id ? 'true' : undefined}
                          className={`flex w-full items-baseline gap-2 rounded-lg px-2.5 py-1.5 text-left text-lg leading-snug transition ${c.id === current?.id ? 'bg-white/10 text-white' : 'text-lichen/75 hover:bg-white/5 hover:text-lichen'}`}>
                          <span style={{ color: KINDS[c.kind]?.color }} title={KINDS[c.kind]?.label} aria-label={KINDS[c.kind]?.label}>{KINDS[c.kind]?.mark}</span>
                          <span className="min-w-0 flex-1 truncate">{c.title || <span className="italic text-lichen/45">Untitled {i + 1}</span>}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4">
                    {Object.entries(KINDS).map(([kind, k]) => (
                      <button key={kind} type="button" onClick={() => add(kind)} className="rounded-full border px-4 py-1.5 text-left font-display text-sm tracking-wide transition hover:bg-white/5"
                        style={{ borderColor: `${k.color}55`, color: k.color }}>
                        + {kind === 'canon' ? 'A chapter from the game' : 'A scene of my own'}
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 text-sm italic text-lichen/45">
                    {api.mode === 'cloud' ? 'Kept in your sealed shelf: open it on any device you sign in on.' : 'Kept in this browser only.'}
                  </p>
                </aside>}

                {current && (reading
                  ? <Reading chapter={current} number={index + 1} prev={chapters[index - 1]} next={chapters[index + 1]} first={chapters[0]} onPick={pick} onWrite={() => setReading(false)} />
                  : <Desk key={current.id} chapter={current} chapters={chapters} number={index + 1} api={pagesApi} first={index === 0} last={index === chapters.length - 1}
                      scriptOpen={scriptOpen} onScript={() => showScript(!scriptOpen)} onRead={() => setReading(true)} onRemove={() => remove(current)} />)}
                {side && <ScriptPanel chapter={current} api={api} avatar={STORY.avatar} world={world} scripts={scripts} onClose={() => showScript(false)} />}
              </div>
            )}
            </>)}
          </>
        )}
    </>
  )
}

// Oneshots: what-ifs and AUs outside Ale's Awakening, written at the same desk. They aren't numbered with the story,
// read in "Read all" with it, or counted in its supports, roster or trimming, and they're never on the shared link.
function Oneshots({ api, oneshots }) {
  const [picked, setPicked] = useState(() => recall('oneshot'))
  const [reading, setReading] = useState(false)
  const index = Math.max(0, oneshots.findIndex((c) => c.id === picked))
  const current = oneshots[index]
  const pick = (id) => { setPicked(id); remember('oneshot', id) }
  const scoped = { ...api, move: (id, dir) => api.move(id, dir, oneshots), replaceAll: (f, r, open) => api.replaceAll(f, r, open, oneshots) }
  const { color, mark } = ONESHOTS.oneshot
  async function add() {
    const id = await api.add('oneshot')
    if (id) { pick(id); setReading(false) }
  }
  async function remove(shot) {
    if (!window.confirm(`Let "${shot.title || 'this oneshot'}" go? Its words can't be brought back.`)) return
    if (await api.remove(shot.id)) pick(oneshots[index + 1]?.id ?? oneshots[index - 1]?.id ?? null)
  }
  const total = oneshots.reduce((n, c) => n + words(c.body), 0)

  if (!oneshots.length) {
    return (
      <section className="mx-auto mt-12 max-w-lg rounded-2xl border bg-night/60 p-8 text-center backdrop-blur-sm" style={{ borderColor: `${color}40` }}>
        <p className="text-4xl" style={{ color }} aria-hidden="true">{mark}</p>
        <h2 className="mt-3 font-display text-2xl font-bold text-white">What if…?</h2>
        <p className="mt-2 text-lg italic text-lichen/75">Oneshots live outside Ale&apos;s Awakening: what-ifs, AUs, anything that isn&apos;t canon. They&apos;re only for you, and never on the link you share.</p>
        {api.error && <p className="mt-4 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{api.error}</p>}
        <button type="button" onClick={add} className="mt-6 rounded-full px-6 py-2.5 font-display font-bold tracking-wide text-[#14100a] hover:brightness-110" style={{ background: color }}>Write a oneshot</button>
      </section>
    )
  }
  return (<>
    {api.error && <p className="mt-6 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{api.error}</p>}
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[17rem_1fr]">
      <aside className="story-shelf h-fit rounded-2xl border bg-night/60 p-4 backdrop-blur-sm lg:sticky lg:top-6" style={{ borderColor: `${color}26` }}>
        <p className="font-display text-[0.7rem] tracking-[0.3em] text-lichen/50">{oneshots.length} {oneshots.length === 1 ? 'ONESHOT' : 'ONESHOTS'} · {total.toLocaleString()} {total === 1 ? 'WORD' : 'WORDS'}</p>
        <ol className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1 lg:max-h-[60vh]">
          {oneshots.map((c, i) => (
            <li key={c.id}>
              <button type="button" onClick={() => pick(c.id)} aria-current={c.id === current?.id ? 'true' : undefined}
                className={`w-full rounded-lg px-2.5 py-1.5 text-left leading-snug transition ${c.id === current?.id ? 'bg-white/10 text-white' : 'text-lichen/75 hover:bg-white/5 hover:text-lichen'}`}>
                <span className="flex items-baseline gap-2 text-lg">
                  <span style={{ color }} aria-hidden="true">{mark}</span>
                  <span className="min-w-0 flex-1 truncate">{c.title || <span className="italic text-lichen/45">Untitled {i + 1}</span>}</span>
                </span>
                {c.premise && <span className="block truncate pl-6 text-sm italic text-lichen/50">{c.premise}</span>}
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-4 border-t border-white/10 pt-4">
          <button type="button" onClick={add} className="w-full rounded-full border px-4 py-1.5 text-left font-display text-sm tracking-wide transition hover:bg-white/5"
            style={{ borderColor: `${color}55`, color }}>+ A oneshot</button>
        </div>
        <p className="mt-4 text-sm italic text-lichen/45">Only for you: oneshots are never on the link you share.</p>
      </aside>
      {current && (reading
        ? <Reading chapter={current} number={index + 1} prev={oneshots[index - 1]} next={oneshots[index + 1]} first={oneshots[0]} onPick={pick} onWrite={() => setReading(false)} kinds={ONESHOTS} />
        : <Desk key={current.id} chapter={current} chapters={oneshots} number={index + 1} api={scoped} first={index === 0} last={index === oneshots.length - 1}
            onRead={() => setReading(true)} onRemove={() => remove(current)} kinds={ONESHOTS} hints={ONESHOT_HINTS} premise />)}
    </div>
  </>)
}

const ONESHOT_HINTS = { oneshot: { title: 'Oneshot title (say, The Crown Prince\'s Tactician)', body: 'The story, if things had gone another way…' } }

function Beginning({ onAdd }) {
  return (
    <section className="mx-auto mt-12 max-w-lg rounded-2xl border border-ember/20 bg-night/60 p-8 text-center backdrop-blur-sm">
      <p className="text-4xl text-ember" aria-hidden="true">✦</p>
      <h2 className="mt-3 font-display text-2xl font-bold text-white">The first page is blank</h2>
      <p className="mt-2 text-lg italic text-lichen/75">Ale's story starts in a field, with a hand reaching down. Yours can start wherever you like.</p>
      <div className="mt-6 flex flex-col items-center gap-3">
        <button type="button" onClick={() => onAdd('canon')} className="rounded-full bg-ember px-6 py-2.5 font-display font-bold tracking-wide text-[#1a1404] hover:brightness-110">Begin the first chapter</button>
        <button type="button" onClick={() => onAdd('extra')} className="font-display text-sm tracking-wide text-[#f9a8d4]/85 hover:text-[#f9a8d4]">or start with a scene of my own</button>
      </div>
    </section>
  )
}

// What the empty fields suggest, by kind of chapter
const AWAKENING_HINTS = {
  canon: { title: 'Chapter title (say, Prologue: The Field)', body: 'What happens, the way Ale lived it…' },
  extra: { title: 'Scene title (say, The Night After)', body: 'The moment the game skipped…' },
}

// Writing one chapter. It saves itself a moment after I stop typing, when I switch chapters, and on Ctrl + S.
// Shared with Hope's Peak, which brings its own kinds and hints and has no script beside the page (no onScript).
// premise: a oneshot's what-if line, written above its title
export function Desk({ chapter, chapters, number, api, first, last, scriptOpen, onScript, onRead, onRemove, kinds = KINDS, hints = AWAKENING_HINTS, premise = false }) {
  const [draft, setDraft] = useState(() => ({ title: chapter.title, kind: chapter.kind, body: chapter.body, ...(premise ? { premise: chapter.premise ?? '' } : {}) }))
  const [state, setState] = useState('saved') // saved · waiting · saving · failed
  const [replacing, setReplacing] = useState(false)
  // What the last replace-all changed, to undo it: kept only until I type or leave this chapter
  const [undo, setUndo] = useState(null)
  const latest = useRef(draft)
  const dirty = useRef(false)
  const update = useRef(api.update)
  useEffect(() => { update.current = api.update }, [api.update])

  const flush = useCallback(async () => {
    if (!dirty.current) return
    dirty.current = false
    setState('saving')
    const ok = await update.current(chapter.id, latest.current)
    if (!ok) dirty.current = true
    setState(ok ? (dirty.current ? 'waiting' : 'saved') : 'failed')
  }, [chapter.id])

  const set = (k, v) => {
    setDraft((d) => { const next = { ...d, [k]: v }; latest.current = next; return next })
    dirty.current = true
    setState('waiting')
    setUndo(null)
  }
  // New words for this page that are already saved (by replace-all or its undo)
  const showBody = (body) => setDraft((d) => { const next = { ...d, body }; latest.current = next; return next })

  // Replace in every chapter at once: save this page first, so nothing typed is lost; gives back how many changed
  async function replaceEverywhere(find, replacement) {
    await flush()
    if (dirty.current) return null
    const before = await api.replaceAll(find, replacement, { [chapter.id]: latest.current.body })
    if (!before) return null
    if (before.some((c) => c.id === chapter.id)) showBody(latest.current.body.split(find).join(replacement))
    setUndo(before.length ? before : null)
    return before.length
  }
  async function undoReplace() {
    if (!undo || !(await api.restore(undo))) return
    const mine = undo.find((c) => c.id === chapter.id)
    if (mine) showBody(mine.body)
    setUndo(null)
  }
  useEffect(() => {
    if (state !== 'waiting') return
    const t = setTimeout(flush, 900)
    return () => clearTimeout(t)
  }, [draft, state, flush])
  // Leaving this chapter (or the page) saves what's unsaved
  useEffect(() => () => { flush() }, [flush])
  useEffect(() => {
    const warn = (e) => { if (dirty.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const kind = kinds[draft.kind] ?? kinds.canon
  const hint = hints[draft.kind] ?? hints.canon
  const count = words(draft.body)
  const status = { saved: 'Saved', waiting: 'Writing…', saving: 'Saving…', failed: 'Couldn\'t save' }[state]
  const tool = 'rounded-full border border-white/15 px-3 py-1 font-display text-xs tracking-wide text-lichen/75 transition hover:border-white/35 hover:text-white disabled:opacity-30 disabled:hover:border-white/15'
  return (
    <section className="story-desk rounded-2xl border bg-night/70 p-5 backdrop-blur-sm sm:p-8" style={{ borderColor: `${kind.color}33` }}
      onKeyDown={(e) => { if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); flush() } }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-xs tracking-[0.3em]" style={{ color: kind.color }}>{kind.mark} {number}</span>
        {Object.keys(kinds).length > 1 && <div className="flex rounded-full border border-white/10 p-0.5" role="group" aria-label="What this chapter is">
          {Object.entries(kinds).map(([id, k]) => (
            <button key={id} type="button" onClick={() => set('kind', id)} aria-pressed={draft.kind === id} title={k.hint}
              className={`rounded-full px-3 py-1 font-display text-xs tracking-wide transition ${draft.kind === id ? 'text-[#14100a]' : 'text-lichen/60 hover:text-lichen'}`}
              style={draft.kind === id ? { background: k.color } : undefined}>{k.label}</button>
          ))}
        </div>}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" className={tool} disabled={first} onClick={() => { flush(); api.move(chapter.id, -1) }} aria-label="Move this chapter earlier">↑</button>
          <button type="button" className={tool} disabled={last} onClick={() => { flush(); api.move(chapter.id, 1) }} aria-label="Move this chapter later">↓</button>
          <button type="button" className={tool} onClick={() => setReplacing(!replacing)} aria-pressed={replacing}>Replace all</button>
          {onScript && <button type="button" className={tool} onClick={onScript} aria-pressed={scriptOpen}>{scriptOpen ? 'Hide script' : 'Script'}</button>}
          <button type="button" className={tool} onClick={() => { flush(); onRead() }}>Read</button>
        </div>
      </div>

      {replacing && <ReplaceAll chapters={chapters} open={{ id: chapter.id, body: draft.body }} onReplace={replaceEverywhere}
        undo={undo} onUndo={undoReplace} onClose={() => setReplacing(false)} />}

      {premise && (
        <input value={draft.premise} onChange={(e) => set('premise', e.target.value)} maxLength={300} placeholder="What if… (say, Emmeryn survived the fall)"
          className="mt-5 w-full bg-transparent text-lg italic text-lichen/80 placeholder:text-lichen/30 focus:outline-none" aria-label="What if" />
      )}
      <input value={draft.title} onChange={(e) => set('title', e.target.value)} maxLength={160} placeholder={hint.title}
        className={`${premise ? 'mt-2' : 'mt-5'} w-full bg-transparent font-display text-2xl font-bold text-white placeholder:text-lichen/30 focus:outline-none sm:text-3xl`} aria-label="Chapter title" />
      <textarea value={draft.body} onChange={(e) => set('body', e.target.value)} maxLength={300000}
        placeholder={hint.body}
        className="story-page mt-4 min-h-[60vh] w-full resize-y rounded-xl border border-white/10 bg-black/25 p-4 text-xl leading-relaxed text-lichen placeholder:text-lichen/30 focus:border-white/25 focus:outline-none sm:p-6"
        aria-label="Chapter text" spellCheck />

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-display text-xs tracking-wide text-lichen/50">
        <span>{count.toLocaleString()} {count === 1 ? 'word' : 'words'}</span>
        <span className={state === 'failed' ? 'text-red-300' : ''} aria-live="polite">{status}</span>
        {state === 'failed' && <button type="button" onClick={() => { dirty.current = true; flush() }} className="underline hover:text-lichen">Try again</button>}
        <span className="hidden sm:inline">Ctrl + S saves</span>
        <button type="button" onClick={onRemove} className="ml-auto text-red-300/70 hover:text-red-200">Let this chapter go</button>
      </div>
    </section>
  )
}

// Find some words in every chapter and swap them all at once (exact matches, capitals included; titles are left alone).
// `open` is the chapter on the desk, whose newest words may not be saved yet.
function ReplaceAll({ chapters, open, onReplace, undo, onUndo, onClose }) {
  const [find, setFind] = useState('')
  const [replacement, setReplacement] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')
  const counts = chapters.map((c) => (find ? (c.id === open.id ? open.body : c.body).split(find).length - 1 : 0))
  const times = counts.reduce((a, b) => a + b, 0)
  const where = counts.filter(Boolean).length
  const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`
  async function go() {
    if (!times || find === replacement) return
    if (!window.confirm(`Replace ${plural(times, 'match')} in ${plural(where, 'chapter')}?`)) return
    setBusy(true)
    const changed = await onReplace(find, replacement)
    setBusy(false)
    setDone(changed === null ? 'Something didn\'t save. Check the chapters and try again.' : `Replaced in ${plural(changed, 'chapter')}.`)
  }
  const field = 'min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-base text-lichen placeholder:text-lichen/30 focus:border-white/30 focus:outline-none'
  const button = 'rounded-full border px-3 py-1 font-display text-xs tracking-wide transition disabled:opacity-30'
  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-black/25 p-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={find} onChange={(e) => { setFind(e.target.value); setDone('') }} placeholder="Find, in every chapter" aria-label="Find" className={field} />
        <input value={replacement} onChange={(e) => { setReplacement(e.target.value); setDone('') }} placeholder="Replace with" aria-label="Replace with" className={field} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 font-display text-xs tracking-wide text-lichen/60">
        <span aria-live="polite">{done || (find ? (times ? `${plural(times, 'match')} in ${plural(where, 'chapter')}` : 'Not found in any chapter') : 'Matches exactly, capitals included. Titles are left alone.')}</span>
        <div className="ml-auto flex gap-2">
          {undo && <button type="button" onClick={onUndo} className={`${button} border-white/15 text-lichen/75 hover:text-white`}>Undo</button>}
          <button type="button" onClick={go} disabled={busy || !times || find === replacement}
            className={`${button} border-ember/50 text-ember hover:bg-ember/10`}>{busy ? 'Replacing…' : 'Replace in every chapter'}</button>
          <button type="button" onClick={onClose} className={`${button} border-white/15 text-lichen/60 hover:text-white`}>Close</button>
        </div>
      </div>
    </div>
  )
}

// Sharing the story with a friend: a secret link that shows only the written chapters, in a reading view. Anyone with
// the link can read; ending it makes the link stop working (sharing again makes a new one).
function ShareLink({ sharing }) {
  const [copied, setCopied] = useState(false)
  const url = sharing.token ? `${window.location.origin}${window.location.pathname}#/read/${sharing.token}` : ''
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* the field can still be copied by hand */ }
  }
  const stop = () => { if (window.confirm('Stop sharing? The link will stop working for anyone who has it.')) sharing.unshare() }
  const button = 'rounded-full border px-3 py-1 font-display text-xs tracking-wide transition'
  return (
    <div className="mt-4 max-w-2xl">
      {sharing.token ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-xs tracking-wide text-sky-200/80">Shared:</span>
          <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Link to read your story"
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-sm text-lichen focus:outline-none" />
          <button type="button" onClick={copy} className={`${button} border-sky-200/40 text-sky-100 hover:bg-sky-200/10`}>{copied ? 'Copied' : 'Copy'}</button>
          <button type="button" onClick={stop} className={`${button} border-white/15 text-lichen/60 hover:text-red-300`}>Stop sharing</button>
        </div>
      ) : (
        <button type="button" onClick={sharing.share} className={`${button} border-sky-200/30 text-sky-100/80 hover:bg-sky-200/10`}>Share with a friend</button>
      )}
      <p className="mt-1 text-xs italic text-lichen/45">
        {sharing.token ? 'Anyone with this link can read your written chapters, but not your notes, bonds or supports. Your edits show up for them right away.' : 'Makes a private link to read your chapters, and only your chapters.'}
      </p>
      {sharing.error && <p className="mt-1 text-sm text-red-200">{sharing.error}</p>}
    </div>
  )
}
