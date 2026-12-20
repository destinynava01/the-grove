import { useCallback, useEffect, useState } from 'react'
import { cloud } from './cloud'

// The chapters of a story: { id, story, kind ('canon': follows the game, 'extra': a scene of my own, 'oneshot': a
// what-if outside the story), title, body, premise (a oneshot's what-if line),
// position, updated_at }. With the Grove's database set up they live in the grove_story table, readable only by the
// signed-in owner, so they follow me to any device. Without it, they live in this browser.

const LOCAL = 'grove-story'
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || '[]') } catch { return [] } }
const writeLocal = (rows) => { try { localStorage.setItem(LOCAL, JSON.stringify(rows)) } catch { /* storage blocked */ } }
const byPosition = (list) => [...list].sort((a, b) => a.position - b.position)
// The database not knowing oneshots yet (supabase/grove_story.sql hasn't been run again since they were added)
const plainly = (message) => (/grove_story_kind_check|premise/.test(message)
  ? 'Oneshots aren\'t set up in the database yet: run supabase/grove_story.sql again in the Grove\'s database.'
  : message)

// mode: 'local' (this device), 'cloud' (signed in), 'locked' (database set up, signed out), 'loading'
export function useStory(session, story) {
  const mode = !cloud ? 'local' : session === undefined ? 'loading' : session ? 'cloud' : 'locked'
  const [all, setAll] = useState(() => (mode === 'local' ? readLocal() : []))
  const [loaded, setLoaded] = useState(mode === 'local')
  const [error, setError] = useState('')
  const chapters = byPosition(all.filter((c) => c.story === story))

  // Keep the list in step with what's stored (and this browser's copy, without a database)
  const put = useCallback((next) => {
    setAll((prev) => {
      const rows = typeof next === 'function' ? next(prev) : next
      if (mode === 'local') writeLocal(rows)
      return rows
    })
  }, [mode])

  const load = useCallback(async () => {
    if (mode === 'local') { setAll(readLocal()); setLoaded(true); return }
    if (mode !== 'cloud') { setAll([]); setLoaded(mode === 'locked'); return }
    const { data, error: e } = await cloud.from('grove_story').select('*').eq('story', story).order('position')
    if (e) setError(e.message.includes('grove_story') ? 'The story shelf isn\'t built yet: run supabase/grove_story.sql in the Grove\'s database.' : e.message)
    else { setAll(data); setError('') }
    setLoaded(true)
  }, [mode, story])
  useEffect(() => { Promise.resolve().then(load) }, [load])

  // A new chapter at the end; gives back its id
  const add = useCallback(async (kind) => {
    const position = Math.max(-1, ...chapters.map((c) => c.position)) + 1
    const now = new Date().toISOString()
    const fresh = { story, kind, title: '', body: '', position }
    if (mode === 'local') {
      const row = { ...fresh, id: crypto.randomUUID(), created_at: now, updated_at: now }
      put((rows) => [...rows, row])
      return row.id
    }
    const { data, error: e } = await cloud.from('grove_story').insert(fresh).select().single()
    if (e) { setError(plainly(e.message)); return null }
    put((rows) => [...rows, data])
    return data.id
  }, [chapters, mode, put, story])

  // Save a chapter's title, kind or words
  const update = useCallback(async (id, fields) => {
    const updated_at = new Date().toISOString()
    if (mode !== 'local') {
      const { error: e } = await cloud.from('grove_story').update({ ...fields, updated_at }).eq('id', id)
      if (e) { setError(plainly(e.message)); return false }
    }
    put((rows) => rows.map((c) => (c.id === id ? { ...c, ...fields, updated_at } : c)))
    setError('')
    return true
  }, [mode, put])

  const remove = useCallback(async (id) => {
    if (mode !== 'local') {
      const { error: e } = await cloud.from('grove_story').delete().eq('id', id)
      if (e) { setError(e.message); return false }
    }
    put((rows) => rows.filter((c) => c.id !== id))
    return true
  }, [mode, put])

  // Swap a chapter with the one before (-1) or after (1) in `list` (the chapters, or the oneshots: each moves among
  // its own kind)
  const move = useCallback(async (id, dir, list = chapters) => {
    const i = list.findIndex((c) => c.id === id)
    const other = list[i + dir]
    if (!other) return
    const a = { id, position: other.position === list[i].position ? list[i].position + dir : other.position }
    const b = { id: other.id, position: list[i].position }
    if (mode !== 'local') {
      const [r1, r2] = await Promise.all([
        cloud.from('grove_story').update({ position: a.position }).eq('id', a.id),
        cloud.from('grove_story').update({ position: b.position }).eq('id', b.id),
      ])
      if (r1.error || r2.error) { setError((r1.error || r2.error).message); return }
    }
    put((rows) => rows.map((c) => (c.id === a.id ? { ...c, position: a.position } : c.id === b.id ? { ...c, position: b.position } : c)))
  }, [chapters, mode, put])

  // Save new words for several chapters at once ([{ id, body }]); keeps whichever saved, and says whether all did
  const saveBodies = useCallback(async (list) => {
    const updated_at = new Date().toISOString()
    let saved = list
    if (mode !== 'local') {
      const results = await Promise.all(list.map((c) => cloud.from('grove_story').update({ body: c.body, updated_at }).eq('id', c.id)))
      saved = list.filter((_, i) => !results[i].error)
      const failed = results.find((r) => r.error)
      if (failed) setError(failed.error.message)
    }
    const bodies = new Map(saved.map((c) => [c.id, c.body]))
    put((rows) => rows.map((c) => (bodies.has(c.id) ? { ...c, body: bodies.get(c.id), updated_at } : c)))
    if (saved.length === list.length) setError('')
    return saved.length === list.length
  }, [mode, put])

  // Swap every exact match of `find` for `replacement` in every chapter's words. `open` holds words newer than the
  // saved ones ({ [id]: body }, for the chapter on the desk). Gives back what each changed chapter said before (for
  // restore, to undo it), or null if a save failed.
  const replaceAll = useCallback(async (find, replacement, open = {}, list = chapters) => {
    if (!find) return []
    const changed = list.map((c) => ({ id: c.id, body: open[c.id] ?? c.body })).filter((c) => c.body.includes(find))
    const ok = await saveBodies(changed.map((c) => ({ id: c.id, body: c.body.split(find).join(replacement) })))
    return ok ? changed : null
  }, [chapters, saveBodies])

  return { mode, loaded, error, chapters, add, update, remove, move, replaceAll, restore: saveBodies, reload: load }
}

// A story's bonds: pairs of cast ids, like [['robin', 'chrom']]. One row per story in grove_story_bonds (or this
// browser, without a database). Until anything's saved, it starts from the story's own pairs (fallback).
const LOCAL_BONDS = 'grove-story-bonds'
const readBonds = () => { try { return JSON.parse(localStorage.getItem(LOCAL_BONDS) || '{}') } catch { return {} } }

// The bond tracker sits beside them: { met: { id: chapter id }, ranks: { 'chrom+robin': { C: chapter id, ... } },
// custom: [{ a, b, max }] (supports I've made up), originals: [{ id, name, parent, portrait }] (children of my own) }
// (in this browser under its own key, or the same row's tracker column).
const LOCAL_TRACKER = 'grove-story-tracker'
const readTrackers = () => { try { return JSON.parse(localStorage.getItem(LOCAL_TRACKER) || '{}') } catch { return {} } }
const EMPTY_TRACKER = { met: {}, ranks: {}, custom: [], originals: [], roster: {}, links: null, trim: null }
// links: a web of bonds of any kind ([{ id, a, b, kind, note }]), for stories that need more than one pairing each
// (Hope's Peak); null until it's first saved, so a story can start from its own
// trim: the plan for a rewrite (see Trimming.jsx), null until it's first saved
const asTracker = (t) => ({ met: t?.met ?? {}, ranks: t?.ranks ?? {}, custom: t?.custom ?? [], originals: t?.originals ?? [], roster: t?.roster ?? {}, links: t?.links ?? null, trim: t?.trim ?? null })

export function useBonds(session, story, fallback) {
  const mode = !cloud ? 'local' : session === undefined ? 'loading' : session ? 'cloud' : 'locked'
  const [pairs, setPairs] = useState(() => (mode === 'local' ? readBonds()[story] ?? fallback : fallback))
  const [tracker, setTrackerState] = useState(() => (mode === 'local' ? asTracker(readTrackers()[story]) : EMPTY_TRACKER))
  const [error, setError] = useState('')

  useEffect(() => {
    if (mode !== 'cloud') return
    let live = true
    // Every column, so the pairs still load if the tracker column hasn't been added yet
    cloud.from('grove_story_bonds').select('*').eq('story', story).maybeSingle().then(({ data, error: e }) => {
      if (!live) return
      if (e) setError(e.message.includes('grove_story_bonds') ? 'The bonds aren\'t set up yet: run supabase/grove_story.sql again in the Grove\'s database.' : e.message)
      else if (data) { setPairs(data.pairs); setTrackerState(asTracker(data.tracker)) }
    })
    return () => { live = false }
  }, [mode, story])

  // Save the whole tracker (it's small); the row keeps the current pairs if it's being made for the first time
  const setTracker = useCallback(async (next) => {
    setTrackerState(next)
    if (mode === 'local') {
      try { localStorage.setItem(LOCAL_TRACKER, JSON.stringify({ ...readTrackers(), [story]: next })) } catch { /* storage blocked */ }
      return
    }
    const { error: e } = await cloud.from('grove_story_bonds')
      .upsert({ user_id: session.user.id, story, pairs, tracker: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id,story' })
    setError(e ? (e.message.includes('tracker') ? 'The bond tracker isn\'t set up yet: run supabase/grove_story.sql again in the Grove\'s database.' : e.message) : '')
  }, [mode, pairs, session, story])

  // Pair two people (or with b null, leave a unpaired); each person has at most one partner
  const pair = useCallback(async (a, b) => {
    const next = [...pairs.filter((p) => !p.includes(a) && (!b || !p.includes(b))), ...(b ? [[a, b]] : [])]
    setPairs(next)
    if (mode === 'local') {
      const all = readBonds()
      try { localStorage.setItem(LOCAL_BONDS, JSON.stringify({ ...all, [story]: next })) } catch { /* storage blocked */ }
      return
    }
    const { error: e } = await cloud.from('grove_story_bonds')
      .upsert({ user_id: session.user.id, story, pairs: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id,story' })
    setError(e ? e.message : '')
  }, [mode, pairs, session, story])

  return { pairs, pair, tracker, setTracker, error, mode }
}

// ---- A story's notes board ----
// { id, story, kind ('note' | 'picture' | 'song' | 'link'), title, body, url, image, pinned, updated_at }. In the
// grove_story_notes table when signed in (only I can read them), or this browser without the database. A picture
// is shrunk before it's saved (shrinkPicture) and kept in the row as a data URL, so there's no file storage to set up.
const LOCAL_NOTES = 'grove-story-notes'
const readNotes = () => { try { return JSON.parse(localStorage.getItem(LOCAL_NOTES) || '[]') } catch { return [] } }
const NOTE_FIELDS = ['kind', 'title', 'body', 'url', 'image', 'pinned']
const noteFields = (n) => Object.fromEntries(NOTE_FIELDS.filter((k) => k in n).map((k) => [k, n[k]]))
const newestFirst = (list) => [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || String(b.updated_at).localeCompare(String(a.updated_at)))

export function useStoryNotes(session, story) {
  const mode = !cloud ? 'local' : session === undefined ? 'loading' : session ? 'cloud' : 'locked'
  const [notes, setNotes] = useState(() => (mode === 'local' ? newestFirst(readNotes().filter((n) => n.story === story)) : []))
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (mode === 'local') { setNotes(newestFirst(readNotes().filter((n) => n.story === story))); return }
    if (mode !== 'cloud') { setNotes([]); return }
    const { data, error: e } = await cloud.from('grove_story_notes').select('*').eq('story', story)
    if (e) setError(e.message.includes('grove_story_notes') ? 'The notes board isn\'t set up yet: run supabase/grove_story.sql again in the Grove\'s database.' : e.message)
    else { setNotes(newestFirst(data)); setError('') }
  }, [mode, story])
  useEffect(() => { Promise.resolve().then(load) }, [load])

  // A new note (no id) or changes to one
  const save = useCallback(async (note) => {
    const now = new Date().toISOString()
    if (mode === 'local') {
      const all = readNotes()
      const next = note.id
        ? all.map((n) => (n.id === note.id ? { ...n, ...noteFields(note), updated_at: now } : n))
        : [...all, { kind: 'note', title: '', body: '', url: '', image: '', pinned: false, ...noteFields(note), id: crypto.randomUUID(), story, created_at: now, updated_at: now }]
      try { localStorage.setItem(LOCAL_NOTES, JSON.stringify(next)) } catch { setError('This browser is out of room for notes (pictures take the most).'); return false }
      setNotes(newestFirst(next.filter((n) => n.story === story)))
      return true
    }
    const { error: e } = note.id
      ? await cloud.from('grove_story_notes').update({ ...noteFields(note), updated_at: now }).eq('id', note.id)
      : await cloud.from('grove_story_notes').insert({ ...noteFields(note), story })
    if (e) { setError(e.message); return false }
    await load()
    return true
  }, [mode, load, story])

  const remove = useCallback(async (id) => {
    if (mode === 'local') {
      const next = readNotes().filter((n) => n.id !== id)
      try { localStorage.setItem(LOCAL_NOTES, JSON.stringify(next)) } catch { /* storage blocked */ }
      setNotes(newestFirst(next.filter((n) => n.story === story)))
      return true
    }
    const { error: e } = await cloud.from('grove_story_notes').delete().eq('id', id)
    if (e) { setError(e.message); return false }
    await load()
    return true
  }, [mode, load, story])

  return { notes, mode, error, save, remove }
}

// A picture, shrunk to fit 1280px and re-encoded (WebP keeps transparency; JPEG if the browser can't), small enough to
// keep in a row. Gives back a data URL, or throws if the file isn't a picture the browser can read.
export async function shrinkPicture(file, { limit = 1400000, sides = [1280, 1024, 800, 640] } = {}) {
  const bitmap = await createImageBitmap(file)
  for (const [k, side] of sides.entries()) {
    const quality = 0.85 - k * 0.05
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    let url = canvas.toDataURL('image/webp', quality)
    if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/jpeg', quality)
    if (url.length <= limit) return url
  }
  throw new Error('That picture is too large to keep, even shrunk.')
}

// ---- Scripts of my own ----
// { id, story, kind ('paralogue' | 'support' | 'lines'), title, body, game_page, updated_at }: paralogues and supports
// the game never wrote, and lines added to one of its chapters (game_page). In grove_story_scripts when signed in,
// or this browser without the database. save() gives back the script's id.
const LOCAL_SCRIPTS = 'grove-story-scripts'
const readScripts = () => { try { return JSON.parse(localStorage.getItem(LOCAL_SCRIPTS) || '[]') } catch { return [] } }
const SCRIPT_FIELDS = ['kind', 'title', 'body', 'game_page']
const scriptFields = (s) => Object.fromEntries(SCRIPT_FIELDS.filter((k) => k in s).map((k) => [k, s[k]]))
const byTitle = (list) => [...list].sort((a, b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title))

export function useStoryScripts(session, story) {
  const mode = !cloud ? 'local' : session === undefined ? 'loading' : session ? 'cloud' : 'locked'
  const [scripts, setScripts] = useState(() => (mode === 'local' ? byTitle(readScripts().filter((s) => s.story === story)) : []))
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (mode === 'local') { setScripts(byTitle(readScripts().filter((s) => s.story === story))); return }
    if (mode !== 'cloud') { setScripts([]); return }
    const { data, error: e } = await cloud.from('grove_story_scripts').select('*').eq('story', story)
    if (e) setError(e.message.includes('grove_story_scripts') ? 'Scripts of your own aren\'t set up yet: run supabase/grove_story.sql again in the Grove\'s database.' : e.message)
    else { setScripts(byTitle(data)); setError('') }
  }, [mode, story])
  useEffect(() => { Promise.resolve().then(load) }, [load])

  // A new script (no id), or several at once (import), or changes to one; gives back the (first) id
  const save = useCallback(async (input) => {
    const list = Array.isArray(input) ? input : [input]
    const now = new Date().toISOString()
    if (mode === 'local') {
      let all = readScripts()
      const ids = []
      for (const s of list) {
        if (s.id) { all = all.map((x) => (x.id === s.id ? { ...x, ...scriptFields(s), updated_at: now } : x)); ids.push(s.id) }
        else { const id = crypto.randomUUID(); all.push({ kind: 'support', title: '', body: '', game_page: '', ...scriptFields(s), id, story, created_at: now, updated_at: now }); ids.push(id) }
      }
      try { localStorage.setItem(LOCAL_SCRIPTS, JSON.stringify(all)) } catch { setError('This browser is out of room for scripts.'); return null }
      setScripts(byTitle(all.filter((x) => x.story === story)))
      return ids[0]
    }
    const fresh = list.filter((s) => !s.id).map((s) => ({ ...scriptFields(s), story }))
    let id = null
    if (fresh.length) {
      const { data, error: e } = await cloud.from('grove_story_scripts').insert(fresh).select('id')
      if (e) { setError(e.message); return null }
      id = data[0]?.id ?? null
    }
    for (const s of list.filter((x) => x.id)) {
      const { error: e } = await cloud.from('grove_story_scripts').update({ ...scriptFields(s), updated_at: now }).eq('id', s.id)
      if (e) { setError(e.message); return null }
      id ??= s.id
    }
    await load()
    return id
  }, [mode, load, story])

  const remove = useCallback(async (id) => {
    if (mode === 'local') {
      const all = readScripts().filter((s) => s.id !== id)
      try { localStorage.setItem(LOCAL_SCRIPTS, JSON.stringify(all)) } catch { /* storage blocked */ }
      setScripts(byTitle(all.filter((s) => s.story === story)))
      return true
    }
    const { error: e } = await cloud.from('grove_story_scripts').delete().eq('id', id)
    if (e) { setError(e.message); return false }
    await load()
    return true
  }, [mode, load, story])

  return { scripts, error, save, remove }
}

// Sharing a story with a friend: one secret link per story (#/read/<token>), made and ended by its owner.
// token: the link's secret, or null when the story isn't shared; ready: false until we know which.
export function useShare(session, story) {
  const on = Boolean(cloud && session)
  const [token, setToken] = useState(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const missing = (e) => (e.message.includes('grove_story_shares') ? "Sharing isn't set up yet: run supabase/grove_story.sql in the Grove's database." : e.message)
  useEffect(() => {
    if (!on) return
    cloud.from('grove_story_shares').select('token').eq('story', story).maybeSingle().then(({ data, error: e }) => {
      if (e) setError(missing(e))
      else setToken(data?.token ?? null)
      setReady(true)
    })
  }, [on, story])
  const share = useCallback(async () => {
    const { data, error: e } = await cloud.from('grove_story_shares').insert({ story }).select('token').single()
    if (e) { setError(missing(e)); return }
    setToken(data.token)
    setError('')
  }, [story])
  const unshare = useCallback(async () => {
    const { error: e } = await cloud.from('grove_story_shares').delete().eq('story', story)
    if (e) { setError(missing(e)); return }
    setToken(null)
    setError('')
  }, [story])
  return { on, token, ready, error, share, unshare }
}

// A shared story, as a friend with the link reads it: its written chapters, in order (or an error to show)
export async function readShared(token) {
  if (!cloud) return { error: 'This copy of the Grove has no database to read from.' }
  const { data, error } = await cloud.rpc('grove_read_shared', { share: token })
  if (error) return { error: /uuid/i.test(error.message) ? "This link isn't quite right. Check it was copied in full." : error.message }
  return { chapters: data.map((c) => ({ ...c, id: String(c.chapter_position), position: c.chapter_position })) }
}
