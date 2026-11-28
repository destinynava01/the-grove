import { useEffect, useRef, useState } from 'react'
import { cloud } from './cloud'
import { NOTE_COLORS } from './noteStore'

// Notes look like glowing parchment leaves pinned in the forest. Click one to edit it.

const PLACE_NAMES = { journal: 'The Journal', workshop: 'The Workshop', memories: 'The Memory Glade', wishes: 'The Starfall Well' }
const tilt = (id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((Math.abs(h) % 7) - 3) * 0.5 }
const when = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return '' } }

// A board of notes for one place (or every place, in the Journal)
export function NoteBoard({ api, section, notes, heading = 'Notes', emptyText, showPlace = false }) {
  const [editing, setEditing] = useState(null) // a note, or { section } for a new one
  if (api.mode === 'loading') return <p className="mt-6 text-lichen/60 italic">Listening to the trees…</p>
  if (api.mode === 'locked') return <Sealed />
  const list = notes ?? api.notes.filter((n) => n.section === section)
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold tracking-wide text-white">{heading}</h2>
        <button type="button" onClick={() => setEditing({ section: section ?? 'journal', color: 'moss' })}
          className="rounded-full border border-moss/40 bg-moss/10 px-5 py-2 font-display text-sm tracking-wide text-moss transition hover:bg-moss/20 hover:text-white">
          ✒️ Leave a note
        </button>
      </div>
      {api.error && <p className="mt-3 rounded-lg bg-red-950/60 px-3 py-2 text-red-200">{api.error}</p>}
      {api.localCount > 0 && <ImportLocal api={api} />}
      {list.length === 0
        ? <p className="mt-6 text-lg italic text-lichen/60">{emptyText ?? 'No notes here yet. The page is blank and the ink is fresh.'}</p>
        : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((n) => <NoteCard key={n.id} note={n} showPlace={showPlace} onOpen={() => setEditing(n)} />)}
          </div>
        )}
      {editing && <NoteEditor note={editing} api={api} onClose={() => setEditing(null)} />}
    </section>
  )
}

export function NoteCard({ note, onOpen, showPlace }) {
  const color = NOTE_COLORS[note.color]?.hex ?? NOTE_COLORS.moss.hex
  return (
    <button type="button" onClick={onOpen} className="leaf group text-left" style={{ '--leaf': color, '--tilt': `${tilt(note.id)}deg` }}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-lg font-bold leading-snug text-white">{note.title || 'Untitled'}</h3>
        {note.pinned && <span title="Pinned" aria-label="Pinned">📌</span>}
      </div>
      {note.body && <p className="mt-2 line-clamp-6 whitespace-pre-wrap text-lg leading-snug text-lichen/85">{note.body}</p>}
      <p className="mt-auto pt-4 font-display text-[0.7rem] tracking-[0.2em] text-lichen/50">
        {showPlace && <span style={{ color }}>{PLACE_NAMES[note.section]?.toUpperCase() ?? 'JOURNAL'} · </span>}
        {when(note.updated_at).toUpperCase()}
      </p>
    </button>
  )
}

export function NoteEditor({ note, api, onClose }) {
  const [draft, setDraft] = useState({ title: '', body: '', color: 'moss', pinned: false, section: 'journal', ...note })
  const [busy, setBusy] = useState(false)
  const titleRef = useRef(null)
  useEffect(() => {
    titleRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  async function save() {
    if (!draft.title.trim() && !draft.body.trim()) return onClose()
    setBusy(true)
    const ok = await api.save(draft)
    setBusy(false)
    if (ok) onClose()
  }
  async function remove() {
    if (!window.confirm('Let this note go? It can\'t be brought back.')) return
    setBusy(true)
    const ok = await api.remove(draft.id)
    setBusy(false)
    if (ok) onClose()
  }
  const color = NOTE_COLORS[draft.color]?.hex
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={draft.id ? 'Edit note' : 'New note'}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="leaf-editor my-auto w-full max-w-xl" style={{ '--leaf': color }}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save() }}>
        <input ref={titleRef} value={draft.title} onChange={(e) => set('title', e.target.value)} maxLength={120} placeholder="A title"
          className="w-full bg-transparent font-display text-2xl font-bold text-white placeholder:text-lichen/40 focus:outline-none" aria-label="Title" />
        <textarea value={draft.body} onChange={(e) => set('body', e.target.value)} rows={9} maxLength={20000} placeholder="Write anything: an idea, a memory, a thing to try…"
          className="mt-3 w-full resize-y rounded-lg border border-white/10 bg-black/25 p-3 text-lg leading-relaxed text-lichen placeholder:text-lichen/35 focus:border-white/30 focus:outline-none" aria-label="Note" />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {Object.entries(NOTE_COLORS).map(([id, c]) => (
            <button key={id} type="button" onClick={() => set('color', id)} title={c.name} aria-label={`${c.name} ink`} aria-pressed={draft.color === id}
              className={`h-7 w-7 rounded-full border-2 transition ${draft.color === id ? 'scale-110 border-white' : 'border-transparent opacity-70 hover:opacity-100'}`}
              style={{ background: c.hex, boxShadow: draft.color === id ? `0 0 14px ${c.hex}` : 'none' }} />
          ))}
          <label className="ml-auto flex items-center gap-2 font-display text-sm text-lichen/80">
            <input type="checkbox" checked={draft.pinned} onChange={(e) => set('pinned', e.target.checked)} className="h-4 w-4 accent-emerald-400" /> Pin to the top
          </label>
        </div>
        <label className="mt-4 flex items-center gap-3 font-display text-sm text-lichen/80">
          Leave it in
          <select value={draft.section} onChange={(e) => set('section', e.target.value)} className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-lichen focus:outline-none">
            {Object.entries(PLACE_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy} onClick={save} className="rounded-full px-6 py-2.5 font-display font-bold tracking-wide text-[#06140f] transition hover:brightness-110 disabled:opacity-50" style={{ background: color }}>
            {busy ? 'Saving…' : draft.id ? 'Save' : 'Pin it to the tree'}
          </button>
          <button type="button" onClick={onClose} className="rounded-full border border-white/20 px-5 py-2.5 font-display text-lichen/80 hover:bg-white/5">Cancel</button>
          {draft.id && <button type="button" disabled={busy} onClick={remove} className="ml-auto font-display text-sm text-red-300/80 hover:text-red-200">Let it go</button>}
        </div>
        <p className="mt-3 text-sm italic text-lichen/40">Ctrl + Enter saves · Esc closes</p>
      </div>
    </div>
  )
}

function ImportLocal({ api }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3">
      <p className="text-lichen">{api.localCount} note{api.localCount === 1 ? '' : 's'} on this device {api.localCount === 1 ? 'isn\'t' : 'aren\'t'} in your journal yet.</p>
      <button type="button" onClick={api.importLocal} className="rounded-full bg-ember px-4 py-1.5 font-display text-sm font-bold text-[#1a1404]">Bring {api.localCount === 1 ? 'it' : 'them'} in</button>
    </div>
  )
}

// Signed out (with the database set up): the journal is sealed until the owner signs in
export function Sealed() {
  return (
    <section className="mx-auto mt-10 max-w-md rounded-2xl border border-moss/20 bg-night/60 p-6 text-center backdrop-blur-sm">
      <p className="text-4xl" aria-hidden="true">🔒</p>
      <h2 className="mt-2 font-display text-2xl font-bold text-white">The journal is sealed</h2>
      <p className="mt-1 italic text-lichen/70">Only the keeper of the Grove can read these notes.</p>
      <SignIn />
    </section>
  )
}

export function SignIn() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function send(e) {
    e.preventDefault()
    setBusy(true); setError('')
    const { error: err } = await cloud.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } })
    setBusy(false)
    if (err) setError(err.message)
    else setSent(true)
  }
  async function verify(e) {
    e.preventDefault()
    setBusy(true); setError('')
    const { error: err } = await cloud.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (err) setError(err.message)
  }
  const field = 'w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-center text-lg text-lichen focus:border-moss/60 focus:outline-none'
  return (
    <form onSubmit={sent ? verify : send} className="mt-5 space-y-3">
      {!sent
        ? <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your email" className={field} aria-label="Email" />
        : <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" placeholder="the code from the email" className={`${field} tracking-[0.3em]`} aria-label="Code from the email" />}
      <button type="submit" disabled={busy} className="w-full rounded-full bg-moss px-5 py-2.5 font-display font-bold text-[#06140f] hover:brightness-110 disabled:opacity-50">
        {busy ? '…' : sent ? 'Unseal it' : 'Send me a key'}
      </button>
      {sent && <p className="text-sm italic text-lichen/60">Check your email: click the link, or type the code here.</p>}
      {error && <p className="text-sm text-red-300">{error}</p>}
    </form>
  )
}
