// The army's roster, as the game keeps it: each character's starting class and birthday, from the Fire Emblem Wiki.
// Robin's birthday is the player's to choose, so it's left for me to fill in.
export const PROFILE = {
  chrom: ['Lord', 'May 27'], robin: ['Tactician', ''], lissa: ['Cleric', 'March 6'], frederick: ['Great Knight', 'August 26'],
  sully: ['Cavalier', 'December 5'], virion: ['Archer', 'December 10'], stahl: ['Cavalier', 'June 16'], vaike: ['Fighter', 'December 26'],
  miriel: ['Mage', 'February 12'], sumia: ['Pegasus Knight', 'November 24'], kellam: ['Knight', 'June 24'], lonqu: ['Myrmidon', 'October 10'],
  ricken: ['Mage', 'May 23'], maribelle: ['Troubadour', 'April 14'], panne: ['Taguel', 'November 18'], gaius: ['Thief', 'January 2'],
  cordelia: ['Pegasus Knight', 'July 7'], gregor: ['Mercenary', 'January 27'], nowi: ['Manakete', 'September 21'], libra: ['War Monk', 'July 1'],
  tharja: ['Dark Mage', 'April 2'], anna: ['Trickster', 'June 11'], olivia: ['Dancer', 'August 20'], cherche: ['Wyvern Rider', 'October 17'],
  henry: ['Dark Mage', 'November 13'], sayri: ['Swordmaster', 'January 11'], tiki: ['Manakete', 'February 28'], basilio: ['Warrior', 'August 13'],
  flavia: ['Hero', 'October 28'], donnel: ['Villager', 'June 4'], emmeryn: ['Sage', 'December 23'], priam: ['Hero', 'February 9'],
  aversa: ['Dark Flier', 'November 3'], gangrel: ['Trickster', 'March 16'], walhart: ['Conqueror', 'September 14'], yenfay: ['Swordmaster', 'July 23'],
  lucina: ['Lord', 'April 20'], owain: ['Myrmidon', 'July 15'], inigo: ['Mercenary', 'August 7'], brady: ['Priest', 'February 22'],
  kjelle: ['Knight', 'September 29'], cynthia: ['Pegasus Knight', 'May 14'], severa: ['Mercenary', 'January 21'], gerome: ['Wyvern Rider', 'September 1'],
  morgan: ['Tactician', 'May 5'], yarne: ['Taguel', 'March 14'], laurent: ['Mage', 'April 25'], noire: ['Archer', 'October 7'], nah: ['Manakete', 'March 29'],
}

// The game's children are each born on the day a Fire Emblem game came out in Japan (Lucina on FE1's, Severa on
// FE3's). Children of my own follow that, with the games that came after Awakening, newest first.
export const NEW_GAMES = [
  ['September 17', "Fortune's Weave (2026)"], ['September 25', 'Shadows (2025)'], ['January 20', 'Engage (2023)'],
  ['June 24', 'Three Hopes (2022)'], ['July 26', 'Three Houses (2019)'], ['September 28', 'Warriors (2017)'],
  ['February 2', 'Heroes (2017)'], ['June 25', 'Fates (2015)'],
]
// The ones already chosen for my own children, by name; anyone else takes the next unused game. Each has a barracks
// roster entry in the game's manner: who they are, then a "The most…" (the birthday is added after it, as for everyone)
const CHOSEN = {
  orso: ['Fighter', 'January 20', 'Flavia\'s future son, a towering Feroxi warrior with his father\'s build and his mother\'s grin. He will wager on anything, win or lose, and laughs loudest either way. The most likely to bet the army\'s rations.'],
  corvina: ['Dark Mage', 'July 26', 'Aversa\'s future daughter, a sly mage with a flair for the dramatic. She delights in outdoing Morgan at anything, from tactics to teatime, and never lets a win go unmentioned. The quickest to say "I told you so."'],
  "fay'lin": ['Myrmidon', 'September 17', 'Say\'ri\'s future daughter, a cheerful swordswoman who would sooner skip stones than stand on ceremony. She has her mother\'s blade, but her father\'s easy smile and country ways. The most at home in a pigpen.'],
}
// The children of my own planned for Ale's Awakening, and the parent each is fixed to (the other is whoever that one marries)
export const PLANNED = [['Orso', 'flavia'], ['Corvina', 'aversa'], ["Fay'lin", 'sayri']]
export const keyOf = (name) => name.trim().toLowerCase().replace(/[‘’`]/g, "'")

// A character's profile: the game's (or my defaults for my own children), with anything I've changed on top
export function profileOf(c, { originals = [], roster = {} } = {}) {
  let base = PROFILE[c.id]
  if (!base && c.original) {
    base = CHOSEN[keyOf(c.name)]
    if (!base) {
      const taken = new Set(originals.map((o) => CHOSEN[keyOf(o.name)]?.[1]).filter(Boolean))
      const unnamed = originals.filter((o) => !CHOSEN[keyOf(o.name)])
      const free = NEW_GAMES.filter(([d]) => !taken.has(d))
      base = ['', free[unnamed.findIndex((o) => o.id === c.id) % free.length]?.[0] ?? '']
    }
  }
  const mine = roster[c.id] ?? {}
  // blurb: the roster entry I've written, or my child's; null means the game's, read from the wiki
  return { cls: mine.cls ?? base?.[0] ?? '', birthday: mine.birthday ?? base?.[1] ?? '', about: mine.about ?? '', blurb: mine.blurb ?? base?.[2] ?? null }
}

// The game's barracks roster entries ("Chrom's future daughter, a kind and just princess… The least likely to get a
// joke."), read live from the Serenes Forest wiki's transcript, like the scripts: none of it is kept here. The
// "Born on…" each ends with is left off; the page adds the birthday from the profile, so it follows any change.
const SF = 'https://wiki.serenesforest.net/api.php'
const squash = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z]/g, '')
let entries = null
function loadEntries() {
  if (!entries) {
    const q = new URLSearchParams({ action: 'parse', page: 'Barracks Roster (Awakening)', prop: 'wikitext', format: 'json', origin: '*' })
    entries = fetch(`${SF}?${q}`).then((r) => r.json()).then((d) => readEntries(d.parse?.wikitext?.['*'] ?? ''))
      .catch(() => { entries = null; return new Map() })
  }
  return entries
}
export function readEntries(wikitext) {
  const out = new Map()
  for (const row of wikitext.split(/\n\|-/)) {
    const cells = row.split('\n').filter((l) => l.startsWith('|') && !l.startsWith('|}') && !l.startsWith('{|'))
    const who = row.match(/'''(.+?)'''/)?.[1]
    if (!who || cells.length < 3) continue
    const text = cells.at(-1).slice(1).replace(/\s*Born(?: on)?\s+[^.]*\.?\s*$/, '').trim()
    out.set(squash(who), text)
  }
  return out
}
export const loadEntry = (id) => loadEntries().then((m) => m.get(squash(id)) ?? null)

// Robin's and Morgan's entries are written both ways ("his/her", "his mother/her father"): pick one, when known
const BOTH = new Set(['he', 'his', 'him', 'himself', 'son', 'boy'])
export function forGender(text, female) {
  if (female === null || female === undefined) return text
  return text.replace(/his mother\/her father/g, female ? 'her father' : 'his mother')
    .replace(/\b([A-Za-z]+)\/([A-Za-z]+)\b/g, (all, a, b) => (BOTH.has(a.toLowerCase()) ? (female ? b : a) : all))
}

// "May 27" → "May 27th", as the roster writes birthdays
export function withOrdinal(b) {
  const m = (b || '').match(/^(\D+?)\s*(\d{1,2})$/)
  if (!m) return b
  const n = +m[2]
  const th = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${m[1]} ${n}${th}`
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// For sorting by birthday through the year: 'May 27' → 527; anything unreadable goes last
export const dayOfYear = (b) => {
  const [m, d] = (b || '').split(' ')
  const i = MONTHS.indexOf(m)
  return i < 0 ? 9999 : (i + 1) * 100 + (parseInt(d, 10) || 0)
}
