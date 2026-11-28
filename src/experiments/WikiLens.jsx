import { useEffect, useRef, useState } from 'react'

// The wiki lens: look anything up on Wikipedia or any Fandom wiki, live. Shows the page's picture and opening, plus
// pages linked from it to wander on to. Both run the same wiki software (MediaWiki), so one set of calls works for all.
// Only plain text is taken from the pages; nothing from them runs here.

const KEY = 'grove-wiki-fandom'
const apiFor = (wiki) => (wiki === 'wikipedia' ? 'https://en.wikipedia.org/w/api.php' : `https://${wiki}.fandom.com/api.php`)
const pageUrl = (wiki, title) => (wiki === 'wikipedia' ? 'https://en.wikipedia.org/wiki/' : `https://${wiki}.fandom.com/wiki/`) + encodeURIComponent(title.replace(/ /g, '_'))

async function ask(wiki, params) {
  const q = new URLSearchParams({ format: 'json', origin: '*', ...params })
  const r = await fetch(`${apiFor(wiki)}?${q}`)
  if (!r.ok) throw new Error(`The wiki answered ${r.status}`)
  return r.json()
}

// The opening of a page as plain paragraphs, its picture, and the pages it links to
async function readPage(wiki, title) {
  const [parsed, pics] = await Promise.all([
    ask(wiki, { action: 'parse', page: title, prop: 'text|links', section: '0', redirects: '1', disabletoc: '1' }),
    ask(wiki, { action: 'query', prop: 'pageimages', titles: title, pithumbsize: '480', redirects: '1' }),
  ])
  if (parsed.error) throw new Error(parsed.error.info || 'No page by that name')
  const doc = new DOMParser().parseFromString(parsed.parse.text['*'], 'text/html')
  doc.querySelectorAll('table, aside, figure, sup, style, script, .infobox, .portable-infobox, .hatnote, .mw-empty-elt, .reference, .noprint, .navbox').forEach((n) => n.remove())
  const paragraphs = [...doc.querySelectorAll('p')].map((p) => p.textContent.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim()).filter((t) => t.length > 40).slice(0, 3)
  const page = Object.values(pics.query?.pages ?? {})[0]
  const links = (parsed.parse.links ?? []).filter((l) => l.ns === 0 && l.exists !== undefined).map((l) => l['*'])
  const wander = [...new Set(links)].sort(() => Math.random() - 0.5).slice(0, 8)
  return { title: parsed.parse.title, paragraphs, image: page?.thumbnail?.source, wander }
}

export default function WikiLens() {
  const [wiki, setWiki] = useState('wikipedia')
  const [fandom, setFandom] = useState(() => { try { return localStorage.getItem(KEY) || 'danganronpa' } catch { return 'danganronpa' } })
  const [query, setQuery] = useState('')
  const [hints, setHints] = useState([])
  const [typing, setTyping] = useState(false)
  const [page, setPage] = useState(null)
  const [state, setState] = useState('idle') // idle | loading | error
  const [error, setError] = useState('')
  const [trail, setTrail] = useState([])
  const asked = useRef(0)

  const source = wiki === 'wikipedia' ? 'wikipedia' : fandom.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.fandom\.com.*$/, '').replace(/[^a-z0-9-]/g, '')

  async function open(title, { fresh = false } = {}) {
    if (!title || !source) return
    const n = ++asked.current
    setState('loading')
    setTyping(false)
    try {
      const p = await readPage(source, title)
      if (n !== asked.current) return
      setPage({ ...p, wiki: source })
      setTrail((t) => (fresh ? [p.title] : [...t, p.title].slice(-8)))
      setState('idle')
    } catch (e) {
      if (n !== asked.current) return
      setError(e.message || 'Something went wrong')
      setState('error')
    }
  }
  async function surprise() {
    if (!source) return
    try {
      const r = await ask(source, { action: 'query', list: 'random', rnnamespace: '0', rnlimit: '1' })
      open(r.query.random[0].title, { fresh: true })
    } catch (e) { setError(e.message); setState('error') }
  }

  // Suggestions while typing
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2 || !source) return
    const t = setTimeout(() => {
      ask(source, { action: 'opensearch', search: q, limit: '6', namespace: '0' }).then((r) => setHints(r[1] ?? [])).catch(() => setHints([]))
    }, 250)
    return () => clearTimeout(t)
  }, [query, source])

  const chip = (on) => `rounded-full border px-3 py-1 font-display text-sm transition ${on ? 'border-white bg-white/10 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setWiki('wikipedia')} aria-pressed={wiki === 'wikipedia'} className={chip(wiki === 'wikipedia')}>Wikipedia</button>
        <button type="button" onClick={() => setWiki('fandom')} aria-pressed={wiki === 'fandom'} className={chip(wiki === 'fandom')}>A Fandom wiki</button>
        {wiki === 'fandom' && (
          <label className="flex items-center gap-1 text-lichen/70">
            <input value={fandom} onChange={(e) => { setFandom(e.target.value); try { localStorage.setItem(KEY, e.target.value) } catch { /* blocked */ } }}
              className="w-40 rounded-lg border border-white/15 bg-black/30 px-2 py-1 text-right text-lichen focus:border-white/40 focus:outline-none" aria-label="Which Fandom wiki" />
            <span className="font-display text-sm">.fandom.com</span>
          </label>
        )}
      </div>

      <form className="relative mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); open(hints[0] ?? query.trim(), { fresh: true }) }}>
        <input value={query} onChange={(e) => { setQuery(e.target.value); setTyping(true) }} onBlur={() => setTimeout(() => setTyping(false), 150)} placeholder="Look something up…" aria-label="Look something up"
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/30 px-4 py-2 text-lg text-lichen placeholder:text-lichen/40 focus:border-white/40 focus:outline-none" />
        <button type="submit" className="rounded-full bg-[#7dd3fc] px-5 font-display text-sm font-bold text-[#06140f] hover:brightness-110">Look</button>
        <button type="button" onClick={surprise} className={chip(false)}>🎲 Surprise me</button>
        {typing && hints.length > 0 && query.trim().length >= 2 && (
          <ul className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-white/15 bg-[#0b1220] shadow-xl">
            {hints.map((h) => (
              <li key={h}><button type="button" onClick={() => { setQuery(h); open(h, { fresh: true }) }} className="block w-full px-4 py-2 text-left text-lichen hover:bg-white/5">{h}</button></li>
            ))}
          </ul>
        )}
      </form>

      <div className="wiki-card mt-4">
        {state === 'loading' && <p className="py-10 text-center italic text-lichen/60">Peering through the lens…</p>}
        {state === 'error' && <p className="py-10 text-center italic text-red-300">{error}</p>}
        {state === 'idle' && !page && <p className="py-10 text-center italic text-lichen/55">Search for anything, or press Surprise me.</p>}
        {state === 'idle' && page && (
          <>
            {trail.length > 1 && <p className="mb-2 truncate text-sm text-lichen/45">{trail.join(' → ')}</p>}
            <div className="flex flex-col gap-4 sm:flex-row">
              {page.image && <img src={page.image} alt="" className="max-h-64 w-full rounded-xl object-cover sm:w-56" loading="lazy" referrerPolicy="no-referrer" />}
              <div className="min-w-0">
                <h3 className="font-display text-2xl font-bold text-white">{page.title}</h3>
                {page.paragraphs.length ? page.paragraphs.map((t, i) => <p key={i} className="mt-2 text-lg leading-relaxed text-lichen/85">{t}</p>)
                  : <p className="mt-2 italic text-lichen/55">This page has no opening paragraph to show.</p>}
                <a href={pageUrl(page.wiki, page.title)} target="_blank" rel="noreferrer" className="mt-3 inline-block font-display text-sm tracking-[0.2em] text-[#7dd3fc] hover:underline">READ THE WHOLE PAGE →</a>
              </div>
            </div>
            {page.wander.length > 0 && (
              <div className="mt-4">
                <p className="font-display text-xs tracking-[0.3em] text-lichen/50">WANDER FURTHER</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {page.wander.map((t) => <button key={t} type="button" onClick={() => open(t)} className={chip(false)}>{t}</button>)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
