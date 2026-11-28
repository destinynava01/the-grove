import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion } from './travelerLook'

// The traveler walks along a winding path (an SVG <path>), so where they are is just how far along it they've gone.
export const HOME_Y = 104
const KEY_SPEED = 300 // pixels a second when walking with the keys

// Turns a list of points into a path with rounded corners
export function roundedPath(pts, radius) {
  let d = `M${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]]
    const l1 = Math.hypot(b.x - a.x, b.y - a.y)
    const l2 = Math.hypot(c.x - b.x, c.y - b.y)
    if (!l1 || !l2) continue
    const r = Math.min(radius, l1 / 2, l2 / 2)
    d += ` L${b.x + ((a.x - b.x) * r) / l1} ${b.y + ((a.y - b.y) * r) / l1} Q${b.x} ${b.y} ${b.x + ((c.x - b.x) * r) / l2} ${b.y + ((c.y - b.y) * r) / l2}`
  }
  const z = pts[pts.length - 1]
  return `${d} L${z.x} ${z.y}`
}

export function usePathWalker(pathRef, d, onMove) {
  const el = useRef(null)
  const moved = useRef(onMove)
  useEffect(() => { moved.current = onMove })
  const [pose, setPose] = useState({ walking: false, facing: 1, entering: false })
  const st = useRef({ L: 0, target: null, then: null, keys: null, speed: KEY_SPEED, raf: 0, last: 0, busy: false, facing: 1 })

  const point = (L) => pathRef.current.getPointAtLength(L)
  const total = () => pathRef.current?.getTotalLength() ?? 0
  const put = () => {
    if (!pathRef.current || !el.current) return null
    const s = st.current
    s.L = Math.min(Math.max(s.L, 0), total())
    const p = point(s.L)
    el.current.style.transform = `translate(${p.x}px, ${p.y}px)`
    return p
  }
  // Keep the traveler on the path when it's redrawn (say, the window changes size)
  useLayoutEffect(() => { put() }, [d]) // eslint-disable-line react-hooks/exhaustive-deps

  const halt = () => {
    const s = st.current
    cancelAnimationFrame(s.raf)
    s.raf = 0
    setPose((p) => (p.walking ? { ...p, walking: false } : p))
  }
  useEffect(() => () => cancelAnimationFrame(st.current.raf), [])

  function tick(now) {
    const s = st.current
    if (!pathRef.current) return halt()
    const dt = Math.min(0.05, (now - s.last) / 1000)
    s.last = now
    let dir = 0
    let step = 0
    if (s.keys) {
      // A key moves you along the path in whichever direction best matches it
      const a = point(Math.max(0, s.L - 3))
      const b = point(Math.min(total(), s.L + 3))
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const dot = ((b.x - a.x) * s.keys.x + (b.y - a.y) * s.keys.y) / len
      dir = Math.abs(dot) > 0.3 ? Math.sign(dot) : s.keys.x + s.keys.y > 0 ? 1 : -1
      step = KEY_SPEED * dt
    } else if (s.target !== null) {
      const left = s.target - s.L
      dir = Math.sign(left)
      step = Math.min(Math.abs(left), s.speed * dt)
    }
    if (!dir) {
      const then = s.then
      s.target = null
      s.then = null
      halt()
      then?.()
      return
    }
    const before = point(s.L)
    s.L = Math.min(Math.max(s.L + dir * step, 0), total())
    const p = put()
    if (Math.abs(p.x - before.x) > 0.3) {
      const facing = p.x < before.x ? -1 : 1
      if (facing !== s.facing) { s.facing = facing; setPose((q) => ({ ...q, facing })) }
    }
    moved.current?.(s.L, p, Boolean(s.keys))
    s.raf = requestAnimationFrame(tick)
  }

  function run() {
    const s = st.current
    if (s.raf) return
    s.last = performance.now()
    setPose((p) => ({ ...p, walking: true, entering: false }))
    s.raf = requestAnimationFrame(tick)
  }

  // Walk to a spot on the path (a length along it), then do `then`
  function walkTo(L, then) {
    const s = st.current
    if (s.busy || !pathRef.current) return
    s.keys = null
    s.target = Math.min(Math.max(L, 0), total())
    s.then = then
    if (reducedMotion()) {
      s.L = s.target
      put()
      s.target = null
      s.then = null
      halt()
      then?.()
      return
    }
    s.speed = Math.max(320, Math.abs(s.target - s.L) / 1.6) // never more than about a second and a half
    run()
  }
  // Appear somewhere on the path straight away
  function jump(L) { st.current.L = L; put() }

  function setKeys(vec) {
    const s = st.current
    if (s.busy) return
    s.keys = vec
    if (vec) { s.target = null; s.then = null; run() }
  }

  function enter(then) {
    const s = st.current
    s.busy = true
    s.keys = null
    halt()
    setPose((p) => ({ ...p, entering: true }))
    setTimeout(() => { s.busy = false; then() }, reducedMotion() ? 0 : 450)
  }

  return { el, pose, st, walkTo, jump, setKeys, enter }
}

// Arrow keys (or W A S D) walk the traveler; Enter or Space does whatever onAction says (say, go through a portal)
const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }

export function useArrowKeys({ walker, enabled, onAction }) {
  const latest = useRef({ walker, onAction })
  useEffect(() => { latest.current = { walker, onAction } })
  useEffect(() => {
    if (!enabled) return
    const held = new Set()
    const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const ignore = (e) => e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable="true"]')
    const update = () => {
      let x = 0
      let y = 0
      held.forEach((k) => { x += DIRS[k][0]; y += DIRS[k][1] })
      latest.current.walker.setKeys(x || y ? { x, y } : null)
    }
    const down = (e) => {
      if (ignore(e)) return
      const k = keyOf(e)
      if (DIRS[k]) {
        e.preventDefault()
        if (!held.has(k)) { held.add(k); update() }
      } else if ((k === 'Enter' || k === ' ') && !e.repeat && !e.target.closest?.('a, button')) {
        if (latest.current.onAction?.()) { e.preventDefault(); held.clear() }
      }
    }
    const up = (e) => { if (held.delete(keyOf(e))) update() }
    const blur = () => { held.clear(); update() }
    const walker = latest.current.walker
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      walker.setKeys(null)
    }
  }, [enabled])
}
