import { useState } from 'react'
import { shrinkPicture } from './storyStore'

// The story's notes board, beside the pages: notes to keep, pictures for a vision board, songs that sound like a
// scene, and any other links. Pinned ones first, then the newest.

const KINDS = {
  note: { label: 'Note', plural: 'Notes', mark: '✎', color: '#fde68a' },
  picture: { label: 'Picture', plural: 'Vision board', mark: '◐', color: '#f9a8d4' },
  song: { label: 'Song', plural: 'Songs', mark: '♪', color: '#7dd3fc' },
  link: { label: 'Link', plural: 'Links', mark: '↗', color: '#86efac' },
}

// Only web addresses open or embed (never javascript: and the like)
const webUrl = (u) => { try { const x = new URL(u.trim()); return x.protocol === 'https:' || x.protocol === 'http:' ? x : null } catch { return null } }
const host = (u) => webUrl(u)?.hostname.replace(/^www\./, '') ?? ''

// A player for YouTube and Spotify links; others just open
function embedOf(u) {
  const x = webUrl(u)
  if (!x) return null
  const h = x.hostname.replace(/^(www|m|music)\./, '')
  let yt = null
  if (h === 'youtu.be') yt = x.pathname.slice(1)
  else if (h === 'youtube.com') yt = x.searchParams.get('v') ?? x.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
  if (yt && /^[\w-]{6,20}$/.test(yt)) return { src: `https://www.youtube-nocookie.com/embed/${yt}`, height: 200 }
  const sp = h === 'open.spotify.com' && x.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/)
  if (sp) return { src: `https://open.spotify.com/embed/${sp[1]}/${sp[2]}`, height: sp[1] === 'track' ? 152 : 352 }
  return null
}

export function StoryNotes({ api }) {
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null) // a note, or { kind } for a new one
  const shown = api.notes.filter((n) => filter === 'all' || n.kind === filter)
  const count = (k) => api.notes.filter((n) => n.kind === k).length

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-2xl text-lg italic text-lichen/75">Everything to keep beside the story: notes, pictures for the vision board, songs that sound like a scene, and links.</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(KINDS).map(([k, v]) => (
            <button key={k} type="button" onClick={() => setEditing({ kind: k })}
              className="rounded-full border px-3 py-1.5 font-display text-sm tracking-wide transition hover:bg-white/5" style={{ borderColor: `${v.color}66`, color: v.color }}>
              + {v.label}
            </button>
          ))}
        </div>
      </div>
      {api.error && <p className="mt-4 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{api.error}</p>}

      <div className="mt-5 flex flex-wrap gap-1" role="tablist" aria-label="Show">
        {[['all', 'Everything', api.notes.length], ...Object.entries(KINDS).map(([k, v]) => [k, v.plural, count(k)])].map(([k, label, n]) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
            className={`rounded-full px-3 py-1 font-display text-sm tracking-wide transition ${filter === k ? 'bg-white/15 text-white' : 'text-lichen/60 hover:text-white'}`}>
            {label} <span className="text-lichen/40">{n}</span>
          </button>
        ))}
      </div>

      {shown.length === 0
        ? <p className="mt-8 text-lg italic text-lichen/50">{api.notes.length ? 'Nothing of this kind yet.' : 'The board is empty. Pin up a first thought, picture or song.'}</p>
        : (
          <div className={`mt-5 gap-4 ${filter === 'picture' ? 'columns-2 sm:columns-3 lg:columns-4' : 'columns-1 sm:columns-2 lg:columns-3'}`}>
            {shown.map((n) => <Card key={n.id} note={n} onOpen={() => setEditing(n)} onPin={() => api.save({ id: n.id, pinned: !n.pinned })} />)}
          </div>
        )}
      {editing && <Editor note={editing} api={api} onClose={() => setEditing(null)} />}
    </section>
  )
}

function Card({ note, onOpen, onPin }) {
  const k = KINDS[note.kind] ?? KINDS.note
  const [playing, setPlaying] = useState(false)
  const picture = note.image || (note.kind === 'picture' && webUrl(note.url) ? note.url : '')
  const embed = note.kind === 'song' ? embedOf(note.url) : null
  const link = webUrl(note.url)
  return (
    <article className="mb-4 break-inside-avoid overflow-hidden rounded-2xl border bg-night/60 backdrop-blur-sm" style={{ borderColor: `${k.color}33` }}>
      {picture && <button type="button" onClick={onOpen} className="block w-full" aria-label={`Open ${note.title || 'picture'}`}><img src={picture} alt={note.title} loading="lazy" className="w-full" /></button>}
      <div className="p-3">
        <div className="flex items-start gap-2">
          <span style={{ color: k.color }} aria-hidden="true">{k.mark}</span>
          <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left font-display text-base font-bold text-white hover:underline">
            {note.title || <span className="italic font-normal text-lichen/50">{picture ? 'Untitled' : k.label}</span>}
          </button>
          <button type="button" onClick={onPin} aria-pressed={note.pinned} title={note.pinned ? 'Unpin' : 'Pin to the top'}
            className={`text-sm ${note.pinned ? 'text-ember' : 'text-lichen/30 hover:text-lichen/70'}`}>{note.pinned ? '★' : '☆'}</button>
        </div>
        {note.body && <p className="mt-1.5 line-clamp-[12] whitespace-pre-wrap text-base leading-snug text-lichen/80">{note.body}</p>}
        {note.kind !== 'picture' && link && (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            {embed && !playing && <button type="button" onClick={() => setPlaying(true)} className="rounded-full border border-sky-200/40 px-3 py-0.5 text-sky-100 hover:bg-sky-200/10">▶ Play here</button>}
            <a href={link.href} target="_blank" rel="noreferrer" className="truncate text-lichen/55 underline hover:text-lichen">{host(note.url)} ↗</a>
          </div>
        )}
        {playing && embed && (
          <iframe src={embed.src} title={note.title || 'Song'} height={embed.height} className="mt-2 w-full rounded-lg border-0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
        )}
      </div>
    </article>
  )
}

function Editor({ note, api, onClose }) {
  const [draft, setDraft] = useState({ kind: 'note', title: '', body: '', url: '', image: '', pinned: false, ...note })
  const [busy, setBusy] = useState('')
  const [problem, setProblem] = useState('')
  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }))
  const k = KINDS[draft.kind] ?? KINDS.note
  const needsUrl = draft.kind === 'song' || draft.kind === 'link'
  const preview = draft.image || (draft.kind === 'picture' && webUrl(draft.url) ? draft.url : '')

  async function takePicture(file) {
    if (!file) return
    setBusy('Shrinking the picture…'); setProblem('')
    try { set('image', await shrinkPicture(file)) } catch (e) { setProblem(e.message || 'That file isn\'t a picture this browser can read.') }
    setBusy('')
  }
  async function keep() {
    if (draft.url && !webUrl(draft.url)) { setProblem('That link needs to be a web address (starting with https://).'); return }
    if (needsUrl && !draft.url) { setProblem(`A ${k.label.toLowerCase()} needs its link.`); return }
    if (draft.kind === 'picture' && !preview) { setProblem('Choose a picture, or paste a link to one.'); return }
    setBusy('Saving…')
    if (await api.save(draft)) onClose()
    setBusy('')
  }
  async function letGo() {
    if (!window.confirm('Take this off the board? It can\'t be brought back.')) return
    if (await api.remove(note.id)) onClose()
  }
  const field = 'mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-lg text-lichen focus:border-white/40 focus:outline-none'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label={note.id ? 'Edit' : `New ${k.label.toLowerCase()}`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}
      onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f && draft.kind === 'picture') { e.preventDefault(); takePicture(f) } }}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/15 bg-[#070c1c] p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-1">
            {Object.entries(KINDS).map(([kk, v]) => (
              <button key={kk} type="button" onClick={() => set('kind', kk)} aria-pressed={draft.kind === kk}
                className={`rounded-full px-3 py-1 font-display text-xs tracking-wide ${draft.kind === kk ? 'text-[#14100a]' : 'text-lichen/60 hover:text-lichen'}`}
                style={draft.kind === kk ? { background: v.color } : undefined}>{v.mark} {v.label}</button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-lichen/50 hover:text-lichen" aria-label="Close">×</button>
        </div>

        {draft.kind === 'picture' && (
          <div className="mt-4">
            {preview && <img src={preview} alt="" className="max-h-64 w-full rounded-lg object-contain" />}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-full border border-[#f9a8d4]/50 px-4 py-1.5 font-display text-sm tracking-wide text-[#f9a8d4] hover:bg-[#f9a8d4]/10"
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); takePicture(e.dataTransfer.files[0]) }}>
                {draft.image ? 'Choose another' : 'Choose a picture'}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => takePicture(e.target.files[0])} />
              </label>
              {draft.image && <button type="button" onClick={() => set('image', '')} className="text-sm text-lichen/50 hover:text-lichen">Remove it</button>}
              <span className="text-sm italic text-lichen/45">or paste one, or a link below</span>
            </div>
          </div>
        )}

        <input value={draft.title} onChange={(e) => set('title', e.target.value)} maxLength={160} autoFocus={draft.kind !== 'picture'}
          placeholder={draft.kind === 'song' ? 'Song (and what it\'s for)' : draft.kind === 'picture' ? 'Caption' : 'Title'} className={`${field} mt-4`} aria-label="Title" />
        {(needsUrl || (draft.kind === 'picture' && !draft.image)) && (
          <input value={draft.url} onChange={(e) => set('url', e.target.value)} maxLength={2000} inputMode="url"
            placeholder={draft.kind === 'song' ? 'Link (YouTube or Spotify plays here)' : draft.kind === 'picture' ? 'Or a link to a picture' : 'https://…'} className={`${field} mt-3`} aria-label="Link" />
        )}
        <textarea value={draft.body} onChange={(e) => set('body', e.target.value)} maxLength={20000} rows={draft.kind === 'note' ? 8 : 3}
          placeholder={draft.kind === 'note' ? 'What to remember…' : 'Why it belongs here (optional)'} className={`${field} mt-3 resize-y`} aria-label="Words" />

        {(problem || busy) && <p className={`mt-3 ${problem ? 'text-red-300' : 'italic text-lichen/60'}`}>{problem || busy}</p>}
        <div className="mt-5 flex items-center gap-3">
          <button type="button" onClick={keep} disabled={Boolean(busy)}
            className="rounded-full bg-ember px-5 py-2 font-display font-bold tracking-wide text-[#1a1404] hover:brightness-110 disabled:opacity-50">{note.id ? 'Save' : 'Pin it up'}</button>
          <label className="flex items-center gap-1.5 text-lichen/70"><input type="checkbox" checked={draft.pinned} onChange={(e) => set('pinned', e.target.checked)} className="accent-amber-300" /> Pinned</label>
          {note.id && <button type="button" onClick={letGo} className="ml-auto text-sm text-lichen/50 hover:text-red-300">Take it down</button>}
        </div>
      </div>
    </div>
  )
}
