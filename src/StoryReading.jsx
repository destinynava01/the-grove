// Reading a chapter: shared by the writing desk (Story.jsx) and a friend's shared link (SharedStory.jsx)
import { useEffect, useRef, useState } from 'react'
import { KINDS } from './storyInfo'

// *Words between single asterisks* read in italics (the desk is plain text, so that's how italics are written).
// A lone asterisk, or one that never closes, stays as it is.
function withItalics(text) {
  return text.split(/(\*(?=[^\s*])[^*\n]*?[^\s*]\*)/g).map((part, i) => (
    part.length > 2 && part.startsWith('*') && part.endsWith('*') ? <em key={i}>{part.slice(1, -1)}</em> : part
  ))
}

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

// A paragraph as the voice reads it: no asterisks, no "-----" scene breaks, and in sentence-sized pieces
// (some browsers stop a voice partway through anything much longer than a few sentences).
function spoken(paragraph) {
  return paragraph.split('\n')
    .map((line) => line.replace(/\*/g, '').trim())
    .filter((line) => line && !/^[-—–=*~\s]+$/.test(line))
    .flatMap((line) => line.match(/[^.!?…]+[.!?…]+["'”’)]*\s*|[^.!?…]+$/g) ?? [line])
    .map((s) => s.trim()).filter(Boolean)
}

// Reading aloud: one chapter, or the whole story from the first chapter on, turning the pages as it goes.
// Pausing remembers the sentence it was on; turning a page while it reads moves the voice to that page.
function useReadAloud(chapter, paragraphs, next, onPick) {
  const [mode, setMode] = useState(null) // null, 'chapter' or 'all'
  const [paused, setPaused] = useState(false)
  const [at, setAt] = useState(null) // the paragraph being read: -1 is the title
  const place = useRef({ id: null, k: 0 })

  useEffect(() => {
    if (!mode || paused) return
    let live = true
    const parts = [[-1, chapter.title || 'Untitled'], ...paragraphs.flatMap((p, i) => spoken(p).map((s) => [i, s]))]
    let k = place.current.id === chapter.id ? place.current.k : 0
    const speak = () => {
      if (!live) return
      if (k >= parts.length) {
        place.current = { id: null, k: 0 }
        if (mode === 'all' && next) { onPick(next.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }
        else { setMode(null); setAt(null) }
        return
      }
      place.current = { id: chapter.id, k }
      const [i, text] = parts[k++]
      const say = new SpeechSynthesisUtterance(text)
      say.onstart = () => live && setAt(i)
      say.onend = speak
      say.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') speak() }
      window.speechSynthesis.speak(say)
    }
    window.speechSynthesis.cancel()
    speak()
    return () => { live = false; window.speechSynthesis.cancel() }
    // The words are taken when reading starts; a friend's live edits don't restart the voice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, paused, chapter.id])

  const start = (how) => { place.current = { id: null, k: 0 }; setPaused(false); setMode(how) }
  const stop = () => { setMode(null); setPaused(false); setAt(null); place.current = { id: null, k: 0 } }
  return { mode, paused, at, start, stop, pause: () => setPaused(true), resume: () => setPaused(false) }
}

// Reading a chapter as a page of a book, with the next one a tap away (onWrite: back to the desk; left out for a friend;
// first: the story's first chapter, where "Read all" begins; kinds: the story's own names for its two kinds of chapter)
export function Reading({ chapter, number, prev, next, first, onPick, onWrite, kinds = KINDS }) {
  const kind = kinds[chapter.kind] ?? kinds.canon
  const paragraphs = chapter.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const turn = (c) => { onPick(c.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const voice = useReadAloud(chapter, paragraphs, next, onPick)
  const lines = useRef([])

  // Keep the paragraph being read on screen
  useEffect(() => {
    const el = voice.at == null ? null : voice.at < 0 ? lines.current.title : lines.current[voice.at]
    if (!el) return
    const box = el.getBoundingClientRect()
    if (box.top < 80 || box.bottom > window.innerHeight - 80) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [voice.at])

  const readAll = () => { voice.start('all'); if (first && first.id !== chapter.id) turn(first) }
  const pill = 'rounded-full border border-white/15 px-3 py-1 font-display text-xs tracking-wide text-lichen/75 hover:border-white/35 hover:text-white'
  const lit = (i) => (voice.mode && voice.at === i ? 'bg-white/[0.06] text-white' : '')
  return (
    <article className="story-desk rounded-2xl border bg-night/70 px-5 py-8 backdrop-blur-sm sm:px-12 sm:py-12" style={{ borderColor: `${kind.color}33` }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-xs tracking-[0.3em]" style={{ color: kind.color }}>{kind.mark} {number} · {kind.label.toUpperCase()}</p>
        <div className="flex flex-wrap items-center gap-2">
          {canSpeak && (voice.mode ? (<>
            <span className="font-display text-[0.7rem] tracking-[0.2em] text-lichen/50">{voice.mode === 'all' ? 'READING ALL' : 'READING ALOUD'}</span>
            <button type="button" onClick={voice.paused ? voice.resume : voice.pause} className={pill}>{voice.paused ? 'Resume' : 'Pause'}</button>
            <button type="button" onClick={voice.stop} className={pill}>Stop</button>
          </>) : (<>
            <button type="button" onClick={() => voice.start('chapter')} className={pill} title="Read this chapter aloud">Read aloud</button>
            <button type="button" onClick={readAll} className={pill} title="Read the whole story aloud from the first chapter, turning the pages as it goes">Read all</button>
          </>))}
          {onWrite && <button type="button" onClick={onWrite} className={pill}>Write</button>}
        </div>
      </div>
      <h2 ref={(el) => { lines.current.title = el }} className={`mt-4 rounded-lg text-center font-display text-3xl font-bold text-white transition-colors sm:text-4xl ${lit(-1)}`}>{chapter.title || 'Untitled'}</h2>
      {chapter.premise && <p className="mx-auto mt-2 max-w-[38rem] text-center text-lg italic text-lichen/60">{chapter.premise}</p>}
      <div className="mx-auto mt-8 max-w-[38rem] space-y-5 text-xl leading-relaxed text-lichen/90">
        {paragraphs.length ? paragraphs.map((p, i) => (
          <p key={i} ref={(el) => { lines.current[i] = el }} className={`-mx-3 whitespace-pre-line rounded-lg px-3 transition-colors ${lit(i)}`}>{withItalics(p)}</p>
        )) : <p className="text-center italic text-lichen/45">Nothing written here yet.</p>}
      </div>
      <nav className="mx-auto mt-12 flex max-w-[38rem] items-center justify-between gap-4 border-t border-white/10 pt-5 font-display text-sm tracking-wide">
        {prev ? <button type="button" onClick={() => turn(prev)} className="text-left text-lichen/70 hover:text-white">← {prev.title || 'Previous'}</button> : <span />}
        {next ? <button type="button" onClick={() => turn(next)} className="text-right text-lichen/70 hover:text-white">{next.title || 'Next'} →</button> : <span className="italic text-lichen/40">The end, for now</span>}
      </nav>
    </article>
  )
}
