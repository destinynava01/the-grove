import { useEffect, useState } from 'react'

// The Oracle: the browser's own speech (the Web Speech API) reads text aloud, in any voice your device has, at any
// pitch and speed. Type something, or ask the oracle for a fortune.

const FORTUNES = [
  'A door you thought was a wall will open before the next full moon.',
  'Someone is quietly proud of you. You would be surprised who.',
  'The thing you keep putting off wants only twenty minutes of your time.',
  'An old song will find you again, and it will mean something new.',
  'The tide goes out so it can come back in.',
  'Make the small, strange thing. It is the one people will remember.',
  'Rest is not falling behind. Even fireflies wait for dark.',
]

export default function Oracle() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [voices, setVoices] = useState([])
  const [voice, setVoice] = useState('')
  const [text, setText] = useState('Welcome to the Grove, traveler. Mind the fireflies.')
  const [pitch, setPitch] = useState(1)
  const [rate, setRate] = useState(0.95)
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    if (!supported) return
    const load = () => setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en')))
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', load); window.speechSynthesis.cancel() }
  }, [supported])

  const say = (words) => {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(words)
    const v = voices.find((x) => x.name === voice)
    if (v) u.voice = v
    u.pitch = pitch
    u.rate = rate
    u.onstart = () => setSpeaking(true)
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(u)
  }
  const fortune = () => {
    const f = FORTUNES[Math.floor(Math.random() * FORTUNES.length)]
    setText(f)
    say(f)
  }

  if (!supported) return <p className="py-10 text-center italic text-lichen/60">This browser can’t speak, so the oracle stays silent.</p>
  const slider = 'w-28 accent-violet-300'
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <div className={`oracle-orb mx-auto shrink-0 ${speaking ? 'speaking' : ''}`} aria-hidden="true"><span /></div>
      <div className="min-w-0 flex-1 space-y-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} aria-label="What the oracle should say"
          className="w-full resize-y rounded-lg border border-white/15 bg-black/30 p-3 text-lg text-lichen focus:border-white/40 focus:outline-none" />
        <div className="flex flex-wrap items-center gap-3 font-display text-sm text-lichen/70">
          <select value={voice} onChange={(e) => setVoice(e.target.value)} className="max-w-[16rem] rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-lichen" aria-label="Voice">
            <option value="">Default voice</option>
            {voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
          </select>
          <label className="flex items-center gap-2">Pitch <input type="range" min="0.2" max="2" step="0.1" value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className={slider} /></label>
          <label className="flex items-center gap-2">Speed <input type="range" min="0.5" max="1.6" step="0.05" value={rate} onChange={(e) => setRate(Number(e.target.value))} className={slider} /></label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => say(text)} className="rounded-full bg-[#c4b5fd] px-5 py-2 font-display text-sm font-bold text-[#140f24] hover:brightness-110">Speak</button>
          <button type="button" onClick={fortune} className="rounded-full border border-white/20 px-5 py-2 font-display text-sm text-lichen/80 hover:bg-white/5">🔮 Ask for a fortune</button>
          {speaking && <button type="button" onClick={() => window.speechSynthesis.cancel()} className="rounded-full border border-white/20 px-4 py-2 font-display text-sm text-lichen/70 hover:bg-white/5">Hush</button>}
        </div>
      </div>
    </div>
  )
}
