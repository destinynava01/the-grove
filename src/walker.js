import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion } from './travelerLook'

// Walking around an area: the traveler stands at (x, y) in the area's own coordinates (their feet are the point)
export const HOME_Y = 104

export function useWalker(areaRef) {
  const [s, setS] = useState({ x: 0, y: HOME_Y, dur: 0, walking: false, facing: 1, entering: false, placed: false })
  const pos = useRef(null)
  const moved = useRef(false)
  const busy = useRef(false)
  const timers = useRef([])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])

  // Start in the middle of the path; keep inside the area when it changes width
  useLayoutEffect(() => {
    const el = areaRef.current
    if (!el) return
    let width = -1
    const fit = () => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      pos.current = moved.current && pos.current ? { x: Math.min(Math.max(pos.current.x, 24), width - 24), y: pos.current.y } : { x: width / 2, y: HOME_Y }
      setS((p) => ({ ...p, ...pos.current, dur: 0, walking: false, placed: true }))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [areaRef])

  function walkTo(x, y, then) {
    const el = areaRef.current
    if (!el || busy.current || !pos.current) return
    clear()
    moved.current = true
    let from = pos.current
    const step = () => {
      const dist = Math.hypot(x - from.x, y - from.y)
      const dur = reducedMotion() ? 0 : Math.round(Math.min(1600, Math.max(200, dist * 2.4)))
      const facing = x < from.x - 2 ? -1 : x > from.x + 2 ? 1 : 0
      pos.current = { x, y }
      setS((p) => ({ ...p, x, y, dur, walking: dur > 0, facing: facing || p.facing, entering: false }))
      later(() => { setS((p) => ({ ...p, walking: false })); then?.() }, dur)
    }
    // If the traveler is out of sight (say, scrolled far above), let them hop down to just above the target first
    const top = el.getBoundingClientRect().top
    const seen = top + from.y > 0 && top + from.y < window.innerHeight
    if (!seen && !reducedMotion()) {
      from = { x: from.x, y: Math.max(Math.max(0, -top) + 70, y - 240) }
      setS((p) => ({ ...p, ...from, dur: 0 }))
      requestAnimationFrame(() => requestAnimationFrame(step))
    } else step()
  }

  function enter(then) {
    busy.current = true
    setS((p) => ({ ...p, entering: true }))
    later(() => { busy.current = false; then() }, reducedMotion() ? 0 : 450)
  }

  return { s, walkTo, enter }
}
