import { useCallback, useEffect, useRef, useState } from 'react'
import { Bonds } from './Bonds'
import { Sealed } from './Notes'
import { Roster } from './Roster'
import { ScriptPanel } from './ScriptPanel'
import { Supports } from './Supports'
import { StoryNotes } from './StoryNotes'
import { useBonds, useStory, useStoryNotes, useStoryScripts } from './storyStore'

// A writing desk in the Starfall Well: a retelling of Fire Emblem Awakening as Ale lived it. Chapters either follow
// the game ('canon', with my own take on the dialogue) or are scenes of my own in the gaps between ('extra').
// Everything saves as I type, and lives in the Grove's database so I can pick it up on any device.

const STORY = {
  id: 'awakening',
  title: 'Ale\'s Awakening',
  kicker: 'A FIRE EMBLEM AWAKENING RETELLING',
  tagline: 'The story as Ale lived it: the same road, my own words, and the scenes the game never showed.',
  avatar: 'Ale', // stands in for Robin, in the script and the bonds
  bonds: [['robin', 'chrom']], // where the bonds start, before any are saved
}

const KINDS = {
  canon: { label: 'From the game', mark: '✦', color: '#fde68a', hint: 'follows the story, in my own words' },
  extra: { label: 'My own scene', mark: '❦', color: '#f9a8d4', hint: 'a moment the game never showed' },
}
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
  const [picked, setPicked] = useState(() => recall('chapter'))
  const [reading, setReading] = useState(false)
  const [tab, setTab] = useState(() => (['bonds', 'supports', 'notes'].includes(recall('tab')) ? recall('tab') : 'pages'))
  const [scriptOpen, setScriptOpen] = useState(() => recall('script') === 'open')
  const { chapters } = api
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
      </header>

      {api.mode === 'loading' || !api.loaded ? <p className="mt-8 text-lg italic text-lichen/60">Finding the pages…</p>
        : api.mode === 'locked' ? <Sealed />
        : (
          <>
            <div className="mt-8 flex w-fit rounded-full border border-white/15 p-1" role="tablist" aria-label="Story views">
              {[['pages', '✦ The pages'], ['bonds', '♥ Bonds & families'], ['supports', '✧ Supports'], ['notes', '✎ Notes']].map(([t, label]) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => showTab(t)}
                  className={`rounded-full px-4 py-1.5 font-display text-sm tracking-wide transition ${tab === t ? 'bg-ember text-[#1a1404]' : 'text-lichen/70 hover:text-white'}`}>{label}</button>
              ))}
            </div>
            {tab === 'bonds' ? <Bonds bonds={bonds} avatar={STORY.avatar} />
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
                  ? <Reading chapter={current} number={index + 1} prev={chapters[index - 1]} next={chapters[index + 1]} onPick={pick} onWrite={() => setReading(false)} />
                  : <Desk key={current.id} chapter={current} number={index + 1} api={api} first={index === 0} last={index === chapters.length - 1}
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

// Writing one chapter. It saves itself a moment after I stop typing, when I switch chapters, and on Ctrl + S.
function Desk({ chapter, number, api, first, last, scriptOpen, onScript, onRead, onRemove }) {
  const [draft, setDraft] = useState({ title: chapter.title, kind: chapter.kind, body: chapter.body })
  const [state, setState] = useState('saved') // saved · waiting · saving · failed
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

  const kind = KINDS[draft.kind] ?? KINDS.canon
  const count = words(draft.body)
  const status = { saved: 'Saved', waiting: 'Writing…', saving: 'Saving…', failed: 'Couldn\'t save' }[state]
  const tool = 'rounded-full border border-white/15 px-3 py-1 font-display text-xs tracking-wide text-lichen/75 transition hover:border-white/35 hover:text-white disabled:opacity-30 disabled:hover:border-white/15'
  return (
    <section className="story-desk rounded-2xl border bg-night/70 p-5 backdrop-blur-sm sm:p-8" style={{ borderColor: `${kind.color}33` }}
      onKeyDown={(e) => { if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); flush() } }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-xs tracking-[0.3em]" style={{ color: kind.color }}>{kind.mark} {number}</span>
        <div className="flex rounded-full border border-white/10 p-0.5" role="group" aria-label="What this chapter is">
          {Object.entries(KINDS).map(([id, k]) => (
            <button key={id} type="button" onClick={() => set('kind', id)} aria-pressed={draft.kind === id} title={k.hint}
              className={`rounded-full px-3 py-1 font-display text-xs tracking-wide transition ${draft.kind === id ? 'text-[#14100a]' : 'text-lichen/60 hover:text-lichen'}`}
              style={draft.kind === id ? { background: k.color } : undefined}>{k.label}</button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" className={tool} disabled={first} onClick={() => { flush(); api.move(chapter.id, -1) }} aria-label="Move this chapter earlier">↑</button>
          <button type="button" className={tool} disabled={last} onClick={() => { flush(); api.move(chapter.id, 1) }} aria-label="Move this chapter later">↓</button>
          <button type="button" className={tool} onClick={onScript} aria-pressed={scriptOpen}>{scriptOpen ? 'Hide script' : 'Script'}</button>
          <button type="button" className={tool} onClick={() => { flush(); onRead() }}>Read</button>
        </div>
      </div>

      <input value={draft.title} onChange={(e) => set('title', e.target.value)} maxLength={160} placeholder={draft.kind === 'canon' ? 'Chapter title (say, Prologue: The Field)' : 'Scene title (say, The Night After)'}
        className="mt-5 w-full bg-transparent font-display text-2xl font-bold text-white placeholder:text-lichen/30 focus:outline-none sm:text-3xl" aria-label="Chapter title" />
      <textarea value={draft.body} onChange={(e) => set('body', e.target.value)} maxLength={300000}
        placeholder={draft.kind === 'canon' ? 'What happens, the way Ale lived it…' : 'The moment the game skipped…'}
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

// Reading a chapter as a page of a book, with the next one a tap away
function Reading({ chapter, number, prev, next, onPick, onWrite }) {
  const kind = KINDS[chapter.kind] ?? KINDS.canon
  const paragraphs = chapter.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const turn = (c) => { onPick(c.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <article className="story-desk rounded-2xl border bg-night/70 px-5 py-8 backdrop-blur-sm sm:px-12 sm:py-12" style={{ borderColor: `${kind.color}33` }}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-xs tracking-[0.3em]" style={{ color: kind.color }}>{kind.mark} {number} · {kind.label.toUpperCase()}</p>
        <button type="button" onClick={onWrite} className="rounded-full border border-white/15 px-3 py-1 font-display text-xs tracking-wide text-lichen/75 hover:border-white/35 hover:text-white">Write</button>
      </div>
      <h2 className="mt-4 text-center font-display text-3xl font-bold text-white sm:text-4xl">{chapter.title || 'Untitled'}</h2>
      <div className="mx-auto mt-8 max-w-[38rem] space-y-5 text-xl leading-relaxed text-lichen/90">
        {paragraphs.length ? paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)
          : <p className="text-center italic text-lichen/45">Nothing written here yet.</p>}
      </div>
      <nav className="mx-auto mt-12 flex max-w-[38rem] items-center justify-between gap-4 border-t border-white/10 pt-5 font-display text-sm tracking-wide">
        {prev ? <button type="button" onClick={() => turn(prev)} className="text-left text-lichen/70 hover:text-white">← {prev.title || 'Previous'}</button> : <span />}
        {next ? <button type="button" onClick={() => turn(next)} className="text-right text-lichen/70 hover:text-white">{next.title || 'Next'} →</button> : <span className="italic text-lichen/40">The end, for now</span>}
      </nav>
    </article>
  )
}
