import { useEffect, useState } from 'react'

// Window Weather: live weather for any city, from Open-Meteo (a free weather service; no account or key needed).
// The page asks two questions over the internet: "where is this city?" and "what's the weather there now?"

const KINDS = [
  [[0], 'clear', 'Clear skies'],
  [[1, 2], 'partly', 'A few clouds'],
  [[3], 'cloudy', 'Cloudy'],
  [[45, 48], 'fog', 'Foggy'],
  [[51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82], 'rain', 'Raining'],
  [[71, 73, 75, 77, 85, 86], 'snow', 'Snowing'],
  [[95, 96, 99], 'storm', 'Thunderstorms'],
]
const kindOf = (code) => KINDS.find(([codes]) => codes.includes(code)) ?? KINDS[2]

export default function WindowWeather() {
  const [city, setCity] = useState('Reykjavík')
  const [state, setState] = useState({ status: 'idle' })

  async function look(name) {
    const q = name.trim()
    if (!q) return
    setState({ status: 'loading' })
    try {
      const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1`)).json()
      const place = g.results?.[0]
      if (!place) { setState({ status: 'error', text: `Couldn’t find “${q}”.` }); return }
      const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,wind_speed_10m,is_day&timezone=auto`)).json()
      const cur = w.current
      setState({ status: 'done', place: `${place.name}${place.country ? `, ${place.country}` : ''}`, temp: Math.round(cur.temperature_2m), wind: Math.round(cur.wind_speed_10m), day: cur.is_day === 1, kind: kindOf(cur.weather_code), time: cur.time })
    } catch {
      setState({ status: 'error', text: 'The weather service couldn’t be reached.' })
    }
  }
  useEffect(() => { Promise.resolve().then(() => look('Reykjavík')) }, [])

  const s = state
  const k = s.kind?.[1] ?? 'clear'
  return (
    <div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); look(city) }}>
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Any city…" aria-label="City"
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/30 px-4 py-2 text-lg text-lichen focus:border-white/40 focus:outline-none" />
        <button type="submit" className="rounded-full bg-[#7dd3fc] px-5 font-display text-sm font-bold text-[#06140f] hover:brightness-110">Look outside</button>
      </form>
      <div className={`weather-window mt-4 ${s.status === 'done' ? `w-${k} ${s.day ? 'day' : 'night'}` : 'night'}`}>
        <div className="weather-sky" />
        <div className="weather-orb" />
        {['partly', 'cloudy', 'rain', 'snow', 'storm', 'fog'].includes(k) && s.status === 'done' && [0, 1, 2].map((i) => <span key={i} className={`weather-cloud c${i}`} />)}
        {(k === 'rain' || k === 'storm' || k === 'snow') && s.status === 'done' && (
          <div className={k === 'snow' ? 'weather-snow' : 'weather-rain'}>{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i % 10) * 0.13}s` }} />)}</div>
        )}
        {k === 'storm' && s.status === 'done' && <div className="weather-flash" />}
        <div className="weather-panes" />
        <div className="relative z-[2] p-5">
          {s.status === 'loading' && <p className="italic text-white/80">Opening the window…</p>}
          {s.status === 'error' && <p className="italic text-red-200">{s.text}</p>}
          {s.status === 'done' && (
            <>
              <p className="font-display text-sm tracking-[0.25em] text-white/80">{s.place.toUpperCase()}</p>
              <p className="font-display text-6xl font-bold text-white drop-shadow">{s.temp}°C</p>
              <p className="text-xl italic text-white/90">{s.kind[2]} · wind {s.wind} km/h · {s.day ? 'daytime' : 'night-time'} there</p>
            </>
          )}
        </div>
      </div>
      <p className="mt-2 text-right text-xs italic text-lichen/40">Weather from Open-Meteo</p>
    </div>
  )
}
