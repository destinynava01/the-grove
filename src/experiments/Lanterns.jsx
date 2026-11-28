import { useEffect, useRef } from 'react'

// Lantern Drop: a tiny physics engine. Lanterns fall with gravity, bounce, roll and stack; drag one to throw it.
// Click empty space to drop a new one.

const COLORS = ['#fde68a', '#f9a8d4', '#86efac', '#7dd3fc', '#fca5a5', '#c4b5fd']
const GRAVITY = 1400
const MAX = 40

export default function Lanterns() {
  const canvas = useRef(null)
  const world = useRef({ balls: [], held: null, W: 0, H: 0 })

  useEffect(() => {
    const cv = canvas.current
    const c = cv.getContext('2d')
    const w = world.current
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w.W = cv.clientWidth
      w.H = cv.clientHeight
      cv.width = w.W * dpr
      cv.height = w.H * dpr
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    fit()
    for (let i = 0; i < 8; i++) w.balls.push({ x: 60 + Math.random() * (w.W - 120), y: -40 - i * 60, vx: 0, vy: 0, r: 18 + Math.random() * 14, col: COLORS[i % COLORS.length] })
    let raf = 0
    let last = performance.now()
    const step = (dt) => {
      const { balls, held, W, H } = w
      for (const b of balls) {
        if (b === held) continue
        b.vy += GRAVITY * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        // walls and floor
        if (b.y + b.r > H) { b.y = H - b.r; b.vy *= -0.45; b.vx *= 0.985 }
        if (b.x - b.r < 0) { b.x = b.r; b.vx *= -0.6 }
        if (b.x + b.r > W) { b.x = W - b.r; b.vx *= -0.6 }
      }
      // lanterns bump into each other
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i]
          const b = balls[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.hypot(dx, dy) || 0.01
          const overlap = a.r + b.r - dist
          if (overlap <= 0) continue
          const nx = dx / dist
          const ny = dy / dist
          const ma = a === held ? 0 : 1
          const mb = b === held ? 0 : 1
          const share = ma + mb || 1
          a.x -= nx * overlap * (ma / share); a.y -= ny * overlap * (ma / share)
          b.x += nx * overlap * (mb / share); b.y += ny * overlap * (mb / share)
          const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
          if (rel < 0) {
            const impulse = (-1.4 * rel) / share
            a.vx -= impulse * nx * ma; a.vy -= impulse * ny * ma
            b.vx += impulse * nx * mb; b.vy += impulse * ny * mb
          }
        }
      }
    }
    const draw = () => {
      const { balls, W, H } = w
      c.clearRect(0, 0, W, H)
      for (const b of balls) {
        const g = c.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r * 2.4)
        g.addColorStop(0, `${b.col}66`)
        g.addColorStop(1, `${b.col}00`)
        c.fillStyle = g
        c.beginPath(); c.arc(b.x, b.y, b.r * 2.4, 0, Math.PI * 2); c.fill()
        c.fillStyle = b.col
        c.strokeStyle = '#241a17'
        c.lineWidth = 2
        c.beginPath(); c.roundRect(b.x - b.r * 0.8, b.y - b.r, b.r * 1.6, b.r * 2, b.r * 0.6); c.fill(); c.stroke()
        c.fillStyle = '#3d3022'
        c.fillRect(b.x - b.r * 0.5, b.y - b.r - 4, b.r, 5)
        c.fillStyle = 'rgba(255,255,255,0.45)'
        c.beginPath(); c.ellipse(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.18, b.r * 0.4, 0, 0, Math.PI * 2); c.fill()
      }
    }
    const frame = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      for (let k = 0; k < 3; k++) step(dt / 3)
      draw()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const ro = new ResizeObserver(fit)
    ro.observe(cv)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  const at = (e) => {
    const r = canvas.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const down = (e) => {
    const w = world.current
    const p = at(e)
    const hit = [...w.balls].reverse().find((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r + 6)
    canvas.current.setPointerCapture(e.pointerId)
    if (hit) { w.held = hit; hit.vx = 0; hit.vy = 0; w.trail = [{ ...p, t: performance.now() }]; return }
    if (w.balls.length >= MAX) w.balls.shift()
    w.balls.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 200, vy: 0, r: 16 + Math.random() * 16, col: COLORS[Math.floor(Math.random() * COLORS.length)] })
  }
  const move = (e) => {
    const w = world.current
    if (!w.held) return
    const p = at(e)
    w.held.x = p.x
    w.held.y = p.y
    w.trail.push({ ...p, t: performance.now() })
    if (w.trail.length > 5) w.trail.shift()
  }
  const up = () => {
    const w = world.current
    if (!w.held) return
    // throw it with the speed you were dragging at
    const a = w.trail[0]
    const b = w.trail[w.trail.length - 1]
    const dt = Math.max(16, b.t - a.t) / 1000
    w.held.vx = (b.x - a.x) / dt
    w.held.vy = (b.y - a.y) / dt
    w.held = null
  }
  return <canvas ref={canvas} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="demo-stage block w-full touch-none" style={{ cursor: 'grab' }} aria-label="Lantern drop: click to drop a lantern, drag one to throw it" />
}
