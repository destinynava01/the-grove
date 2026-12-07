import { CAST, CHAPTERS } from './awakening'

// The game's timeline, as a guide for placing introductions and supports in my story: where each character is first
// seen and joins, when each child from the future can arrive, and Chrom's wedding deadline. Taken from the Fire
// Emblem Wiki (chapter infoboxes, paralogue unlock conditions, and the first script each character speaks in).

const MAIN = CHAPTERS.find(([g]) => g === 'Main story')[1].map(([, page]) => page)
const at = (n) => MAIN.indexOf(n) // a main chapter's place, 0 = the Premonition
const CH = (n) => n + 1 // Chapter n's place (the Premonition and Prologue come first)
export const short = (i) => (i <= 0 ? 'the Premonition' : i === 1 ? 'the Prologue' : i >= MAIN.length - 1 ? 'the Endgame' : `Ch ${i - 1}`)

const BY_ID = Object.fromEntries(CAST.map((c) => [c.id, c]))
const WEDDING = CH(11) // Chrom must be married by the end of Chapter 11, before the two-year time skip
const CHILDREN_RETURN = CH(13)

// Where each character joins: a main chapter, or a paralogue that opens after one
const JOINS = {
  chrom: [0], robin: [0], lissa: [1], frederick: [1], sully: [CH(1)], virion: [CH(1)], stahl: [CH(2)], vaike: [CH(2)],
  miriel: [CH(2)], sumia: [CH(3)], kellam: [CH(3)], lonqu: [CH(4)], ricken: [CH(5)], maribelle: [CH(5)], panne: [CH(6)],
  gaius: [CH(6)], cordelia: [CH(7)], gregor: [CH(8)], nowi: [CH(8)], libra: [CH(9)], tharja: [CH(9)], olivia: [CH(11)],
  cherche: [CH(12)], henry: [CH(13)], lucina: [CH(13)], sayri: [CH(15)], basilio: [CH(23)], flavia: [CH(23)],
  donnel: [CH(3), 'Paralogue 1'], anna: [CH(9), 'Paralogue 4'], tiki: [CH(18), 'Paralogue 17'],
  gangrel: [CH(25), 'Paralogue 18'], walhart: [CH(25), 'Paralogue 19'], emmeryn: [CH(25), 'Paralogue 20'],
  yenfay: [CH(25), 'Paralogue 21'], aversa: [CH(25), 'Paralogue 22'], priam: [CH(25), 'Paralogue 23'],
}
// First seen, when that's earlier than joining (the first main chapter they speak in)
const SEEN = {
  lucina: CH(1), emmeryn: CH(1), maribelle: CH(2), kellam: CH(2), flavia: CH(4), basilio: CH(4), ricken: CH(4),
  gangrel: CH(5), aversa: CH(5), olivia: CH(10), cherche: CH(11), tiki: CH(16), walhart: CH(17), yenfay: CH(18),
}
// The children: the chapter their paralogue can first be reached after (it also needs their mother married), and
// where it is: at home (Ylisse, Ferox, Plegia) or in Valm. Lucina is the exception: there from Chapter 1 as "Marth".
const CHILD = {
  kjelle: [CH(13), 'home', 8], severa: [CH(13), 'home', 10], morgan: [CH(13), 'home', 12], yarne: [CH(13), 'home', 13],
  laurent: [CH(13), 'home', 14], noire: [CH(13), 'home', 15], nah: [CH(13), 'home', 16],
  owain: [CH(14), 'valm', 5], inigo: [CH(14), 'valm', 6], brady: [CH(15), 'valm', 7], gerome: [CH(16), 'valm', 11], cynthia: [CH(18), 'valm', 9],
}
// My suggestion of when, among those that can (see the reply that set these): before sailing, in Valm, or once home
const CHILD_WHEN = {
  kjelle: 'before sailing for Valm (she\'s found at Ferox, where the fleet leaves)', severa: 'before sailing for Valm',
  morgan: 'before sailing for Valm: arriving with no memory, as Ale did', yarne: 'once home from Valm (Ch 21–22)',
  laurent: 'once home from Valm (Ch 21–22)', nah: 'once home from Valm (Ch 21–22)', noire: 'once home from Valm (Ch 21–22), giving her parents time',
  owain: 'in Valm', inigo: 'in Valm', brady: 'in Valm', gerome: 'in Valm', cynthia: 'in Valm',
}

const joinAt = (id) => JOINS[id]?.[0] ?? (CHILD[id] ? CHILD[id][0] : null)

// What the game says about someone, in a line
export function aboutCharacter(id, name = (x) => BY_ID[x]?.name ?? x) {
  const c = BY_ID[id]
  if (!c) return ''
  if (id === 'lucina') return 'In the game: first seen in Ch 1 as "Marth", revealed in Ch 13.'
  if (CHILD[id]) {
    const [after, , p] = CHILD[id]
    return `In the game: Paralogue ${p}, after ${short(after)} once ${name(c.parent)} is married. Suggested: ${CHILD_WHEN[id]}.`
  }
  const [j, para] = JOINS[id] ?? []
  if (j === undefined) return ''
  const seen = SEEN[id] !== undefined && SEEN[id] < j ? `first seen ${short(SEEN[id])}, ` : ''
  return `In the game: ${seen}joins ${para ? `in ${para} (after ${short(j)})` : `in ${short(j)}`}.`
}

// Where each of my chapters sits in the game: the main chapter it follows, or for anything else (a scene of my own, a
// paralogue, a support) the last main chapter before it. -1 before any.
export function gamePoints(chapters) {
  const points = new Map()
  let last = -1
  for (const c of chapters) {
    const i = at(c.script_page)
    if (i >= 0) last = i
    points.set(c.id, last)
  }
  return points
}

// A suggestion for a support between two people (paired or not), and anything about it that runs against the game
export function aboutSupport(a, b, { paired, written, points, name = (x) => BY_ID[x]?.name ?? x }) {
  const ja = joinAt(a)
  const jb = joinAt(b)
  const both = ja === null || jb === null ? null : Math.max(ja, jb)
  const notes = []
  const warnings = []
  if (both !== null) notes.push(both >= CH(25) ? 'Together only after Ch 25: the whole support fits before the Endgame' : `Both in the army from ${short(both)}`)
  if (paired && BY_ID[a]?.gen === 1 && BY_ID[b]?.gen === 1) {
    const kids = CAST.filter((c) => c.parent === a || c.parent === b).map((c) => c.id).filter((k) => CHILD[k])
    if (a === 'chrom' || b === 'chrom') notes.push('S by the end of Ch 11: Chrom marries before the two-year time skip')
    else if (both !== null && both <= CH(9)) notes.push('Suggested S: in the time skip, between Ch 11 and 12')
    else if (both !== null && both < CH(25)) notes.push(`Suggested S: after ${short(both)}, before their child arrives`)
    for (const k of kids) notes.push(`${name(k)} can arrive after ${short(CHILD[k][0])}`)
    // Chrom's wedding is the one deadline the game holds to
    const s = written.S && points.get(written.S)
    if ((a === 'chrom' || b === 'chrom') && s !== undefined && s !== null && s > WEDDING) warnings.push('The S is after Ch 11, but Chrom marries before the time skip')
  }
  return { notes, warnings }
}

// Anything about someone's introduction that runs against the game: a child before Ch 13, or before their parents' S.
// parentOf finds the fixed parent of a child of my own (the game's children have theirs in the cast).
export function introWarnings(id, { met, points, order, partner, ranks, pairKey, parentOf, name = (x) => BY_ID[x]?.name ?? x }) {
  const mother = CHILD[id] ? BY_ID[id].parent : parentOf?.(id)
  if (!mother || !met || !order.has(met)) return []
  const out = []
  const point = points.get(met)
  if (CHILD[id] && point !== undefined && point < CHILDREN_RETURN) out.push('Before Ch 13, when the children start coming back')
  const father = partner(mother)
  if (father) {
    const s = ranks[pairKey(mother, father)]?.S
    if (!s || !order.has(s)) out.push(`${name(mother)} and ${name(father)}'s S isn't written yet`)
    else if (order.get(s) > order.get(met)) out.push(`Comes before ${name(mother)} and ${name(father)}'s S`)
  }
  return out
}
