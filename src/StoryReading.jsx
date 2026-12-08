// Reading a chapter: shared by the writing desk (Story.jsx) and a friend's shared link (SharedStory.jsx)
import { KINDS } from './storyInfo'

// Reading a chapter as a page of a book, with the next one a tap away (onWrite: back to the desk; left out for a friend)
export function Reading({ chapter, number, prev, next, onPick, onWrite }) {
  const kind = KINDS[chapter.kind] ?? KINDS.canon
  const paragraphs = chapter.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const turn = (c) => { onPick(c.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <article className="story-desk rounded-2xl border bg-night/70 px-5 py-8 backdrop-blur-sm sm:px-12 sm:py-12" style={{ borderColor: `${kind.color}33` }}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-xs tracking-[0.3em]" style={{ color: kind.color }}>{kind.mark} {number} · {kind.label.toUpperCase()}</p>
        {onWrite && <button type="button" onClick={onWrite} className="rounded-full border border-white/15 px-3 py-1 font-display text-xs tracking-wide text-lichen/75 hover:border-white/35 hover:text-white">Write</button>}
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
