import { useCallback, useEffect, useState } from 'react'
import { cloud } from './cloud'
import { MONARCHS } from './monarchLore'

// The monarchs' notes, editable on the site. They live in the grove_lore table: anyone can read them, only the
// signed-in owner can change them. Until the table has anything in it (or if it isn't there yet), the notes written
// in monarchLore.js are shown instead, and the first edit copies those into the table to start from.

const defaultRows = () => MONARCHS.flatMap((m) => [
  ...m.notes.map(([heading, body], i) => ({ monarch: m.id, kind: 'note', heading, body, position: i })),
  ...m.spoilers.map(([heading, body], i) => ({ monarch: m.id, kind: 'spoiler', heading, body, position: i })),
])

export function useLore(session) {
  const [rows, setRows] = useState(null) // null: show the built-in notes
  const [ready, setReady] = useState(false) // the table is there
  const [problem, setProblem] = useState('')

  const load = useCallback(async () => {
    if (!cloud) return null
    const { data, error } = await cloud.from('grove_lore').select('*').order('position')
    if (error) { setReady(false); return null }
    setReady(true)
    setRows(data.length ? data : null)
    return data
  }, [])
  useEffect(() => { Promise.resolve().then(load) }, [load, session?.user?.id])

  const canEdit = ready && Boolean(session)
  const fail = (error) => { setProblem(error.message); return false }

  // The first edit copies the built-in notes into the table
  async function start() {
    if (rows) return true
    const { error } = await cloud.from('grove_lore').insert(defaultRows())
    if (error) return fail(error)
    await load()
    return true
  }
  async function save(id, heading, body) {
    const { error } = await cloud.from('grove_lore').update({ heading, body, updated_at: new Date().toISOString() }).eq('id', id)
    if (error) return fail(error)
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, heading, body } : r)))
    return true
  }
  async function add(monarch, kind) {
    const last = Math.max(-1, ...(rows ?? []).filter((r) => r.monarch === monarch && r.kind === kind).map((r) => r.position))
    const { data, error } = await cloud.from('grove_lore').insert({ monarch, kind, heading: kind === 'spoiler' ? 'A new spoiler' : 'A new note', body: '', position: last + 1 }).select().single()
    if (error) return fail(error)
    setRows((rs) => [...rs, data])
    return data.id
  }
  async function remove(id) {
    const { error } = await cloud.from('grove_lore').delete().eq('id', id)
    if (error) return fail(error)
    setRows((rs) => rs.filter((r) => r.id !== id))
    return true
  }
  // Swap a note with its neighbour above (-1) or below (1)
  async function move(id, dir) {
    const row = rows.find((r) => r.id === id)
    const list = rows.filter((r) => r.monarch === row.monarch && r.kind === row.kind).sort((a, b) => a.position - b.position)
    const i = list.findIndex((r) => r.id === id)
    const other = list[i + dir]
    if (!other) return
    const a = { id: row.id, position: other.position === row.position ? row.position + dir : other.position }
    const b = { id: other.id, position: row.position }
    const [r1, r2] = await Promise.all([
      cloud.from('grove_lore').update({ position: a.position }).eq('id', a.id),
      cloud.from('grove_lore').update({ position: b.position }).eq('id', b.id),
    ])
    if (r1.error || r2.error) return fail(r1.error || r2.error)
    setRows((rs) => rs.map((r) => (r.id === a.id ? { ...r, position: a.position } : r.id === b.id ? { ...r, position: b.position } : r)))
  }

  // The notes (or spoilers) for one monarch, in order: { id, heading, body }
  function notesFor(monarch, kind) {
    if (rows) return rows.filter((r) => r.monarch === monarch && r.kind === kind).sort((a, b) => a.position - b.position)
    const m = MONARCHS.find((x) => x.id === monarch)
    return (kind === 'note' ? m.notes : m.spoilers).map(([heading, body], i) => ({ id: `${monarch}-${kind}-${i}`, heading, body }))
  }

  return { ready, canEdit, problem, clearProblem: () => setProblem(''), notesFor, start, save, add, remove, move }
}
