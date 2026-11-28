import { useRef, useState } from 'react'

// Palette Thief: choose (or drop) a picture, and the page reads its pixels to find its main colours and make a
// pixel-art version. It all happens in your browser; the picture never leaves your computer.

// Group similar colours together (k-means) and return the k most common
function palette(pixels, k = 6) {
  let centres = Array.from({ length: k }, (_, i) => pixels[Math.floor((i + 0.5) * (pixels.length / k))])
  for (let round = 0; round < 8; round++) {
    const sums = centres.map(() => [0, 0, 0, 0])
    for (const p of pixels) {
      let best = 0
      let bestD = Infinity
      centres.forEach((c, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bestD) { bestD = d; best = i } })
      const s = sums[best]
      s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++
    }
    centres = sums.map((s, i) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3], s[3]] : centres[i]))
  }
  return centres.sort((a, b) => (b[3] ?? 0) - (a[3] ?? 0)).map((c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`)
}

export default function PaletteThief() {
  const pixel = useRef(null)
  const [colors, setColors] = useState([])
  const [name, setName] = useState('')
  const [copied, setCopied] = useState('')
  const [over, setOver] = useState(false)
  const [size, setSize] = useState(48)
  const [has, setHas] = useState(false)
  const img = useRef(null)

  const render = (image, cells) => {
    const small = document.createElement('canvas')
    const ratio = image.height / image.width
    small.width = cells
    small.height = Math.max(1, Math.round(cells * ratio))
    const sc = small.getContext('2d', { willReadFrequently: true })
    sc.drawImage(image, 0, 0, small.width, small.height)
    // the pixel-art version: draw the tiny image back up, big and blocky
    const out = pixel.current
    out.width = 480
    out.height = Math.round(480 * ratio)
    const oc = out.getContext('2d')
    oc.imageSmoothingEnabled = false
    oc.drawImage(small, 0, 0, out.width, out.height)
    const data = sc.getImageData(0, 0, small.width, small.height).data
    const px = []
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) px.push([data[i], data[i + 1], data[i + 2]])
    setColors(px.length ? palette(px) : [])
  }
  const load = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => { img.current = image; setHas(true); setName(file.name); render(image, size); URL.revokeObjectURL(url) }
    image.src = url
  }
  const copy = (c) => { navigator.clipboard?.writeText(c).then(() => { setCopied(c); setTimeout(() => setCopied(''), 1200) }) }

  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]) }}
      className={`rounded-2xl border-2 border-dashed p-4 transition ${over ? 'border-[#7dd3fc] bg-[#7dd3fc]/10' : 'border-white/15'}`}>
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-full bg-[#7dd3fc] px-5 py-2 font-display text-sm font-bold text-[#06140f] hover:brightness-110">
          Choose a picture
          <input type="file" accept="image/*" className="hidden" onChange={(e) => load(e.target.files[0])} />
        </label>
        <span className="italic text-lichen/60">{name || 'or drop one here'} · it never leaves your computer</span>
        {has && (
          <label className="ml-auto flex items-center gap-2 font-display text-sm text-lichen/70">
            Pixels <input type="range" min="12" max="96" value={size} onChange={(e) => { const v = Number(e.target.value); setSize(v); render(img.current, v) }} className="w-28 accent-sky-300" />
          </label>
        )}
      </div>
      <div className={`mt-4 flex flex-col gap-4 sm:flex-row ${has ? '' : 'hidden'}`}>
        <canvas ref={pixel} className="w-full max-w-[480px] rounded-lg" style={{ imageRendering: 'pixelated' }} aria-label="Pixel-art version of your picture" />
        <div className="flex flex-wrap content-start gap-2 sm:w-52 sm:flex-col">
          {colors.map((c) => (
            <button key={c} type="button" onClick={() => copy(c)} className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/20 p-1.5 pr-3 text-left hover:border-white/30">
              <span className="h-9 w-9 rounded-md" style={{ background: c }} />
              <span className="font-mono text-sm text-lichen/85">{copied === c ? 'Copied!' : c}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
