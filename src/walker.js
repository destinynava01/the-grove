import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion } from './travelerLook'

// The traveler walks along a winding path (an SVG <path>), so where they are is just how far along it they've gone.
const KEY_SPEED = 300 // pixels a second when walking with the keys

// A smooth curve through a list of points (Catmull-Rom, drawn as cubic Béziers)
export function smoothPath(pts) {
  let d = `M${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    d += ` C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`
  }
  return d
}

export function usePathWalker(pathRef, d, onMove) {
  const el = useRef(null)
  const pet = useRef(null) // the companion's element, if there is one
  const moved = useRef(onMove)
  useEffect(() => { moved.current = onMove })
  const [pose, setPose] = useState({ walking: false, facing: 1, entering: false })
  const st = useRef({ L: 0, target: null, then: null, keys: null, speed: KEY_SPEED, raf: 0, last: 0, busy: false, facing: 1, lastDir: 1, petL: null, petX: null })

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

  // The companion trots a little way behind you along the path, catching up when you stop
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = st.current
      const path = pathRef.current
      const p = pet.current
      if (path && p) {
        const end = path.getTotalLength()
        let target = s.L - 30 * s.lastDir
        if (target < 0 || target > end) target = s.L + 30 * s.lastDir
        target = Math.min(Math.max(target, 0), end)
        const from = s.petL ?? target
        const next = reducedMotion() ? target : from + (target - from) * Math.min(1, dt * 4)
        if (s.petL === null || Math.abs(next - from) > 0.05) {
          const at = path.getPointAtLength(next)
          if (s.petX !== null && Math.abs(at.x - s.petX) > 0.2) p.style.setProperty('--face', at.x < s.petX ? -1 : 1)
          p.style.transform = `translate(${at.x}px, ${at.y}px)`
          s.petX = at.x
        }
        const moving = Math.abs(target - next) > 1.5
        if (moving !== p.classList.contains('moving')) p.classList.toggle('moving', moving)
        s.petL = next
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [pathRef])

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
    s.lastDir = dir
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

  return { el, pet, pose, st, walkTo, jump, setKeys, enter }
}

// Stand still for a while and the traveler does something: waves, yawns, hops, or sits down (until they move again)
const IDLE_POSES = [['wave', 2200], ['yawn', 2400], ['hop', 1300], ['sit', 0]]
export function useIdlePose(moving) {
  const [pose, setPose] = useState(null)
  useEffect(() => {
    const timers = []
    const later = (fn, ms) => timers.push(setTimeout(fn, ms))
    if (moving || reducedMotion()) {
      later(() => setPose(null), 0)
    } else {
      const next = () => later(() => {
        const [name, ms] = IDLE_POSES[Math.floor(Math.random() * IDLE_POSES.length)]
        setPose(name)
        if (ms) later(() => { setPose(null); next() }, ms)
      }, 4000 + Math.random() * 4000)
      next()
    }
    return () => timers.forEach(clearTimeout)
  }, [moving])
  return moving ? null : pose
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
