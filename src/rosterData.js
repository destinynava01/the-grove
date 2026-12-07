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
// The ones already chosen for my own children, by name; anyone else takes the next unused game. Each has a roster
// description in the game's manner: two short lines.
const CHOSEN = {
  orso: ['Fighter', 'January 20', 'A towering Feroxi warrior\nwho will wager on anything.'],
  corvina: ['Dark Mage', 'July 26', 'A sly dark mage who can\'t\nresist a chance to show off.'],
  "fay'lin": ['Myrmidon', 'September 17', 'A carefree swordswoman\nwith a farm girl\'s heart.'],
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
  // blurb: the roster description I've written, or my child's; null means the game's, read from the wiki
  return { cls: mine.cls ?? base?.[0] ?? '', birthday: mine.birthday ?? base?.[1] ?? '', about: mine.about ?? '', blurb: mine.blurb ?? base?.[2] ?? null }
}

// The game's roster description of a character ("An enigmatic knight with / a love for training."), read live from
// the flavor text on their Fire Emblem Wiki page, like the scripts: none of it is kept here
const API = 'https://fireemblemwiki.org/w/api.php'
const blurbs = new Map()
export function loadBlurb(page) {
  if (!blurbs.has(page)) {
    const q = new URLSearchParams({ action: 'parse', page, prop: 'wikitext', format: 'json', origin: '*', redirects: '1' })
    blurbs.set(page, fetch(`${API}?${q}`).then((r) => r.json()).then((d) => readBlurb(d.parse?.wikitext?.['*'] ?? ''))
      .catch(() => { blurbs.delete(page); return null }))
  }
  return blurbs.get(page)
}
export function readBlurb(wikitext) {
  for (const cell of wikitext.split('{{DescriptionCell').slice(1)) {
    const game = cell.match(/\|\s*game\s*=([^\n]*)/)?.[1] ?? ''
    const text = cell.match(/\|\s*english\s*=([^\n]*)/)?.[1]
    if (/Awakening|FE13/.test(game) && text) {
      return text.replace(/<br\s*\/?>/gi, '\n').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?|\{\{[^}]*\}\}/g, '').trim()
    }
  }
  return null
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// For sorting by birthday through the year: 'May 27' → 527; anything unreadable goes last
export const dayOfYear = (b) => {
  const [m, d] = (b || '').split(' ')
  const i = MONTHS.indexOf(m)
  return i < 0 ? 9999 : (i + 1) * 100 + (parseInt(d, 10) || 0)
}
