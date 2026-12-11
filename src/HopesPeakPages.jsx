import { useState } from 'react'
import { CHAPTER_HINTS, CHAPTER_KINDS, HOPES_PEAK } from './hopesPeakData'
import { Desk } from './Story'
import { Reading } from './StoryReading'
import { useStory } from './storyStore'

// Hope's Peak's writing desk: the chapters of the story, on the same desk as Ale's Awakening (saves as I type, reads
// like a book, reads aloud, replaces in every chapter at once), with a shelf dressed like the rest of the university.

const PINK = '#ff2e88'
const words = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0)
const recall = () => { try { return localStorage.getItem('grove-hopespeak-chapter') } catch { return null } }
const remember = (id) => { try { localStorage.setItem('grove-hopespeak-chapter', id ?? '') } catch { /* storage blocked */ } }

export function HopesPeakPages({ session }) {
  const api = useStory(session, HOPES_PEAK.id)
  const [picked, setPicked] = useState(recall)
  const [reading, setReading] = useState(false)
  const { chapters } = api
  const index = Math.max(0, chapters.findIndex((c) => c.id === picked))
  const current = chapters[index]
  const pick = (id) => { setPicked(id); remember(id) }
  async function add(kind) {
    const id = await api.add(kind)
    if (id) { pick(id); setReading(false) }
  }
  async function remove(chapter) {
    if (!window.confirm(`Let "${chapter.title || 'this chapter'}" go? Its words can't be brought back.`)) return
    if (await api.remove(chapter.id)) pick(chapters[index + 1]?.id ?? chapters[index - 1]?.id ?? null)
  }
  const total = chapters.reduce((n, c) => n + words(c.body), 0)

  if (!api.loaded) return <p className="mt-8 text-lg italic text-white/60">Finding the pages…</p>
  return (
    <section className="mt-6">
      {api.error && <p className="mb-4 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{api.error}</p>}
      {chapters.length === 0 ? <FirstPage onAdd={add} /> : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[17rem_1fr]">
          <aside className="h-fit border-l-4 bg-black/55 p-4 lg:sticky lg:top-6" style={{ borderColor: PINK }}>
            <p className="font-display text-[0.7rem] font-bold uppercase tracking-[0.3em] text-white/55">
              {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'} · {total.toLocaleString()} {total === 1 ? 'word' : 'words'}
            </p>
            <ol className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1 lg:max-h-[60vh]">
              {chapters.map((c, i) => {
                const k = CHAPTER_KINDS[c.kind] ?? CHAPTER_KINDS.canon
                const on = c.id === current?.id
                return (
                  <li key={c.id}>
                    <button type="button" onClick={() => pick(c.id)} aria-current={on ? 'true' : undefined}
                      className={`flex w-full items-baseline gap-2 px-2.5 py-1.5 text-left text-lg leading-snug transition ${on ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
                      <span style={{ color: k.color }} title={k.label} aria-label={k.label}>{k.mark}</span>
                      <span className="min-w-0 flex-1 truncate">{c.title || <span className="italic text-white/40">Untitled {i + 1}</span>}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4">
              {Object.entries(CHAPTER_KINDS).map(([kind, k]) => (
                <button key={kind} type="button" onClick={() => add(kind)}
                  className="border px-4 py-1.5 text-left font-display text-sm font-bold uppercase tracking-wide transition hover:bg-white/5"
                  style={{ borderColor: `${k.color}66`, color: k.color }}>
                  + {kind === 'canon' ? 'A chapter' : 'A side story'}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm italic text-white/45">
              {api.mode === 'cloud' ? 'Kept in your sealed shelf: open it on any device you sign in on.' : 'Kept in this browser only.'}
            </p>
          </aside>

          {current && (reading
            ? <Reading chapter={current} number={index + 1} prev={chapters[index - 1]} next={chapters[index + 1]} first={chapters[0]}
                onPick={pick} onWrite={() => setReading(false)} kinds={CHAPTER_KINDS} />
            : <Desk key={current.id} chapter={current} chapters={chapters} number={index + 1} api={api} first={index === 0} last={index === chapters.length - 1}
                onRead={() => setReading(true)} onRemove={() => remove(current)} kinds={CHAPTER_KINDS} hints={CHAPTER_HINTS} />)}
        </div>
      )}
    </section>
  )
}

function FirstPage({ onAdd }) {
  return (
    <div className="mx-auto mt-6 max-w-lg border-2 border-white/80 bg-black/70 p-8 text-center">
      <p className="font-display text-xs font-black uppercase italic tracking-[0.4em]" style={{ color: PINK }}>Orientation week</p>
      <h2 className="mt-3 font-display text-3xl font-black uppercase italic text-white">The first page is blank</h2>
      <p className="mt-2 text-lg italic text-white/70">A freshman, her oldest friend, and a junior who calls himself an Overlord. Start wherever it starts.</p>
      <div className="mt-6 flex flex-col items-center gap-3">
        <button type="button" onClick={() => onAdd('canon')} className="-skew-x-12 px-6 py-2.5 font-display font-black uppercase tracking-widest text-black hover:brightness-110" style={{ background: PINK }}>
          <span className="inline-block skew-x-12">Begin the first chapter</span>
        </button>
        <button type="button" onClick={() => onAdd('extra')} className="font-display text-sm font-bold uppercase tracking-wide text-sky-300/85 hover:text-sky-200">or start with a side story</button>
      </div>
    </div>
  )
}
