import { useEffect, useRef } from 'react'

// Firefly Currents: hundreds of fireflies follow an invisible, slowly changing current (a "flow field"), leaving
// glowing trails. The pattern comes from a few rules, not a drawing, so it's never the same twice. Click to stir it.

const PALETTES = [
  ['#f5ffb0', '#9fe3b8', '#7dd3fc'],
  ['#fde68a', '#f9a8d4', '#fca5a5'],
  ['#c4b5fd', '#7dd3fc', '#f0abfc'],
  ['#86efac', '#fde68a', '#5eead4'],
]

export default function FlowField() {
  const canvas = useRef(null)
  const state = useRef({ seed: 7, palette: 0 })

  useEffect(() => {
    state.current.seed = Math.random() * 100
    const cv = canvas.current
    const c = cv.getContext('2d')
    let W = 0
    let H = 0
    let flies = []
    const reset = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = cv.clientWidth
      H = cv.clientHeight
      cv.width = W * dpr
      cv.height = H * dpr
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.fillStyle = '#05070f'
      c.fillRect(0, 0, W, H)
      flies = Array.from({ length: 700 }, () => ({ x: Math.random() * W, y: Math.random() * H, life: Math.random() * 200, k: Math.floor(Math.random() * 3) }))
    }
    reset()
    state.current.reset = reset
    let raf = 0
    let t = 0
    const angle = (x, y) => {
      const s = state.current.seed
      return Math.sin(x * 0.006 + s) * 2.1 + Math.cos(y * 0.008 - s * 0.7) * 1.7 + Math.sin((x + y) * 0.003 + t * 0.0012) * 1.4
    }
    const frame = () => {
      t++
      c.fillStyle = 'rgba(5, 7, 15, 0.035)'
      c.fillRect(0, 0, W, H)
      const pal = PALETTES[state.current.palette]
      c.globalCompositeOperation = 'lighter'
      for (const f of flies) {
        const a = angle(f.x, f.y)
        const nx = f.x + Math.cos(a) * 1.4
        const ny = f.y + Math.sin(a) * 1.4
        c.strokeStyle = pal[f.k]
        c.globalAlpha = 0.55
        c.lineWidth = 1.5
        c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(nx, ny); c.stroke()
        f.x = nx
        f.y = ny
        if (--f.life < 0 || f.x < 0 || f.x > W || f.y < 0 || f.y > H) { f.x = Math.random() * W; f.y = Math.random() * H; f.life = 120 + Math.random() * 200 }
      }
      c.globalAlpha = 1
      c.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const ro = new ResizeObserver(() => reset())
    ro.observe(cv)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  const stir = () => {
    state.current.seed = Math.random() * 100
    state.current.palette = (state.current.palette + 1) % PALETTES.length
    state.current.reset?.()
  }
  return <canvas ref={canvas} onClick={stir} className="demo-stage block w-full cursor-pointer" aria-label="Firefly currents: click to stir a new pattern" />
}
