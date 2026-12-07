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
  // The game calls every DLC chapter a xenologue; here the ones with story weight are Xenologues, the lighter extras DLC
  ['Xenologues', [
    'Champions of Yore 1', 'Champions of Yore 2', 'Champions of Yore 3', 'Lost Bloodlines 1', 'Lost Bloodlines 2', 'Lost Bloodlines 3',
    'Smash Brethren 1', 'Smash Brethren 2', 'Smash Brethren 3', 'Rogues & Redeemers 1', 'Rogues & Redeemers 2', 'Rogues & Redeemers 3',
    'Death\'s Embrace', 'The Future Past 1', 'The Future Past 2', 'The Future Past 3', 'Apotheosis',
  ].map((p) => [p, p])],
  ['DLC', [
    'The Golden Gaffe', 'EXPonential Growth', 'Infinite Regalia', 'Five-Anna Firefight', 'Roster Rescue',
    'Harvest Scramble', 'Summer Scramble', 'Hot-Spring Scramble',
  ].map((p) => [p, p])],
]
// Each group's tab in the script panel
export const GROUP_TABS = { 'Main story': 'Story', Paralogues: 'Paralogues', Xenologues: 'Xenologues', DLC: 'DLC', 'Support conversations': 'Supports' }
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

// Each character's small portrait from Awakening, as the Fire Emblem Wiki serves it (the address only: the picture loads
// from the wiki, nothing is copied into the Grove). Robin and Morgan have a male and a female portrait ('robin:m', 'robin:f').
const PORTRAIT_FILES = {
  "anna": "8/8f/Small_portrait_anna_fe13.png", "aversa": "7/7b/Small_portrait_aversa_fe13.png",
  "basilio": "9/9a/Small_portrait_basilio_fe13.png", "brady": "9/9c/Small_portrait_brady_fe13.png",
  "cherche": "8/8b/Small_portrait_cherche_fe13.png", "chrom": "3/3a/Small_portrait_chrom_l_fe13.png",
  "cordelia": "b/be/Small_portrait_cordelia_fe13.png", "cynthia": "1/1e/Small_portrait_cynthia_fe13.png",
  "donnel": "9/9d/Small_portrait_donnel_fe13.png", "emmeryn": "2/2f/Small_portrait_emmeryn_fe13.png",
  "flavia": "c/c8/Small_portrait_flavia_fe13.png", "frederick": "2/22/Small_portrait_frederick_fe13.png",
  "gaius": "5/53/Small_portrait_gaius_fe13.png", "gangrel": "4/43/Small_portrait_gangrel_fe13.png",
  "gerome": "2/24/Small_portrait_gerome_fe13.png", "gregor": "1/17/Small_portrait_gregor_fe13.png",
  "henry": "b/bd/Small_portrait_henry_fe13.png", "inigo": "b/b8/Small_portrait_inigo_fe13.png",
  "kellam": "7/75/Small_portrait_kellam_fe13.png", "kjelle": "a/a1/Small_portrait_kjelle_fe13.png",
  "laurent": "a/a0/Small_portrait_laurent_fe13.png", "libra": "2/29/Small_portrait_libra_fe13.png",
  "lissa": "4/4f/Small_portrait_lissa_fe13.png", "lonqu": "2/2f/Small_portrait_lon%27qu_fe13.png",
  "lucina": "f/fe/Small_portrait_lucina_fe13.png", "maribelle": "4/49/Small_portrait_maribelle_fe13.png",
  "miriel": "c/c3/Small_portrait_miriel_fe13.png", "morgan:f": "5/51/Small_portrait_morgan_f_fe13.png",
  "morgan:m": "f/f8/Small_portrait_morgan_m_fe13.png", "nah": "c/cd/Small_portrait_nah_fe13.png",
  "noire": "1/1c/Small_portrait_noire_fe13.png", "nowi": "7/7b/Small_portrait_nowi_fe13.png",
  "olivia": "7/73/Small_portrait_olivia_fe13.png", "owain": "c/c4/Small_portrait_owain_fe13.png",
  "panne": "e/ea/Small_portrait_panne_fe13.png", "priam": "4/4b/Small_portrait_priam_fe13.png",
  "ricken": "0/0a/Small_portrait_ricken_fe13.png", "robin:f": "f/f3/Small_portrait_robin_f_fe13.png",
  "robin:m": "5/53/Small_portrait_robin_m_fe13.png", "sayri": "8/8e/Small_portrait_say%27ri_fe13.png",
  "severa": "5/5c/Small_portrait_severa_fe13.png", "stahl": "6/6d/Small_portrait_stahl_fe13.png",
  "sully": "0/09/Small_portrait_sully_fe13.png", "sumia": "7/7c/Small_portrait_sumia_fe13.png",
  "tharja": "2/27/Small_portrait_tharja_fe13.png", "tiki": "6/66/Small_portrait_tiki_fe13.png",
  "vaike": "c/cf/Small_portrait_vaike_fe13.png", "virion": "2/2e/Small_portrait_virion_fe13.png",
  "walhart": "9/9c/Small_portrait_walhart_fe13.png", "yarne": "1/14/Small_portrait_yarne_fe13.png",
  "yenfay": "8/83/Small_portrait_yen%27fay_fe13.png",
}
export const portraitUrl = (id, variant) => {
  if (id === 'robin' && variant === 'ale') return '/portraits/ale.png' // Ale's own portrait (in the Grove)
  const file = PORTRAIT_FILES[variant ? id + ':' + variant : id]
  return file ? 'https://cdn.fireemblemwiki.org/' + file : null
}
// Characters whose portrait is a choice (male or female), with nothing shown until it's made
export const PORTRAIT_CHOICE = ['robin', 'morgan']

// ---- Scripts ----

// Support conversations: each character's page holds all of theirs, one section per partner and one per rank.
// Robin and Morgan have one page per version.
const SUPPORT_PAGE = { tiki: 'Tiki/Supports (Awakening)' }
CHAPTERS.push(['Support conversations', [
  ['Robin (female)', 'Robin/Supports (female)'], ['Robin (male)', 'Robin/Supports (male)'],
  ...CAST.filter((c) => c.id !== 'robin' && c.id !== 'morgan').map((c) => [c.name, SUPPORT_PAGE[c.id] ?? `${c.wiki}/Supports`]),
  ['Morgan (male)', 'Morgan/Supports (male)'], ['Morgan (female)', 'Morgan/Supports (female)'],
].map(([label, p]) => [`Supports: ${label}`, p])])

// The wiki page holding a pick's text: a chapter's is its /Script page; a support page is already the page itself
export const textPage = (page) => (page.includes('/') ? page : `${page}/Script`)

const cache = new Map()
export function loadScript(page) {
  if (!cache.has(page)) {
    const q = new URLSearchParams({ action: 'parse', page: textPage(page), prop: 'wikitext', format: 'json', origin: '*' })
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
  .replace(/\{\{\s*(?:h|hover|hl)\s*\|([^|{}]*)\|([^|{}]*)[^{}]*\}\}/gi, (_, shown, real) => (shown.trim() === real.trim() ? shown : `${shown.trim()} (${real.trim()})`)) // a hidden name: ??? (Owain)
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
  const choices = {} // a {{Tab}} box splits the script on a choice: tab1=Yes, content1=what follows
  for (const raw of text.split('\n')) {
    let line = raw.trim()
    // Boxes spread over several lines ({{Tab, {{Image, {{ChapterNav ... }}): skip their frame, keep any dialogue
    if ((line.startsWith('{{') && !line.includes('}}')) || line === '}}') continue
    const tab = line.match(/^\|\s*tab(\d+)\s*=\s*(.*)$/)
    if (tab) { choices[tab[1]] = plain(tab[2]); continue }
    const branch = line.match(/^\|\s*content(\d+)\s*=\s*(.*)$/)
    if (branch) {
      current.lines.push({ note: `If you choose "${choices[branch[1]] ?? branch[1]}":`, choice: true })
      line = branch[2].trim()
    }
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
    const said = line.match(/^'''(.+?):?'''\s*:?\s*(.*)$/) // names can have an apostrophe: Lon'qu, Say'ri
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
  if (typeof text !== 'string') return ''
  if (!name) return text.replace(/<([^<>\s]+\/[^<>\s]+)>/g, '$1')
  return text
    .replace(/\bRobin\b/g, name)
    .replace(/<he\/she>/gi, 'they').replace(/<him\/her>/gi, 'them').replace(/<his\/her>/gi, 'their').replace(/<his\/hers>/gi, 'theirs')
    .replace(/<himself\/herself>/gi, 'themself').replace(/<man\/woman>/gi, 'person').replace(/<boy\/girl>/gi, 'kid')
    .replace(/<[^<>/]+\/[^<>]+>/g, (m) => m.slice(1, -1))
}

// ---- What my draft already says ----
// How much of a script line is in my chapter, from 0 to 1, so the panel can mark the lines I've written. I retell the
// lines in my own words, so this is loose: it counts the line's words that sit in a run of three the draft also has
// ("pay this actress", "into our flock"). A line of one or two words has to be in the draft whole.
const wordsOf = (s) => (s.toLowerCase().replace(/['’‘]/g, '').match(/[a-z0-9]+/g) ?? [])
const scriptWords = (says, avatar, female) => wordsOf(
  says.replace(/<([^<>/\s]+)\/([^<>\s]+)>/g, (_, him, her) => (female ? her : him)).replace(/\bRobin\b/g, avatar || 'Robin'))

export function draftIndex(body) {
  const w = wordsOf(body ?? '')
  const runs = new Set()
  for (let i = 0; i + 2 < w.length; i++) runs.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`)
  return { runs, all: ` ${w.join(' ')} ` }
}

export function inDraft(says, index, { avatar, female } = {}) {
  const w = scriptWords(says ?? '', avatar, female)
  if (!w.length) return 0
  if (w.length < 3) return index.all.includes(` ${w.join(' ')} `) ? 1 : 0
  const covered = new Array(w.length).fill(false)
  for (let i = 0; i + 2 < w.length; i++) {
    if (index.runs.has(`${w[i]} ${w[i + 1]} ${w[i + 2]}`)) covered[i] = covered[i + 1] = covered[i + 2] = true
  }
  return covered.filter(Boolean).length / w.length
}

// ---- Which version is mine ----
// Scripts hold every version of a scene: Chrom's proposal to each possible wife, Lucina meeting each possible mother,
// "If Robin is Lucina's mother (female only)", "Chrom talks to Kjelle if he is her father"... Given my bonds and
// Robin's version, this works out which of them happen in my story. Each section gets true (mine), false (not mine)
// or null (depends on something else, like who survived: always shown).
const CHROMS_WIVES = ['robin', 'sully', 'sumia', 'maribelle', 'olivia'] // otherwise he marries a village maiden

export function versions(sections, { partner, female }) {
  const chromsWife = partner('chrom')
  const rule = (title, parentTitle) => {
    const t = title.toLowerCase()
    const pt = (parentTitle ?? '').toLowerCase()
    let ok = null
    const and = (v) => { if (ok !== false) ok = v }
    if (/\(female only\)/.test(t)) and(female)
    if (/\(male only\)/.test(t)) and(!female)
    if (/^robin \(f\)/.test(t)) and(female)
    if (/^robin \(m\)/.test(t)) and(!female)
    if (/^morgan \(m\)/.test(t)) and(female) // Morgan is the other version from Robin
    if (/^morgan \(f\)/.test(t)) and(!female)
    if (/case of male morgan/.test(t)) and(female)
    if (/lucina married robin/.test(t)) and(partner('lucina') === 'robin')
    if (/robin is lucina's mother/.test(t)) and(partner('robin') === 'chrom')
    const father = t.match(/if (?:chrom|he) is (not )?(?:([a-z']+)'s|her|his) father/)
    if (father) {
      const child = CAST.find((c) => c.id === id(father[2] ?? t.match(/talks to ([a-z']+)/)?.[1] ?? ''))
      if (child?.parent) and((partner(child.parent) === 'chrom') !== Boolean(father[1]))
    }
    // A scene told once per wife or mother of Lucina: the one for Chrom's actual wife
    if (/chrom's (proposal|wife)|her mother|lucina's mother/.test(pt) && !/regardless/.test(t)) {
      const who = id(title.replace(/\(.*?\)/g, ''))
      if (who === 'maiden') and(!CHROMS_WIVES.includes(chromsWife))
      else if (CAST.some((c) => c.id === who)) and(who === chromsWife)
    }
    return ok
  }
  const byKey = new Map(sections.map((s) => [s.key, s]))
  const parentKey = (key) => key.split(' › ').slice(0, -1).join(' › ')
  const own = new Map(sections.map((s) => [s.key, rule(s.title, byKey.get(parentKey(s.key))?.title)]))
  // "Normal": the version for when none of its siblings' conditions hold
  for (const s of sections) {
    if (!/^(normal|default|otherwise)$/i.test(s.title)) continue
    const siblings = sections.filter((o) => o !== s && o.level === s.level && parentKey(o.key) === parentKey(s.key))
    if (siblings.some((o) => own.get(o.key) !== null)) own.set(s.key, !siblings.some((o) => own.get(o.key) === true))
  }
  // Inside a version that isn't mine, nothing is mine
  const result = new Map()
  for (const s of sections) {
    let v = own.get(s.key)
    for (let k = parentKey(s.key); k; k = parentKey(k)) if (own.get(k) === false) v = false
    result.set(s.key, v)
  }
  return result
}

// Lines said by one of several possible people (the Endgame's words from Robin's spouse and children): only the ones
// who are really there. Gives back the lines to show, or null when the section isn't that kind.
export function onlyPresent(section, { partner }) {
  if (section.title === 'Spouse') return section.lines.filter((l) => !l.who || id(l.who) === partner('robin'))
  if (section.title === 'Children') {
    const kids = CAST.filter((c) => c.parent === 'robin' || (c.parent && c.parent === partner('robin'))).map((c) => c.id)
    return section.lines.filter((l) => !l.who || kids.includes(id(l.who)))
  }
  return null
}

// ---- Children of my own ----
// Original children from the future, kept with the bonds: { id ('oc-…'), name, parent (the parent the child is
// fixed to, like the game's mothers), portrait (a small data URL, optional) }. With them, the cast is the game's
// plus mine, read the same way everywhere.
export const castWith = (originals = []) => [
  ...CAST,
  ...originals.map((o) => ({ id: o.id, name: o.name || 'Unnamed child', wiki: null, gen: 2, parent: o.parent, original: true, portrait: o.portrait || '' })),
]

// ---- Scripts of my own ----
// Written like the support drafts: "#" headings for parts ("## C", "### At the start of turn 1"), "**Name:** words"
// (or "Name: words") for lines, and anything else, like "*(After Ch 18)*", as a note. The shallowest heading is a
// top-level part. A chapter follows one as script_page 'created:<id>'.
export const CREATED = 'created:'
export const isCreated = (page) => typeof page === 'string' && page.startsWith(CREATED)

export function parseCreated(text = '') {
  const raw = text.split('\n').map((l) => l.trim())
  const depths = raw.map((l) => l.match(/^(#{1,6})\s/)?.[1].length).filter(Boolean)
  const top = depths.length ? Math.min(...depths) : 1
  const sections = []
  let current = { level: 2, title: 'The scene', key: 'start', lines: [] }
  const path = []
  const clean = (s) => s.replace(/\*\*|__/g, '').replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|$|[.,!?])/g, '$1$2').trim()
  for (const line of raw) {
    if (!line || /^-{3,}$/.test(line)) continue
    const head = line.match(/^(#{1,6})\s+(.*)$/)
    if (head) {
      if (current.lines.length || current.key !== 'start') sections.push(current)
      const level = Math.min(5, 2 + head[1].length - top)
      path.length = level - 2
      path[level - 2] = clean(head[2])
      current = { level, title: clean(head[2]), key: path.join(' › '), lines: [] }
      continue
    }
    const said = line.match(/^\*\*([^*]{1,40}?):\*\*\s*(.*)$/) ?? line.match(/^([A-Z][\w'’ .-]{0,30}):\s+(.+)$/)
    if (said) current.lines.push({ who: clean(said[1]), says: clean(said[2]) })
    else current.lines.push({ note: clean(line).replace(/^\((.*)\)$/, '$1') })
  }
  sections.push(current)
  return sections.filter((s) => s.lines.length || sections.some((o) => o.key.startsWith(`${s.key} › `)))
}

// The support drafts file (ideas/ales-awakening-supports.md) as scripts to bring in: each "## Name & Name" is one
// support, its "### C" and so on the ranks. The table and notes above the first one are left out.
export function draftsToScripts(md = '') {
  const out = []
  let current = null
  for (const line of md.split('\n')) {
    const h2 = line.match(/^##\s+(.*)$/)
    if (h2 && !line.startsWith('###')) { current = { kind: 'support', title: h2[1].trim(), body: '', game_page: '' }; out.push(current); continue }
    if (/^#\s/.test(line)) { current = null; continue }
    if (current) current.body += `${line.replace(/^###/, '##')}\n`
  }
  return out.map((s) => ({ ...s, body: s.body.trim() })).filter((s) => s.body)
}
