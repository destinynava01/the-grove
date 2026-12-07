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
// The ones already chosen for my own children, by name; anyone else takes the next unused game
const CHOSEN = { orso: ['Fighter', 'January 20'], corvina: ['Dark Mage', 'September 25'], "fay'lin": ['Myrmidon', 'September 17'] }

export const gameOf = (birthday) => NEW_GAMES.find(([d]) => d === birthday)?.[1] ?? null

// A character's profile: the game's (or my defaults for my own children), with anything I've changed on top
export function profileOf(c, { originals = [], roster = {} } = {}) {
  let base = PROFILE[c.id]
  if (!base && c.original) {
    base = CHOSEN[c.name.trim().toLowerCase()]
    if (!base) {
      const taken = new Set(originals.map((o) => CHOSEN[o.name.trim().toLowerCase()]?.[1]).filter(Boolean))
      const unnamed = originals.filter((o) => !CHOSEN[o.name.trim().toLowerCase()])
      const free = NEW_GAMES.filter(([d]) => !taken.has(d))
      base = ['', free[unnamed.findIndex((o) => o.id === c.id) % free.length]?.[0] ?? '']
    }
  }
  const mine = roster[c.id] ?? {}
  return { cls: mine.cls ?? base?.[0] ?? '', birthday: mine.birthday ?? base?.[1] ?? '', about: mine.about ?? '' }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// For sorting by birthday through the year: 'May 27' → 527; anything unreadable goes last
export const dayOfYear = (b) => {
  const [m, d] = (b || '').split(' ')
  const i = MONTHS.indexOf(m)
  return i < 0 ? 9999 : (i + 1) * 100 + (parseInt(d, 10) || 0)
}
