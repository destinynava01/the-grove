import { useEffect, useRef, useState } from 'react'
import { createAmbience } from './ambienceEngine'

// The Workshop's ambience switch: a small floating control. Browsers only allow sound after a click, so it starts
// when you press it (and remembers your mix for next time). It fades out when you leave the Workshop.

const KEY = 'grove-ambience'
const LAYERS = [['music', '🎵 Music'], ['fire', '🔥 Forge'], ['rain', '🌧️ Rain']]
const readMix = () => {
  try { return { volume: 0.7, music: 0.6, fire: 0.5, rain: 0.25, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { volume: 0.7, music: 0.6, fire: 0.5, rain: 0.25 } }
}

export function AmbienceControl() {
  const engine = useRef(null)
  const [on, setOn] = useState(false)
  const [open, setOpen] = useState(false)
  const [mix, setMix] = useState(readMix)

  useEffect(() => () => engine.current?.stop(), [])
  const keep = (next) => { setMix(next); try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* blocked */ } }

  const toggle = () => {
    if (on) {
      engine.current?.stop()
      engine.current = null
      setOn(false)
      return
    }
    const e = createAmbience()
    for (const [name] of LAYERS) e.setLayer(name, mix[name])
    e.start(mix.volume)
    engine.current = e
    setOn(true)
    setOpen(true)
  }
  const change = (name, value) => {
    keep({ ...mix, [name]: value })
    if (name === 'volume') engine.current?.setVolume(value)
    else engine.current?.setLayer(name, value)
  }

  return (
    <div className={`ambience ${on ? 'on' : ''}`}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={toggle} aria-pressed={on} className="ambience-toggle">
          <span className="ambience-bars" aria-hidden="true"><i /><i /><i /></span>
          {on ? 'Ambience on' : '♪ Workshop ambience'}
        </button>
        {on && <button type="button" onClick={() => setOpen((v) => !v)} className="music-btn" aria-label={open ? 'Hide the mixer' : 'Show the mixer'}>{open ? '▾' : '▴'}</button>}
      </div>
      {on && open && (
        <div className="mt-3 space-y-2">
          {[['volume', '🔊 All'], ...LAYERS].map(([name, label]) => (
            <label key={name} className="flex items-center justify-between gap-3 font-display text-xs tracking-wide text-lichen/75">
              {label}
              <input type="range" min="0" max="1" step="0.01" value={mix[name]} onChange={(e) => change(name, Number(e.target.value))} className="w-28 accent-sky-300" />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
