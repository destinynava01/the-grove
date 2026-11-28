import { useEffect, useRef, useState } from 'react'
import { rng } from '../random'

// The rhythm drum: glowing notes fall down four strings; hit them as they reach the line (D F J K, or tap the strings).
// The music is made right here in the browser (Web Audio), and every note you hit plays its part of the melody.

const LANE_KEYS = ['d', 'f', 'j', 'k']
const LANE_COLORS = ['#7dd3fc', '#86efac', '#fde68a', '#f9a8d4']
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19] // a pentatonic scale, in semitones
const MODES = {
  calm: { name: 'Calm', bpm: 92, bars: 16, step: 1, density: 0.8 },
  lively: { name: 'Lively', bpm: 116, bars: 20, step: 0.5, density: 0.6 },
}
const PERFECT = 0.05
const GOOD = 0.13
const SPEED = 330 // pixels a second the notes fall
const LEAD_IN = 2.2 // seconds of count-in before the first note

// A melody that wanders around the scale; each note's string comes from its pitch
function makeChart(mode, seed) {
  const m = MODES[mode]
  const r = rng(seed)
  const spb = 60 / m.bpm
  const notes = []
  let degree = 4
  for (let beat = 4; beat < m.bars * 4; beat += m.step) {
    const onBeat = beat % 1 === 0
    if (r() > (onBeat ? m.density + 0.15 : m.density - 0.1)) continue
    degree = Math.min(SCALE.length - 1, Math.max(0, degree + Math.round((r() - 0.5) * 4)))
    notes.push({ t: beat * spb, lane: degree % 4, pitch: SCALE[degree], hit: null })
    if (beat % 8 === 0 && r() < 0.35) {
      const other = (degree + 2) % SCALE.length
      if (other % 4 !== degree % 4) notes.push({ t: beat * spb, lane: other % 4, pitch: SCALE[other], hit: null })
    }
  }
  return { notes, spb, end: m.bars * 4 * spb }
}

// A fresh tune each time you play
const newSeed = () => Math.floor(Math.random() * 1e6) + 1

// Little synthesizers
function makeSynth(ctx) {
  const out = ctx.createGain()
  out.gain.value = 0.55
  out.connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate)
  noise.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1 })
  const env = (node, at, peak, decay) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(peak, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + decay)
    node.connect(g)
    g.connect(out)
    return g
  }
  return {
    kick(at) {
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(130, at)
      o.frequency.exponentialRampToValueAtTime(42, at + 0.25)
      env(o, at, 0.9, 0.3)
      o.start(at); o.stop(at + 0.32)
    },
    hat(at) {
      const s = ctx.createBufferSource()
      s.buffer = noise
      const f = ctx.createBiquadFilter()
      f.type = 'highpass'; f.frequency.value = 7000
      s.connect(f)
      env(f, at, 0.18, 0.05)
      s.start(at); s.stop(at + 0.08)
    },
    bass(at, semis) {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = 110 * 2 ** (semis / 12)
      env(o, at, 0.35, 0.45)
      o.start(at); o.stop(at + 0.5)
    },
    click(at, high) {
      const o = ctx.createOscillator()
      o.type = 'square'
      o.frequency.value = high ? 1320 : 880
      env(o, at, 0.12, 0.05)
      o.start(at); o.stop(at + 0.06)
    },
    pluck(at, semis) {
      const freq = 330 * 2 ** (semis / 12)
      for (const [type, gain] of [['triangle', 0.32], ['sine', 0.18]]) {
        const o = ctx.createOscillator()
        o.type = type
        o.frequency.value = type === 'sine' ? freq * 2 : freq
        env(o, at, gain, 0.4)
        o.start(at); o.stop(at + 0.45)
      }
    },
  }
}

export default function Rhythm() {
  const canvas = useRef(null)
  const game = useRef(null)
  const [mode, setMode] = useState('calm')
  const [phase, setPhase] = useState('menu') // menu | playing | done
  const [result, setResult] = useState(null)

  function start() {
    game.current?.stop()
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const synth = makeSynth(ctx)
    const chart = makeChart(mode, newSeed())
    const g = {
      ctx, synth, chart, mode,
      t0: ctx.currentTime + LEAD_IN,
      score: 0, combo: 0, best: 0, perfect: 0, good: 0, miss: 0,
      flashes: [], words: [], scheduledTo: -LEAD_IN, raf: 0, timer: 0, done: false,
    }
    // Schedule the drums and bass a little ahead of time
    const BARS = [0, 5, 3, 7]
    g.timer = setInterval(() => {
      const ahead = ctx.currentTime - g.t0 + 0.15
      const step = chart.spb / 2
      while (g.scheduledTo < Math.min(ahead, chart.end)) {
        const songT = g.scheduledTo
        const at = g.t0 + songT
        const half = Math.round(songT / step)
        if (songT < 0) { if (half % 2 === 0) synth.click(at, half === -Math.round(LEAD_IN / step)) }
        else {
          if (half % 2 === 0) synth.kick(at)
          else synth.hat(at)
          if (half % 8 === 0) synth.bass(at, BARS[Math.floor(half / 8) % 4])
        }
        g.scheduledTo += step
      }
    }, 25)
    g.stop = () => { cancelAnimationFrame(g.raf); clearInterval(g.timer); ctx.close().catch(() => {}) }
    game.current = g
    setPhase('playing')
    setResult(null)
    g.raf = requestAnimationFrame(draw)
  }

  function finish(g) {
    if (g.done) return
    g.done = true
    const total = g.chart.notes.length
    const accuracy = total ? Math.round(((g.perfect + g.good * 0.5) / total) * 100) : 0
    const grade = accuracy >= 95 ? 'S' : accuracy >= 85 ? 'A' : accuracy >= 70 ? 'B' : accuracy >= 50 ? 'C' : 'D'
    setResult({ score: g.score, best: g.best, perfect: g.perfect, good: g.good, miss: g.miss, accuracy, grade })
    setTimeout(() => g.stop(), 400)
    setPhase('done')
  }

  function hit(lane) {
    const g = game.current
    if (!g || g.done) return
    const now = g.ctx.currentTime - g.t0
    let best = null
    for (const n of g.chart.notes) {
      if (n.lane !== lane || n.hit) continue
      const d = Math.abs(n.t - now)
      if (d <= GOOD && (!best || d < Math.abs(best.t - now))) best = n
      if (n.t - now > GOOD) break
    }
    g.flashes.push({ lane, at: now })
    if (!best) return
    const d = Math.abs(best.t - now)
    best.hit = d <= PERFECT ? 'perfect' : 'good'
    g[best.hit]++
    g.combo++
    g.best = Math.max(g.best, g.combo)
    g.score += (best.hit === 'perfect' ? 300 : 100) + Math.min(g.combo, 50) * 2
    g.words.push({ text: best.hit === 'perfect' ? 'Perfect!' : 'Good', lane, at: now })
    g.synth.pluck(g.ctx.currentTime, best.pitch)
  }

  function draw() {
    const g = game.current
    const cv = canvas.current
    if (!g || !cv) return
    const dpr = window.devicePixelRatio || 1
    const W = cv.clientWidth
    const H = cv.clientHeight
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr) }
    const c = cv.getContext('2d')
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, W, H)
    const now = g.ctx.currentTime - g.t0
    const hitY = H - 64
    const laneW = W / 4

    // Missed notes
    for (const n of g.chart.notes) {
      if (!n.hit && now - n.t > GOOD) { n.hit = 'miss'; g.miss++; g.combo = 0; g.words.push({ text: 'Miss', lane: n.lane, at: now }) }
    }
    // Strings and the hit line
    for (let i = 0; i < 4; i++) {
      const x = laneW * (i + 0.5)
      const flash = g.flashes.findLast?.((f) => f.lane === i)
      const lit = flash ? Math.max(0, 1 - (now - flash.at) / 0.18) : 0
      c.strokeStyle = LANE_COLORS[i]
      c.globalAlpha = 0.18 + lit * 0.5
      c.lineWidth = 2
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke()
      c.globalAlpha = 0.35 + lit * 0.65
      c.beginPath(); c.arc(x, hitY, 22 + lit * 6, 0, Math.PI * 2); c.stroke()
      c.globalAlpha = 0.7
      c.fillStyle = LANE_COLORS[i]
      c.font = '600 14px Cinzel, serif'
      c.textAlign = 'center'
      c.fillText(LANE_KEYS[i].toUpperCase(), x, H - 18)
    }
    c.globalAlpha = 1
    // Falling notes
    for (const n of g.chart.notes) {
      if (n.hit === 'perfect' || n.hit === 'good') continue
      const y = hitY - (n.t - now) * SPEED
      if (y < -30 || y > H + 30) continue
      const x = laneW * (n.lane + 0.5)
      c.globalAlpha = n.hit === 'miss' ? 0.25 : 1
      c.shadowColor = LANE_COLORS[n.lane]
      c.shadowBlur = 16
      c.fillStyle = LANE_COLORS[n.lane]
      c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fill()
      c.shadowBlur = 0
      c.fillStyle = 'rgba(255,255,255,0.7)'
      c.beginPath(); c.arc(x - 4, y - 4, 4, 0, Math.PI * 2); c.fill()
    }
    c.globalAlpha = 1
    // Words: Perfect / Good / Miss
    g.words = g.words.filter((w) => now - w.at < 0.6)
    for (const w of g.words) {
      const k = (now - w.at) / 0.6
      c.globalAlpha = 1 - k
      c.fillStyle = w.text === 'Miss' ? '#fca5a5' : LANE_COLORS[w.lane]
      c.font = '700 16px Cinzel, serif'
      c.fillText(w.text, laneW * (w.lane + 0.5), hitY - 40 - k * 24)
    }
    c.globalAlpha = 1
    // Score, combo, and the count-in
    c.textAlign = 'left'
    c.fillStyle = '#d8f3dc'
    c.font = '600 15px Cinzel, serif'
    c.fillText(`Score ${g.score}`, 14, 26)
    if (g.combo > 2) { c.fillStyle = '#fde68a'; c.fillText(`${g.combo} combo`, 14, 48) }
    if (now < 0) {
      c.textAlign = 'center'
      c.fillStyle = '#fde68a'
      c.font = '700 44px Cinzel, serif'
      c.fillText(String(Math.ceil(-now / g.chart.spb)), W / 2, H / 2)
    }
    if (now > g.chart.end + 1.2) return finish(g)
    g.raf = requestAnimationFrame(draw)
  }

  // Keys D F J K while playing; stop everything when leaving
  useEffect(() => {
    if (phase !== 'playing') return
    const onKey = (e) => {
      const lane = LANE_KEYS.indexOf(e.key.toLowerCase())
      if (lane < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      hit(lane)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])
  useEffect(() => () => game.current?.stop(), [])

  const tap = (e) => {
    const r = canvas.current.getBoundingClientRect()
    hit(Math.min(3, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 4))))
  }

  return (
    <div>
      <div className="rhythm-stage">
        <canvas ref={canvas} onPointerDown={phase === 'playing' ? tap : undefined} className="h-full w-full touch-none" aria-label="Rhythm game: hit the notes with D F J K, or tap the strings" />
        {phase !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#05070f]/75 p-6 text-center backdrop-blur-[2px]">
            {phase === 'done' && result && (
              <div>
                <p className="font-display text-6xl font-bold" style={{ color: '#fde68a', textShadow: '0 0 24px #fde68a' }}>{result.grade}</p>
                <p className="mt-2 font-display text-lg text-white">Score {result.score} · best combo {result.best}</p>
                <p className="text-lichen/75">{result.accuracy}% · {result.perfect} perfect · {result.good} good · {result.miss} missed</p>
              </div>
            )}
            {phase === 'menu' && <p className="max-w-sm text-lg italic text-lichen/85">Notes fall down the four strings. Hit them as they reach the rings with <b className="not-italic text-white">D F J K</b>, or tap the strings.</p>}
            <div className="flex gap-2">
              {Object.entries(MODES).map(([id, m]) => (
                <button key={id} type="button" onClick={() => setMode(id)} aria-pressed={mode === id}
                  className={`rounded-full border px-4 py-1 font-display text-sm transition ${mode === id ? 'border-white bg-white/10 text-white' : 'border-white/20 text-lichen/70 hover:border-white/45'}`}>{m.name}</button>
              ))}
            </div>
            <button type="button" onClick={start} className="rounded-full bg-[#7dd3fc] px-7 py-2.5 font-display font-bold tracking-wide text-[#06140f] transition hover:brightness-110">
              {phase === 'done' ? 'Play again' : 'Play'}
            </button>
          </div>
        )}
      </div>
      {phase === 'playing' && (
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={() => { game.current?.stop(); setPhase('menu') }} className="rounded-full border border-white/20 px-4 py-1 font-display text-sm text-lichen/70 hover:bg-white/5">Stop</button>
        </div>
      )}
    </div>
  )
}
