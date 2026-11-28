// The jukebox's records. Paste any Spotify link: a playlist, album, song, artist or podcast
// (in Spotify: Share → Copy link). With no records here, the jukebox doesn't appear on the path.
//   title   what the record is called on the jukebox
//   url     the Spotify link
export const RECORDS = [
  { title: 'A medley of my likes', url: 'https://open.spotify.com/playlist/1tDcXmzlr4BKEQBVgd8fyl' },
  // { title: 'Another record', url: 'https://open.spotify.com/playlist/…' },
]

// 'https://open.spotify.com/intl-es/playlist/abc123?si=…' → 'spotify:playlist:abc123'
export function spotifyUri(url) {
  const m = String(url).match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]+)/)
  return m ? `spotify:${m[1]}:${m[2]}` : null
}
