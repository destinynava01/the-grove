// Ambience made live in the browser (Web Audio), so it never loops the same way and needs no music files.
// Three layers, each with its own volume: a slow, warm chord pad with a sparse music-box melody; the forge's rumble
// and crackle; and soft rain. Everything goes through a gentle reverb.

const CHORDS = [
  [50, 57, 61, 66], // D major 7 (MIDI notes)
  [47, 54, 57, 62], // B minor 7
  [43, 50, 54, 59], // G major 7
  [45, 52, 57, 61], // A, with a sixth
]
const MELODY = [74, 76, 78, 81, 83, 86, 88] // a pentatonic scale above the chords
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)

function noiseBuffer(ctx, seconds, brown = false) {
  const len = ctx.sampleRate * seconds
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 } else d[i] = w
  }
  return buf
}

export function createAmbience() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // A soft reverb: a convolver fed with a decaying burst of noise
  const reverb = ctx.createConvolver()
  const ir = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2.6
  }
  reverb.buffer = ir
  const wet = ctx.createGain()
  wet.gain.value = 0.5
  reverb.connect(wet).connect(master)

  const layer = (value) => {
    const g = ctx.createGain()
    g.gain.value = value
    g.connect(master)
    g.connect(reverb)
    return g
  }
  const music = layer(0.6)
  const fire = layer(0.5)
  const rain = layer(0.25)
  const timers = []

  // ---- Music: chords that swell and fade, a slowly breathing filter, and an occasional music-box note ----
  const padFilter = ctx.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 900
  padFilter.connect(music)
  const lfo = ctx.createOscillator()
  const lfoAmt = ctx.createGain()
  lfo.frequency.value = 0.05
  lfoAmt.gain.value = 350
  lfo.connect(lfoAmt).connect(padFilter.frequency)
  lfo.start()
  let chord = 0
  const playChord = () => {
    const now = ctx.currentTime
    for (const note of CHORDS[chord]) {
      for (const detune of [-6, 6]) {
        const o = ctx.createOscillator()
        o.type = 'triangle'
        o.frequency.value = hz(note)
        o.detune.value = detune
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, now)
        g.gain.linearRampToValueAtTime(0.045, now + 3)
        g.gain.linearRampToValueAtTime(0.035, now + 7)
        g.gain.linearRampToValueAtTime(0, now + 11)
        o.connect(g).connect(padFilter)
        o.start(now)
        o.stop(now + 11.5)
      }
    }
    chord = (chord + 1) % CHORDS.length
  }
  const pluck = () => {
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = hz(MELODY[Math.floor(Math.random() * MELODY.length)])
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.09, now + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)
    o.connect(g).connect(music)
    o.start(now)
    o.stop(now + 2.5)
  }
  playChord()
  timers.push(setInterval(playChord, 8000))
  const melody = () => { if (Math.random() < 0.7) pluck(); timers.push(setTimeout(melody, 1200 + Math.random() * 2600)) }
  timers.push(setTimeout(melody, 2000))

  // ---- The forge: a low rumble, and crackles that pop now and then ----
  const rumble = ctx.createBufferSource()
  rumble.buffer = noiseBuffer(ctx, 4, true)
  rumble.loop = true
  const rumbleFilter = ctx.createBiquadFilter()
  rumbleFilter.type = 'lowpass'
  rumbleFilter.frequency.value = 220
  const rumbleGain = ctx.createGain()
  rumbleGain.gain.value = 0.5
  rumble.connect(rumbleFilter).connect(rumbleGain).connect(fire)
  rumble.start()
  const white = noiseBuffer(ctx, 0.3)
  const crackle = () => {
    const now = ctx.currentTime
    const n = 1 + Math.floor(Math.random() * 3)
    for (let i = 0; i < n; i++) {
      const s = ctx.createBufferSource()
      s.buffer = white
      const f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = 1500 + Math.random() * 3500
      f.Q.value = 2
      const g = ctx.createGain()
      const t = now + i * (0.02 + Math.random() * 0.06)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.25 + Math.random() * 0.4, t + 0.003)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + Math.random() * 0.05)
      s.connect(f).connect(g).connect(fire)
      s.start(t, Math.random() * 0.2)
      s.stop(t + 0.1)
    }
    timers.push(setTimeout(crackle, 80 + Math.random() * 600))
  }
  crackle()

  // ---- Rain: filtered noise with a slow swell, and the odd drip on the window ----
  const rainSrc = ctx.createBufferSource()
  rainSrc.buffer = noiseBuffer(ctx, 3)
  rainSrc.loop = true
  const rainHi = ctx.createBiquadFilter()
  rainHi.type = 'highpass'
  rainHi.frequency.value = 900
  const rainLo = ctx.createBiquadFilter()
  rainLo.type = 'lowpass'
  rainLo.frequency.value = 5200
  const rainGain = ctx.createGain()
  rainGain.gain.value = 0.35
  rainSrc.connect(rainHi).connect(rainLo).connect(rainGain).connect(rain)
  rainSrc.start()
  const drip = () => {
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(1800 + Math.random() * 1400, now)
    o.frequency.exponentialRampToValueAtTime(600, now + 0.05)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.06, now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
    o.connect(g).connect(rain)
    o.start(now)
    o.stop(now + 0.1)
    timers.push(setTimeout(drip, 300 + Math.random() * 1500))
  }
  drip()

  return {
    // Fade in, from silence
    start(volume = 0.7) {
      ctx.resume()
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
      master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 2.5)
    },
    setVolume(v) { master.gain.setTargetAtTime(v, ctx.currentTime, 0.1) },
    setLayer(name, v) { ({ music, fire, rain })[name]?.gain.setTargetAtTime(v, ctx.currentTime, 0.1) },
    // Fade out, then stop everything
    stop() {
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1)
      timers.forEach((t) => { clearTimeout(t); clearInterval(t) })
      setTimeout(() => ctx.close().catch(() => {}), 1200)
    },
  }
}
