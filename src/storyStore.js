import { useCallback, useEffect, useState } from 'react'
import { cloud } from './cloud'

// The chapters of a story: { id, story, kind ('canon': follows the game, 'extra': a scene of my own), title, body,
// position, updated_at }. With the Grove's database set up they live in the grove_story table, readable only by the
// signed-in owner, so they follow me to any device. Without it, they live in this browser.

const LOCAL = 'grove-story'
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || '[]') } catch { return [] } }
const writeLocal = (rows) => { try { localStorage.setItem(LOCAL, JSON.stringify(rows)) } catch { /* storage blocked */ } }
const byPosition = (list) => [...list].sort((a, b) => a.position - b.position)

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
    if (e) { setError(e.message); return null }
    put((rows) => [...rows, data])
    return data.id
  }, [chapters, mode, put, story])

  // Save a chapter's title, kind or words
  const update = useCallback(async (id, fields) => {
    const updated_at = new Date().toISOString()
    if (mode !== 'local') {
      const { error: e } = await cloud.from('grove_story').update({ ...fields, updated_at }).eq('id', id)
      if (e) { setError(e.message); return false }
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

  // Swap a chapter with the one before (-1) or after (1)
  const move = useCallback(async (id, dir) => {
    const i = chapters.findIndex((c) => c.id === id)
    const other = chapters[i + dir]
    if (!other) return
    const a = { id, position: other.position === chapters[i].position ? chapters[i].position + dir : other.position }
    const b = { id: other.id, position: chapters[i].position }
    if (mode !== 'local') {
      const [r1, r2] = await Promise.all([
        cloud.from('grove_story').update({ position: a.position }).eq('id', a.id),
        cloud.from('grove_story').update({ position: b.position }).eq('id', b.id),
      ])
      if (r1.error || r2.error) { setError((r1.error || r2.error).message); return }
    }
    put((rows) => rows.map((c) => (c.id === a.id ? { ...c, position: a.position } : c.id === b.id ? { ...c, position: b.position } : c)))
  }, [chapters, mode, put])

  return { mode, loaded, error, chapters, add, update, remove, move, reload: load }
}
