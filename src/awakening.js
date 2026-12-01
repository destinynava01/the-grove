// Fire Emblem Awakening, as reference for writing Ale's Awakening: the chapters in order, the cast, and the scripts,
// read live from the Fire Emblem Wiki (fireemblemwiki.org). Only the scripts' plain text is used; nothing from the
// wiki runs here, and nothing is copied into the Grove.

const API = 'https://fireemblemwiki.org/w/api.php'
export const wikiUrl = (page) => `https://fireemblemwiki.org/wiki/${encodeURIComponent(page.replace(/ /g, '_')).replace(/%2F/g, '/')}`

// [label, wiki page], in the game's order
export const CHAPTERS = [
  ['Main story', [
    ['Premonition: Invisible Ties', 'Invisible Ties (premonition)'], ['Prologue: The Verge of History', 'The Verge of History'],
    ['1: Unwelcome Change', 'Unwelcome Change'], ['2: Shepherds', 'Shepherds (chapter)'], ['3: Warrior Realm', 'Warrior Realm'],
    ['4: Two Falchions', 'Two Falchions'], ['5: The Exalt and the King', 'The Exalt and the King'], ['6: Foreseer', 'Foreseer'],
    ['7: Incursion', 'Incursion'], ['8: The Grimleal', 'The Grimleal'], ['9: Emmeryn', 'Emmeryn (chapter)'], ['10: Renewal', 'Renewal (chapter)'],
    ['11: Mad King Gangrel', 'Mad King Gangrel'], ['12: The Seacomers', 'The Seacomers'], ['13: Of Sacred Blood', 'Of Sacred Blood'],
    ['14: Flames on the Blue', 'Flames on the Blue'], ['15: Smoldering Resistance', 'Smoldering Resistance'], ['16: Naga\'s Voice', 'Naga\'s Voice'],
    ['17: Inexorable Death', 'Inexorable Death'], ['18: Sibling Blades', 'Sibling Blades'], ['19: The Conqueror', 'The Conqueror'],
    ['20: The Sword or the Knee', 'The Sword or the Knee'], ['21: Five Gemstones', 'Five Gemstones'], ['22: An Ill Presage', 'An Ill Presage'],
    ['23: Invisible Ties', 'Invisible Ties'], ['24: Awakening', 'Awakening (chapter)'], ['25: To Slay a God', 'To Slay a God'], ['Endgame: Grima', 'Grima (chapter)'],
  ]],
  ['Paralogues', [
    ['1: Sickle to Sword', 'Sickle to Sword'], ['2: The Secret Seller', 'The Secret Seller'], ['3: A Strangled Peace', 'A Strangled Peace'],
    ['4: Anna the Merchant', 'Anna the Merchant'], ['5: Scion of Legend', 'Scion of Legend'], ['6: A Man for Flowers', 'A Man for Flowers'],
    ['7: Noble Lineage', 'Noble Lineage'], ['8: A Duel Disgraced', 'A Duel Disgraced'], ['9: Wings of Justice', 'Wings of Justice'],
    ['10: Ambivalence', 'Ambivalence'], ['11: Twin Wyverns', 'Twin Wyverns'], ['12: Disowned by Time', 'Disowned by Time'],
    ['13: Rival Bands', 'Rival Bands'], ['14: Shadow in the Sands', 'Shadow in the Sands'], ['15: A Shot from the Dark', 'A Shot from the Dark'],
    ['16: Daughter to Dragons', 'Daughter to Dragons'], ['17: The Threat of Silence', 'The Threat of Silence'], ['18: The Dead King\'s Lament', 'The Dead King\'s Lament'],
    ['19: Irreconcilable Paths', 'Irreconcilable Paths'], ['20: A Hard Miracle', 'A Hard Miracle'], ['21: Ghost of a Blade', 'Ghost of a Blade'],
    ['22: The Wellspring of Truth', 'The Wellspring of Truth'], ['23: The Radiant Hero', 'The Radiant Hero (Awakening)'],
  ]],
]
export const chapterLabel = (page) => CHAPTERS.flatMap(([, list]) => list).find(([, p]) => p === page)?.[0] ?? page

// The cast. Children from the future have one parent fixed by the game (parent); the other is whoever that parent
// marries. Everyone else can be paired freely: this is my story, so the game's support rules don't bind it.
const FIRST = ['Chrom', 'Robin', 'Lissa', 'Frederick', 'Sully', 'Virion', 'Stahl', 'Vaike', 'Miriel', 'Sumia', 'Kellam', 'Lon\'qu',
  'Ricken', 'Maribelle', 'Panne', 'Gaius', 'Cordelia', 'Gregor', 'Nowi', 'Libra', 'Tharja', 'Anna', 'Olivia', 'Cherche', 'Henry',
  'Say\'ri', 'Tiki', 'Basilio', 'Flavia', 'Donnel', 'Emmeryn', 'Priam', 'Aversa', 'Gangrel', 'Walhart', 'Yen\'fay']
const CHILDREN = [['Lucina', 'Chrom'], ['Owain', 'Lissa'], ['Inigo', 'Olivia'], ['Brady', 'Maribelle'], ['Kjelle', 'Sully'],
  ['Cynthia', 'Sumia'], ['Severa', 'Cordelia'], ['Gerome', 'Cherche'], ['Morgan', 'Robin'], ['Yarne', 'Panne'], ['Laurent', 'Miriel'],
  ['Noire', 'Tharja'], ['Nah', 'Nowi']]
const WIKI_PAGE = { Anna: 'Anna (Awakening)' }
const id = (name) => name.toLowerCase().replace(/[^a-z]/g, '')
export const CAST = [
  ...FIRST.map((name) => ({ id: id(name), name, wiki: WIKI_PAGE[name] ?? name, gen: 1 })),
  ...CHILDREN.map(([name, parent]) => ({ id: id(name), name, wiki: name, gen: 2, parent: id(parent) })),
]

// ---- Scripts ----

const cache = new Map()
export function loadScript(page) {
  if (!cache.has(page)) {
    const q = new URLSearchParams({ action: 'parse', page: `${page}/Script`, prop: 'wikitext', format: 'json', origin: '*' })
    cache.set(page, fetch(`${API}?${q}`).then((r) => {
      if (!r.ok) throw new Error(`The wiki answered ${r.status}`)
      return r.json()
    }).then((d) => {
      if (d.error) throw new Error(d.error.code === 'missingtitle' ? 'The wiki has no script for this chapter yet.' : d.error.info)
      return parseScript(d.parse.wikitext['*'])
    }).catch((e) => { cache.delete(page); throw e }))
  }
  return cache.get(page)
}

// Wiki markup to plain text: links to their words, templates and tags dropped
const plain = (s) => s
  .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
  .replace(/\{\{[^{}]*\}\}/g, '')
  .replace(/<br\s*\/?>/gi, '')
  .replace(/<\/?[a-z][a-z0-9]*(\s[^<>]*)?\/?>/gi, '') // HTML tags, not the script's <him/her>
  .replace(/'''|''/g, '')
  .replace(/&nbsp;/g, ' ')
  .trim()

// A script as sections: { level, title, key, lines: [{ who, says } | { note }] }
export function parseScript(text) {
  const sections = []
  let current = { level: 2, title: 'Start', key: 'start', lines: [] }
  const path = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    const head = line.match(/^(={2,5})\s*(.*?)\s*\1$/)
    if (head) {
      if (current.lines.length || current.key !== 'start') sections.push(current)
      const level = head[1].length
      path.length = level - 2
      path[level - 2] = plain(head[2])
      current = { level, title: plain(head[2]), key: path.join(' › '), lines: [] }
      continue
    }
    if (!line || line.startsWith('{|') || line.startsWith('|') || line.startsWith('[[Category') || line.startsWith('__')) continue
    const said = line.match(/^'''([^']+?):?'''\s*:?\s*(.*)$/)
    if (said) current.lines.push({ who: plain(said[1]).replace(/:$/, ''), says: plain(said[2]) })
    else {
      const t = plain(line)
      if (t) current.lines.push({ note: t.replace(/^\((.*)\)$/, '$1') })
    }
  }
  sections.push(current)
  return sections.filter((s) => s.lines.length || sections.some((o) => o.key.startsWith(`${s.key} › `)))
}

// The script speaks of "Robin" and "<him/her>"; this lets it speak of Ale instead (or just reads "him/her")
export function asAvatar(text, name) {
  if (!name) return text.replace(/<([^<>\s]+\/[^<>\s]+)>/g, '$1')
  return text
    .replace(/\bRobin\b/g, name)
    .replace(/<he\/she>/gi, 'they').replace(/<him\/her>/gi, 'them').replace(/<his\/her>/gi, 'their').replace(/<his\/hers>/gi, 'theirs')
    .replace(/<himself\/herself>/gi, 'themself').replace(/<man\/woman>/gi, 'person').replace(/<boy\/girl>/gi, 'kid')
    .replace(/<[^<>/]+\/[^<>]+>/g, (m) => m.slice(1, -1))
}
