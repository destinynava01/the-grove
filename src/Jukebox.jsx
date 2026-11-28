import { useEffect, useRef, useState } from 'react'
import { RECORDS, spotifyUri } from './music'

// The jukebox: a stop on the path (JukeboxProp) and the music player it opens (MusicPlayer), which lives at the top of
// the app so the music keeps going while you walk around. Music comes from Spotify's embed player.

// Spotify's iFrame API: loaded once, the first time the jukebox is opened
let spotifyApi = null
function loadSpotify() {
  if (!spotifyApi) {
    spotifyApi = new Promise((resolve, reject) => {
      window.onSpotifyIframeApiReady = resolve
      const s = document.createElement('script')
      s.src = 'https://open.spotify.com/embed/iframe-api/v1'
      s.async = true
      s.onerror = () => { spotifyApi = null; reject(new Error('Spotify could not be reached')) }
      document.body.appendChild(s)
    })
  }
  return spotifyApi
}

export function MusicPlayer({ music, setMusic }) {
  const holder = useRef(null)
  const controller = useRef(null)
  const [failed, setFailed] = useState(false)
  const record = RECORDS[music.record] ?? RECORDS[0]
  const uri = record && spotifyUri(record.url)

  // Make the Spotify player once, then just switch what it plays
  useEffect(() => {
    if (!uri) return
    if (controller.current) { controller.current.loadUri(uri); return }
    let gone = false
    loadSpotify().then((api) => {
      if (gone || !holder.current) return
      const slot = document.createElement('div')
      holder.current.appendChild(slot)
      api.createController(slot, { uri, width: '100%', height: 152 }, (c) => {
        if (gone) { c.destroy(); return }
        controller.current = c
        c.addListener('playback_update', (e) => setMusic((m) => (m.playing === !e.data.isPaused ? m : { ...m, playing: !e.data.isPaused })))
      })
    }).catch(() => setFailed(true))
    return () => { gone = true }
  }, [uri, setMusic])
  useEffect(() => () => { controller.current?.destroy(); controller.current = null }, [])

  return (
    <div className={`music-player ${music.small ? 'small' : ''}`} role="region" aria-label="The jukebox">
      <div className="flex items-center gap-3">
        <span className={`music-record ${music.playing ? 'spinning' : ''}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xs tracking-[0.3em] text-ember/80">THE JUKEBOX</p>
          <p className="truncate text-lg italic text-lichen/90">{record?.title ?? 'No records yet'}</p>
        </div>
        <button type="button" onClick={() => setMusic((m) => ({ ...m, small: !m.small }))} className="music-btn" aria-label={music.small ? 'Show the player' : 'Tuck the player away'}>{music.small ? '▴' : '–'}</button>
        <button type="button" onClick={() => setMusic((m) => ({ ...m, open: false, playing: false }))} className="music-btn" aria-label="Close the jukebox (stops the music)">×</button>
      </div>
      <div className="music-body">
        {RECORDS.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {RECORDS.map((r, i) => (
              <button key={r.url} type="button" onClick={() => setMusic((m) => ({ ...m, record: i }))} aria-pressed={i === music.record}
                className={`rounded-full border px-3 py-0.5 font-display text-xs tracking-wide transition ${i === music.record ? 'border-ember bg-ember/15 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`}>
                {r.title}
              </button>
            ))}
          </div>
        )}
        {failed && <p className="mt-3 text-sm italic text-red-300">Spotify couldn’t be reached. Check your connection and try again.</p>}
        {!uri && !failed && <p className="mt-3 text-sm italic text-lichen/60">That record’s link doesn’t look like a Spotify link.</p>}
        <div ref={holder} className="mt-3 overflow-hidden rounded-xl" />
      </div>
    </div>
  )
}

// The jukebox standing beside the path; the record spins and notes rise while music plays
export function JukeboxProp({ playing, onPlay }) {
  return (
    <button type="button" data-place="jukebox" onClick={onPlay} className={`jukebox group ${playing ? 'playing' : ''}`} aria-label="The jukebox: play music">
      <svg viewBox="0 0 120 160" className="block w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="jb-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7a4a26" /><stop offset="1" stopColor="#3a2212" /></linearGradient>
          <linearGradient id="jb-neon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f472b6" /><stop offset="0.5" stopColor="#fde68a" /><stop offset="1" stopColor="#7dd3fc" /></linearGradient>
        </defs>
        <ellipse cx="60" cy="156" rx="50" ry="5" fill="#000" opacity="0.4" />
        <path d="M12 154 L12 62 Q12 10 60 10 Q108 10 108 62 L108 154 Z" fill="url(#jb-wood)" stroke="#241a17" strokeWidth="2" />
        <path d="M20 62 Q20 18 60 18 Q100 18 100 62" fill="none" stroke="url(#jb-neon)" strokeWidth="5" strokeLinecap="round" className="jukebox-neon" />
        <path d="M28 64 Q28 28 60 28 Q92 28 92 64 L92 84 L28 84 Z" fill="#0f172a" stroke="#241a17" strokeWidth="1.5" />
        <g className="jukebox-disc">
          <circle cx="60" cy="62" r="18" fill="#111" />
          <circle cx="60" cy="62" r="13" fill="none" stroke="#333" strokeWidth="1" />
          <circle cx="60" cy="62" r="8" fill="none" stroke="#333" strokeWidth="1" />
          <circle cx="60" cy="62" r="5" fill="#f472b6" />
          <path d="M60 44 A18 18 0 0 1 75 52" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="2" />
        </g>
        <rect x="24" y="92" width="72" height="40" rx="6" fill="#2a1a0e" stroke="#241a17" strokeWidth="1.5" />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={32 + i * 11} y1="98" x2={32 + i * 11} y2="126" stroke="#fde68a" strokeOpacity="0.35" strokeWidth="2.4" strokeLinecap="round" />)}
        {[36, 52, 68, 84].map((x, i) => <circle key={x} cx={x} cy="142" r="3.4" fill={['#f472b6', '#fde68a', '#86efac', '#7dd3fc'][i]} stroke="#241a17" strokeWidth="1" />)}
      </svg>
      <span className="jukebox-notes" aria-hidden="true"><i>♪</i><i>♫</i><i>♪</i></span>
      <span className="mt-1 block text-center font-display text-[0.65rem] tracking-[0.3em] text-ember/80">THE JUKEBOX</span>
    </button>
  )
}
