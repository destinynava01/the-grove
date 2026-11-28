import { useEffect, useRef, useState } from 'react'

// The sketchbook: draw with a pen, marker, soft brush or eraser in any colour. Undo, clear, and save as a picture.
// The page is a fixed 1200 × 750, scaled to fit, so a drawing looks the same on any screen. It's kept in this browser.

const W = 1200
const H = 750
const KEY = 'grove-sketch'
const PAPER = '#f3ead8'
const INKS = ['#241a17', '#6b4426', '#9f1239', '#ef4444', '#f59e0b', '#fde68a', '#65a30d', '#2f6b4f', '#0e7490', '#3b5ba5', '#6d28d9', '#f9a8d4', '#ffffff']
const TOOLS = [
  ['pen', 'Pen', '✒️'],
  ['marker', 'Marker', '🖍️'],
  ['brush', 'Soft brush', '🖌️'],
  ['eraser', 'Eraser', '🧽'],
]

export default function Sketchbook() {
  const main = useRef(null)
  const over = useRef(null)
  const stroke = useRef(null)
  const undo = useRef([])
  const [tool, setTool] = useState('pen')
  const [ink, setInk] = useState(INKS[0])
  const [size, setSize] = useState(6)
  const [steps, setSteps] = useState(0)

  // Bring back the last drawing
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY)
      if (!saved) return
      const img = new Image()
      img.onload = () => main.current?.getContext('2d').drawImage(img, 0, 0)
      img.src = saved
    } catch { /* storage blocked */ }
  }, [])

  const keep = () => {
    try { localStorage.setItem(KEY, main.current.toDataURL('image/png')) } catch { /* too big or blocked */ }
  }
  const snapshot = () => {
    const copy = document.createElement('canvas')
    copy.width = W
    copy.height = H
    copy.getContext('2d').drawImage(main.current, 0, 0)
    undo.current.push(copy)
    if (undo.current.length > 15) undo.current.shift()
    setSteps(undo.current.length)
  }
  const doUndo = () => {
    const last = undo.current.pop()
    if (!last) return
    const c = main.current.getContext('2d')
    c.clearRect(0, 0, W, H)
    c.drawImage(last, 0, 0)
    setSteps(undo.current.length)
    keep()
  }

  const at = (e) => {
    const r = main.current.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, p: e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5 }
  }
  const style = (c, p) => {
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.strokeStyle = ink
    c.lineWidth = tool === 'marker' ? size * 2.2 : tool === 'eraser' ? size * 2.5 : size * (0.5 + p)
    c.shadowBlur = tool === 'brush' ? size * 1.6 : 0
    c.shadowColor = ink
    c.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'
  }

  const down = (e) => {
    e.preventDefault()
    main.current.setPointerCapture(e.pointerId)
    snapshot()
    const p = at(e)
    stroke.current = { pts: [p] }
    const c = (tool === 'eraser' ? main : over).current.getContext('2d')
    style(c, p.p)
    c.beginPath()
    c.moveTo(p.x, p.y)
    c.lineTo(p.x + 0.01, p.y)
    c.stroke()
  }
  const move = (e) => {
    const s = stroke.current
    if (!s) return
    const p = at(e)
    const pts = s.pts
    const a = pts[pts.length - 1]
    const b = pts.length > 1 ? pts[pts.length - 2] : a
    pts.push(p)
    const c = (tool === 'eraser' ? main : over).current.getContext('2d')
    style(c, p.p)
    // A smooth curve through the midpoints between pointer samples
    c.beginPath()
    c.moveTo((b.x + a.x) / 2, (b.y + a.y) / 2)
    c.quadraticCurveTo(a.x, a.y, (a.x + p.x) / 2, (a.y + p.y) / 2)
    c.stroke()
  }
  const up = () => {
    if (!stroke.current) return
    stroke.current = null
    if (tool !== 'eraser') {
      // The stroke was drawn whole on the overlay, so a see-through marker doesn't darken where it crosses itself
      const c = main.current.getContext('2d')
      c.globalCompositeOperation = 'source-over'
      c.shadowBlur = 0
      c.globalAlpha = tool === 'marker' ? 0.45 : 1
      c.drawImage(over.current, 0, 0)
      c.globalAlpha = 1
      over.current.getContext('2d').clearRect(0, 0, W, H)
    }
    keep()
  }

  const clear = () => {
    if (!window.confirm('Start a fresh page? (Undo can bring it back.)')) return
    snapshot()
    main.current.getContext('2d').clearRect(0, 0, W, H)
    keep()
  }
  const save = () => {
    const out = document.createElement('canvas')
    out.width = W
    out.height = H
    const c = out.getContext('2d')
    c.fillStyle = PAPER
    c.fillRect(0, 0, W, H)
    c.drawImage(main.current, 0, 0)
    const a = document.createElement('a')
    a.download = 'grove-sketch.png'
    a.href = out.toDataURL('image/png')
    a.click()
  }

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.closest?.('input, textarea')) { e.preventDefault(); doUndo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const chip = (on) => `rounded-full border px-3 py-1 font-display text-sm transition ${on ? 'border-white bg-white/10 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {TOOLS.map(([id, name, icon]) => <button key={id} type="button" onClick={() => setTool(id)} aria-pressed={tool === id} className={chip(tool === id)}><span aria-hidden="true">{icon}</span> {name}</button>)}
        <label className="ml-auto flex items-center gap-2 font-display text-sm text-lichen/70">
          Size <input type="range" min="1" max="40" value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-28 accent-sky-300" />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {INKS.map((c) => (
          <button key={c} type="button" onClick={() => { setInk(c); if (tool === 'eraser') setTool('pen') }} aria-label={`Ink ${c}`} aria-pressed={ink === c}
            className={`h-7 w-7 rounded-full border-2 transition ${ink === c ? 'scale-110 border-white' : 'border-white/10 hover:border-white/40'}`} style={{ background: c }} />
        ))}
        <label className={`any-color relative h-7 w-7 cursor-pointer rounded-full border-2 ${INKS.includes(ink) ? 'border-transparent' : 'scale-110 border-white'}`} title="Any colour">
          <span className="absolute inset-[3px] rounded-full" style={{ background: ink }} />
          <input type="color" value={ink} onChange={(e) => { setInk(e.target.value); if (tool === 'eraser') setTool('pen') }} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Any ink colour" />
        </label>
      </div>
      <div className="sketch-paper mt-3">
        <canvas ref={main} width={W} height={H} className="absolute inset-0 h-full w-full touch-none" style={{ cursor: 'crosshair' }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Drawing page" />
        <canvas ref={over} width={W} height={H} className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: tool === 'marker' ? 0.45 : 1 }} aria-hidden="true" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={doUndo} disabled={!steps} className={`${chip(false)} disabled:opacity-40`}>↶ Undo</button>
        <button type="button" onClick={clear} className={chip(false)}>Fresh page</button>
        <span className="text-sm italic text-lichen/45">Kept in this browser · Ctrl+Z undoes</span>
        <button type="button" onClick={save} className="ml-auto rounded-full bg-[#7dd3fc] px-5 py-1.5 font-display text-sm font-bold text-[#06140f] hover:brightness-110">Save as picture</button>
      </div>
    </div>
  )
}
