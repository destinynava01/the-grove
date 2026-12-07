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

// A story's bonds: pairs of cast ids, like [['robin', 'chrom']]. One row per story in grove_story_bonds (or this
// browser, without a database). Until anything's saved, it starts from the story's own pairs (fallback).
const LOCAL_BONDS = 'grove-story-bonds'
const readBonds = () => { try { return JSON.parse(localStorage.getItem(LOCAL_BONDS) || '{}') } catch { return {} } }

// The bond tracker sits beside them: { met: { id: chapter id }, ranks: { 'chrom+robin': { C: chapter id, ... } },
// custom: [{ a, b, max }] (supports I've made up) }
// (in this browser under its own key, or the same row's tracker column).
const LOCAL_TRACKER = 'grove-story-tracker'
const readTrackers = () => { try { return JSON.parse(localStorage.getItem(LOCAL_TRACKER) || '{}') } catch { return {} } }
const EMPTY_TRACKER = { met: {}, ranks: {}, custom: [] }
const asTracker = (t) => ({ met: t?.met ?? {}, ranks: t?.ranks ?? {}, custom: t?.custom ?? [] })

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
