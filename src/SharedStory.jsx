import { useEffect, useState } from 'react'
import { readShared } from './storyStore'
import { KINDS, STORY } from './storyInfo'
import { Reading } from './StoryReading'

// A story shared with a friend (#/read/<token>): its written chapters and nothing else, read like a book. No sign-in
// needed; the link itself is the key, and it stops working when the story is no longer shared.
export function SharedStoryPage({ token }) {
  const [state, setState] = useState({ loading: true })
  const [picked, setPicked] = useState(null)
  useEffect(() => {
    let live = true
    readShared(token).then((r) => { if (live) setState({ loading: false, ...r }) })
    return () => { live = false }
  }, [token])

  const chapters = state.chapters ?? []
  const index = Math.max(0, chapters.findIndex((c) => c.id === picked))
  const current = chapters[index]

  return (
    <>
      <header className="rise mt-12">
        <p className="font-display text-xs tracking-[0.5em] text-ember/75">{STORY.kicker}</p>
        <h1 className="glow-title mt-2 text-4xl sm:text-6xl">{STORY.title}</h1>
        <p className="mt-2 max-w-2xl text-xl italic text-lichen/80">{STORY.tagline}</p>
      </header>

      {state.loading ? <p className="mt-8 text-lg italic text-lichen/60">Finding the pages…</p>
        : state.error ? <p className="mt-8 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{state.error}</p>
        : chapters.length === 0 ? <p className="mt-8 max-w-xl text-lg italic text-lichen/60">There's nothing to read here. The link may have been turned off, or no chapters are written yet.</p>
        : (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[17rem_1fr]">
            <nav className="story-shelf h-fit rounded-2xl border border-ember/15 bg-night/60 p-4 backdrop-blur-sm lg:sticky lg:top-6" aria-label="Chapters">
              <p className="font-display text-[0.7rem] tracking-[0.3em] text-lichen/50">{chapters.length} {chapters.length === 1 ? 'CHAPTER' : 'CHAPTERS'}</p>
              <ol className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1 lg:max-h-[70vh]">
                {chapters.map((c, i) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setPicked(c.id)} aria-current={c.id === current.id ? 'true' : undefined}
                      className={`flex w-full items-baseline gap-2 rounded-lg px-2.5 py-1.5 text-left text-lg leading-snug transition ${c.id === current.id ? 'bg-white/10 text-white' : 'text-lichen/75 hover:bg-white/5 hover:text-lichen'}`}>
                      <span style={{ color: KINDS[c.kind]?.color }} aria-label={KINDS[c.kind]?.label}>{KINDS[c.kind]?.mark}</span>
                      <span className="min-w-0 flex-1 truncate">{c.title || `Chapter ${i + 1}`}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            <Reading chapter={current} number={index + 1} prev={chapters[index - 1]} next={chapters[index + 1]} first={chapters[0]} onPick={setPicked} />
          </div>
        )}
    </>
  )
}
