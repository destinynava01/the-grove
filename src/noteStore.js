import { useCallback, useEffect, useState } from 'react'
import { cloud } from './cloud'

// Notes: { id, section, title, body, color, pinned, created_at, updated_at }
// With the Grove's database set up, notes live there and only the signed-in owner can read them (row-level security).
// Without it, they live in this browser.

export const NOTE_COLORS = {
  moss: { name: 'Moss', hex: '#86efac' },
  ember: { name: 'Ember', hex: '#fde68a' },
  rose: { name: 'Rose', hex: '#f9a8d4' },
  sky: { name: 'Sky', hex: '#7dd3fc' },
  violet: { name: 'Violet', hex: '#c4b5fd' },
  moon: { name: 'Moon', hex: '#e2e8f0' },
}

const LOCAL = 'grove-notes'
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || '[]') } catch { return [] } }
const writeLocal = (notes) => { try { localStorage.setItem(LOCAL, JSON.stringify(notes)) } catch { /* storage blocked */ } }
const order = (list) => [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || String(b.updated_at).localeCompare(String(a.updated_at)))
const FIELDS = ['section', 'title', 'body', 'color', 'pinned']
const pickFields = (n) => Object.fromEntries(FIELDS.map((k) => [k, n[k]]))

// The signed-in session: undefined while checking, null when signed out (or when there's no database)
export function useSession() {
  const [session, setSession] = useState(cloud ? undefined : null)
  useEffect(() => {
    if (!cloud) return
    cloud.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = cloud.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

// mode: 'local' (this device), 'cloud' (signed in), 'locked' (database set up, signed out), 'loading'
export function useNotes(session) {
  const mode = !cloud ? 'local' : session === undefined ? 'loading' : session ? 'cloud' : 'locked'
  const [notes, setNotes] = useState(() => (mode === 'local' ? order(readLocal()) : []))
  const [error, setError] = useState('')
  const [localCount, setLocalCount] = useState(() => readLocal().length)

  const load = useCallback(async () => {
    if (mode === 'local') { setNotes(order(readLocal())); return }
    if (mode !== 'cloud') { setNotes([]); return }
    const { data, error: e } = await cloud.from('grove_notes').select('*').order('updated_at', { ascending: false })
    if (e) setError(e.message)
    else { setNotes(order(data)); setError('') }
  }, [mode])
  useEffect(() => { load() }, [load])

  const save = useCallback(async (note) => {
    const now = new Date().toISOString()
    if (mode === 'local') {
      const list = readLocal()
      const next = note.id
        ? list.map((n) => (n.id === note.id ? { ...n, ...pickFields(note), updated_at: now } : n))
        : [...list, { ...pickFields(note), id: crypto.randomUUID(), created_at: now, updated_at: now }]
      writeLocal(next)
      setLocalCount(next.length)
      setNotes(order(next))
      return true
    }
    const req = note.id
      ? cloud.from('grove_notes').update({ ...pickFields(note), updated_at: now }).eq('id', note.id)
      : cloud.from('grove_notes').insert(pickFields(note))
    const { error: e } = await req
    if (e) { setError(e.message); return false }
    await load()
    return true
  }, [mode, load])

  const remove = useCallback(async (id) => {
    if (mode === 'local') {
      const next = readLocal().filter((n) => n.id !== id)
      writeLocal(next)
      setLocalCount(next.length)
      setNotes(order(next))
      return true
    }
    const { error: e } = await cloud.from('grove_notes').delete().eq('id', id)
    if (e) { setError(e.message); return false }
    await load()
    return true
  }, [mode, load])

  // Notes written on this device before the database was set up: move them into the cloud
  const importLocal = useCallback(async () => {
    const list = readLocal()
    if (mode !== 'cloud' || !list.length) return
    const { error: e } = await cloud.from('grove_notes').insert(list.map((n) => ({ ...pickFields(n), created_at: n.created_at, updated_at: n.updated_at })))
    if (e) { setError(e.message); return }
    writeLocal([])
    setLocalCount(0)
    await load()
  }, [mode, load])

  return { notes, mode, error, save, remove, importLocal, localCount: mode === 'cloud' ? localCount : 0 }
}
