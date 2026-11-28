import { Component, useEffect, useRef, useState } from 'react'
import { RECORDS, spotifyUri } from './music'

// The jukebox: a stop on the path (JukeboxProp) and the music player it opens (MusicPlayer), which lives at the top of
// the app so the music keeps going while you walk around. Music comes from Spotify's embed player.

// ---- Lyrics ----
// Spotify says which song is playing and where it's up to; its public oEmbed gives the song's name, and LRCLIB
// (a free, community-made lyrics library) gives the words, usually with a time for each line.
const lyricsCache = new Map()

async function songTitle(trackUri) {
  const id = trackUri.split(':')[2]
  const r = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${id}`)
  if (!r.ok) throw new Error('no title')
  return (await r.json()).title
}

// "[01:02.34] words" → { t: 62340, text: 'words' }
function parseSynced(text) {
  return text.split('\n').map((line) => {
    const m = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s?(.*)$/)
    return m && { t: (Number(m[1]) * 60 + Number(m[2])) * 1000, text: m[3] }
  }).filter(Boolean)
}

async function findLyrics(trackUri, durationMs) {
  if (lyricsCache.has(trackUri)) return lyricsCache.get(trackUri)
  const title = await songTitle(trackUri)
  const search = async (name) => {
    const r = await fetch(`https://lrclib.net/api/search?track_name=${encodeURIComponent(name)}`)
    return r.ok ? r.json() : []
  }
  let hits = await search(title)
  const plain = title.replace(/\s*[([].*?[)\]]\s*/g, ' ').replace(/\s+-\s+.*$/, '').trim()
  if (!hits.length && plain && plain !== title) hits = await search(plain)
  // Prefer a version the same length as the song (when Spotify is playing the whole thing), then one with timings
  const full = durationMs > 35000
  hits.sort((a, b) => {
    const close = (h) => (full && Math.abs(h.duration * 1000 - durationMs) < 4000 ? 0 : 1)
    return close(a) - close(b) || Number(!a.syncedLyrics) - Number(!b.syncedLyrics)
  })
  const best = hits.find((h) => h.syncedLyrics || h.plainLyrics || h.instrumental)
  const result = !best ? { title, none: true }
    : best.instrumental ? { title, instrumental: true }
    : { title, lines: best.syncedLyrics ? parseSynced(best.syncedLyrics) : null, plain: best.plainLyrics || '' }
  lyricsCache.set(trackUri, result)
  return result
}

function Lyrics({ track }) {
  const [found, setFound] = useState(null)
  const [now, setNow] = useState(0)
  const box = useRef(null)
  const uri = track?.uri
  const preview = track && track.duration > 0 && track.duration < 31000

  useEffect(() => {
    if (!uri) return
    let gone = false
    findLyrics(uri, track.duration).then((r) => { if (!gone) setFound({ uri, ...r }) }).catch(() => { if (!gone) setFound({ uri, error: true }) })
    return () => { gone = true }
  }, [uri]) // eslint-disable-line react-hooks/exhaustive-deps

  // Where the song is up to, ticking along between Spotify's updates
  useEffect(() => {
    if (!track) return
    const tick = () => setNow(track.paused ? track.position : track.position + (performance.now() - track.at))
    tick()
    const t = setInterval(tick, 200)
    return () => clearInterval(t)
  }, [track])

  const lines = uri && found && found.uri === uri && !preview ? found.lines : null
  let current = -1
  if (lines) for (let i = 0; i < lines.length && lines[i].t <= now + 250; i++) current = i
  useEffect(() => {
    const el = box.current?.querySelector('[data-current="true"]')
    if (el && box.current) box.current.scrollTo({ top: el.offsetTop - box.current.clientHeight / 2 + el.offsetHeight / 2, behavior: 'smooth' })
  }, [current])

  const note = (text) => <p className="py-6 text-center text-base italic text-lichen/55">{text}</p>
  let body
  if (!uri) body = note('Press play, and the words will appear here.')
  else if (!found || found.uri !== uri) body = note('Looking for the words…')
  else if (found.error) body = note('The lyrics library couldn’t be reached.')
  else if (found.none) body = note(`No lyrics found for “${found.title}”.`)
  else if (found.instrumental) body = note('♪ This one has no words ♪')
  else if (lines?.length) body = lines.map((l, i) => (
    <p key={i} data-current={i === current} className={`lyric-line ${i === current ? 'current' : i < current ? 'past' : ''}`}>{l.text || '♪'}</p>
  ))
  else body = (
    <>
      {preview && <p className="pb-2 text-center text-xs italic text-ember/70">Sign in to Spotify in this browser for whole songs; then the words follow along.</p>}
      <p className="whitespace-pre-line text-center text-base leading-relaxed text-lichen/85">{found.plain || found.lines?.map((l) => l.text).join('\n')}</p>
    </>
  )
  return (
    <div className="mt-3">
      {uri && found && found.uri === uri && found.title && <p className="truncate text-center font-display text-xs tracking-[0.2em] text-ember/70">{found.title.toUpperCase()}</p>}
      <div ref={box} className="lyrics-box">{body}</div>
      <p className="mt-1 text-right text-[0.65rem] italic text-lichen/35">Words from LRCLIB</p>
    </div>
  )
}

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
  const [track, setTrack] = useState(null) // { uri, position, duration, paused, at }
  const [showLyrics, setShowLyrics] = useState(false)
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
        c.addListener('playback_update', (e) => {
          const d = e.data
          setMusic((m) => (m.playing === !d.isPaused ? m : { ...m, playing: !d.isPaused }))
          if (d.playingURI?.startsWith('spotify:track:')) setTrack({ uri: d.playingURI, position: d.position, duration: d.duration, paused: d.isPaused, at: performance.now() })
        })
      })
    }).catch(() => setFailed(true))
    return () => { gone = true }
  }, [uri, setMusic])
  useEffect(() => () => { controller.current?.destroy(); controller.current = null }, [])

  return (
    <div className={`music-player ${music.small ? 'small' : ''} ${showLyrics ? 'with-lyrics' : ''}`} role="region" aria-label="The jukebox">
      <div className="flex items-center gap-3">
        <span className={`music-record ${music.playing ? 'spinning' : ''}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xs tracking-[0.3em] text-ember/80">THE JUKEBOX</p>
          <p className="truncate text-lg italic text-lichen/90">{record?.title ?? 'No records yet'}</p>
        </div>
        <button type="button" onClick={() => { setShowLyrics((v) => !v); setMusic((m) => ({ ...m, small: false })) }} aria-pressed={showLyrics}
          className={`rounded-full border px-2.5 py-0.5 font-display text-xs tracking-wide transition ${showLyrics ? 'border-ember bg-ember/15 text-white' : 'border-white/20 text-lichen/70 hover:border-white/45'}`}>Lyrics</button>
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
        {showLyrics && <Lyrics track={track} />}
      </div>
    </div>
  )
}

// If anything in the player ever breaks, hide just the player rather than the whole Grove
export class MusicBoundary extends Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() { return this.state.broken ? null : this.props.children }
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
