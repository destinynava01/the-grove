// Who can support whom in Fire Emblem Awakening, and the highest rank each pair reaches (C, B, A or S): only the
// names and ranks, gathered once from the Fire Emblem Wiki's support pages (no script text). Robin and Morgan count
// by version ('robin:f', 'morgan:m'), since who they can support changes with it.
// To rebuild: list each support page's level-2 headings (partners) and their C/B/A/S Support sub-headings.
export const SUPPORT_RANKS = [
  "anna+morgan:f:A", "anna+robin:f:A", "anna+robin:m:S", "anna+tiki:A", "aversa+morgan:f:A", "aversa+robin:f:A",
  "aversa+robin:m:S", "basilio+flavia:A", "basilio+morgan:m:A", "basilio+robin:f:S", "basilio+robin:m:A",
  "brady+chrom:A", "brady+cynthia:S", "brady+donnel:A", "brady+frederick:A", "brady+gaius:A", "brady+gregor:A",
  "brady+henry:A", "brady+inigo:A", "brady+kellam:A", "brady+kjelle:S", "brady+libra:A", "brady+lonqu:A",
  "brady+lucina:S", "brady+maribelle:A", "brady+morgan:f:S", "brady+morgan:m:A", "brady+nah:S", "brady+noire:S",
  "brady+owain:A", "brady+ricken:A", "brady+robin:f:S", "brady+robin:m:A", "brady+severa:S", "brady+stahl:A",
  "brady+vaike:A", "brady+virion:A", "brady+yarne:A", "cherche+donnel:S", "cherche+frederick:S", "cherche+gaius:S",
  "cherche+gerome:A", "cherche+gregor:S", "cherche+henry:S", "cherche+kellam:S", "cherche+libra:S", "cherche+lonqu:S",
  "cherche+miriel:A", "cherche+morgan:f:A", "cherche+nowi:A", "cherche+ricken:S", "cherche+robin:f:A",
  "cherche+robin:m:S", "cherche+stahl:S", "cherche+vaike:S", "cherche+virion:S", "chrom+cynthia:A",
  "chrom+frederick:A", "chrom+gaius:A", "chrom+inigo:A", "chrom+kjelle:A", "chrom+lissa:A", "chrom+lucina:A",
  "chrom+maribelle:S", "chrom+morgan:m:A", "chrom+olivia:S", "chrom+robin:f:S", "chrom+robin:m:A", "chrom+sully:S",
  "chrom+sumia:S", "chrom+vaike:A", "cordelia+donnel:S", "cordelia+frederick:S", "cordelia+gaius:S",
  "cordelia+gregor:S", "cordelia+henry:S", "cordelia+kellam:S", "cordelia+libra:S", "cordelia+lonqu:S",
  "cordelia+morgan:f:A", "cordelia+panne:A", "cordelia+ricken:S", "cordelia+robin:f:A", "cordelia+robin:m:S",
  "cordelia+severa:A", "cordelia+stahl:S", "cordelia+sumia:A", "cordelia+vaike:S", "cordelia+virion:S",
  "cynthia+frederick:A", "cynthia+gaius:A", "cynthia+gerome:S", "cynthia+henry:A", "cynthia+inigo:S",
  "cynthia+laurent:S", "cynthia+lucina:A", "cynthia+morgan:f:A", "cynthia+morgan:m:S", "cynthia+nah:A",
  "cynthia+owain:S", "cynthia+robin:f:A", "cynthia+robin:m:S", "cynthia+severa:A", "cynthia+sumia:A",
  "cynthia+yarne:S", "donnel+gerome:A", "donnel+inigo:A", "donnel+kellam:A", "donnel+kjelle:A", "donnel+laurent:A",
  "donnel+lissa:S", "donnel+maribelle:S", "donnel+miriel:S", "donnel+morgan:m:A", "donnel+nah:A", "donnel+noire:A",
  "donnel+nowi:S", "donnel+olivia:S", "donnel+owain:A", "donnel+panne:S", "donnel+robin:f:S", "donnel+robin:m:A",
  "donnel+severa:A", "donnel+stahl:A", "donnel+sully:S", "donnel+tharja:S", "donnel+yarne:A", "emmeryn+morgan:f:A",
  "emmeryn+robin:f:A", "emmeryn+robin:m:S", "flavia+morgan:f:A", "flavia+robin:f:A", "flavia+robin:m:S",
  "frederick+gerome:A", "frederick+henry:A", "frederick+inigo:A", "frederick+kjelle:A", "frederick+laurent:A",
  "frederick+lissa:S", "frederick+maribelle:S", "frederick+miriel:S", "frederick+morgan:m:A", "frederick+nah:A",
  "frederick+noire:A", "frederick+nowi:S", "frederick+olivia:S", "frederick+owain:A", "frederick+robin:f:S",
  "frederick+robin:m:A", "frederick+severa:A", "frederick+sully:S", "frederick+sumia:S", "frederick+tharja:S",
  "frederick+virion:A", "frederick+yarne:A", "gaius+gerome:A", "gaius+inigo:A", "gaius+kjelle:A", "gaius+laurent:A",
  "gaius+libra:A", "gaius+lissa:S", "gaius+maribelle:S", "gaius+miriel:S", "gaius+morgan:m:A", "gaius+nah:A",
  "gaius+noire:A", "gaius+nowi:S", "gaius+olivia:S", "gaius+owain:A", "gaius+panne:S", "gaius+robin:f:S",
  "gaius+robin:m:A", "gaius+severa:A", "gaius+sully:S", "gaius+sumia:S", "gaius+tharja:S", "gaius+yarne:A",
  "gangrel+morgan:m:A", "gangrel+robin:f:S", "gangrel+robin:m:A", "gerome+gregor:A", "gerome+henry:A",
  "gerome+inigo:A", "gerome+kellam:A", "gerome+kjelle:S", "gerome+laurent:A", "gerome+libra:A", "gerome+lonqu:A",
  "gerome+lucina:S", "gerome+morgan:f:S", "gerome+morgan:m:A", "gerome+nah:S", "gerome+noire:S", "gerome+ricken:A",
  "gerome+robin:f:S", "gerome+robin:m:A", "gerome+severa:S", "gerome+stahl:A", "gerome+vaike:A", "gerome+virion:A",
  "gregor+inigo:A", "gregor+kjelle:A", "gregor+laurent:A", "gregor+lissa:S", "gregor+lonqu:A", "gregor+maribelle:S",
  "gregor+miriel:S", "gregor+morgan:m:A", "gregor+nah:A", "gregor+noire:A", "gregor+nowi:S", "gregor+olivia:S",
  "gregor+owain:A", "gregor+panne:S", "gregor+ricken:A", "gregor+robin:f:S", "gregor+robin:m:A", "gregor+severa:A",
  "gregor+sully:S", "gregor+tharja:S", "gregor+yarne:A", "henry+inigo:A", "henry+kjelle:A", "henry+laurent:A",
  "henry+lissa:S", "henry+maribelle:S", "henry+miriel:S", "henry+morgan:m:A", "henry+nah:A", "henry+noire:A",
  "henry+nowi:S", "henry+olivia:S", "henry+owain:A", "henry+panne:S", "henry+ricken:A", "henry+robin:f:S",
  "henry+robin:m:A", "henry+severa:A", "henry+sully:S", "henry+sumia:S", "henry+tharja:S", "henry+yarne:A",
  "inigo+kellam:A", "inigo+kjelle:S", "inigo+libra:A", "inigo+lonqu:A", "inigo+lucina:S", "inigo+morgan:f:S",
  "inigo+morgan:m:A", "inigo+nah:S", "inigo+noire:S", "inigo+olivia:A", "inigo+owain:A", "inigo+ricken:A",
  "inigo+robin:f:S", "inigo+robin:m:A", "inigo+severa:S", "inigo+stahl:A", "inigo+vaike:A", "inigo+virion:A",
  "kellam+kjelle:A", "kellam+laurent:A", "kellam+lissa:S", "kellam+maribelle:S", "kellam+miriel:S",
  "kellam+morgan:m:A", "kellam+nah:A", "kellam+noire:A", "kellam+nowi:S", "kellam+olivia:S", "kellam+owain:A",
  "kellam+panne:S", "kellam+robin:f:S", "kellam+robin:m:A", "kellam+severa:A", "kellam+stahl:A", "kellam+sully:S",
  "kellam+tharja:S", "kellam+yarne:A", "kjelle+laurent:S", "kjelle+libra:A", "kjelle+lonqu:A", "kjelle+lucina:A",
  "kjelle+morgan:f:A", "kjelle+morgan:m:S", "kjelle+owain:S", "kjelle+ricken:A", "kjelle+robin:f:A",
  "kjelle+robin:m:S", "kjelle+severa:A", "kjelle+stahl:A", "kjelle+sully:A", "kjelle+vaike:A", "kjelle+virion:A",
  "kjelle+yarne:S", "laurent+libra:A", "laurent+lonqu:A", "laurent+lucina:S", "laurent+miriel:A", "laurent+morgan:f:S",
  "laurent+morgan:m:A", "laurent+nah:S", "laurent+noire:S", "laurent+ricken:A", "laurent+robin:f:S",
  "laurent+robin:m:A", "laurent+severa:S", "laurent+stahl:A", "laurent+vaike:A", "laurent+virion:A", "laurent+yarne:A",
  "libra+lissa:S", "libra+maribelle:S", "libra+miriel:S", "libra+morgan:m:A", "libra+nah:A", "libra+noire:A",
  "libra+nowi:S", "libra+olivia:S", "libra+owain:A", "libra+panne:S", "libra+robin:f:S", "libra+robin:m:A",
  "libra+severa:A", "libra+sully:S", "libra+tharja:S", "libra+virion:A", "libra+yarne:A", "lissa+lonqu:S",
  "lissa+maribelle:A", "lissa+morgan:f:A", "lissa+owain:A", "lissa+ricken:S", "lissa+robin:f:A", "lissa+robin:m:S",
  "lissa+stahl:S", "lissa+vaike:S", "lissa+virion:S", "lonqu+maribelle:S", "lonqu+miriel:S", "lonqu+morgan:m:A",
  "lonqu+nah:A", "lonqu+noire:A", "lonqu+nowi:S", "lonqu+olivia:S", "lonqu+owain:A", "lonqu+panne:S",
  "lonqu+robin:f:S", "lonqu+robin:m:A", "lonqu+severa:A", "lonqu+sully:S", "lonqu+tharja:S", "lonqu+vaike:A",
  "lonqu+yarne:A", "lucina+maribelle:A", "lucina+morgan:f:A", "lucina+morgan:m:S", "lucina+olivia:A", "lucina+owain:S",
  "lucina+robin:f:A", "lucina+robin:m:S", "lucina+sully:A", "lucina+sumia:A", "lucina+tiki:A", "lucina+yarne:S",
  "maribelle+morgan:f:A", "maribelle+olivia:A", "maribelle+ricken:S", "maribelle+robin:f:A", "maribelle+robin:m:S",
  "maribelle+stahl:S", "maribelle+vaike:S", "maribelle+virion:S", "miriel+morgan:f:A", "miriel+ricken:S",
  "miriel+robin:f:A", "miriel+robin:m:S", "miriel+stahl:S", "miriel+sully:A", "miriel+vaike:S", "miriel+virion:S",
  "morgan:f+nah:A", "morgan:f+noire:A", "morgan:f+nowi:A", "morgan:f+olivia:A", "morgan:f+owain:S", "morgan:f+panne:A",
  "morgan:f+robin:m:A", "morgan:f+sayri:A", "morgan:f+severa:A", "morgan:f+sully:A", "morgan:f+sumia:A",
  "morgan:f+tharja:A", "morgan:f+tiki:A", "morgan:f+yarne:S", "morgan:m+nah:S", "morgan:m+noire:S", "morgan:m+owain:A",
  "morgan:m+priam:A", "morgan:m+ricken:A", "morgan:m+robin:f:A", "morgan:m+severa:S", "morgan:m+stahl:A",
  "morgan:m+vaike:A", "morgan:m+virion:A", "morgan:m+walhart:A", "morgan:m+yarne:A", "morgan:m+yenfay:A", "nah+nowi:A",
  "nah+owain:S", "nah+ricken:A", "nah+robin:f:A", "nah+robin:m:S", "nah+stahl:A", "nah+tiki:A", "nah+vaike:A",
  "nah+virion:A", "nah+yarne:S", "noire+owain:S", "noire+ricken:A", "noire+robin:f:A", "noire+robin:m:S",
  "noire+severa:A", "noire+stahl:A", "noire+tharja:A", "noire+vaike:A", "noire+virion:A", "noire+yarne:S",
  "nowi+ricken:S", "nowi+robin:f:A", "nowi+robin:m:S", "nowi+stahl:S", "nowi+tharja:A", "nowi+vaike:S",
  "nowi+virion:S", "olivia+panne:A", "olivia+ricken:S", "olivia+robin:f:A", "olivia+robin:m:S", "olivia+stahl:S",
  "olivia+vaike:S", "olivia+virion:S", "owain+ricken:A", "owain+robin:f:S", "owain+robin:m:A", "owain+severa:S",
  "owain+stahl:A", "owain+vaike:A", "owain+virion:A", "panne+ricken:S", "panne+robin:f:A", "panne+robin:m:S",
  "panne+stahl:S", "panne+vaike:S", "panne+virion:S", "panne+yarne:A", "priam+robin:f:S", "priam+robin:m:A",
  "ricken+robin:f:S", "ricken+robin:m:A", "ricken+severa:A", "ricken+sully:S", "ricken+tharja:S", "ricken+yarne:A",
  "robin:f+sayri:A", "robin:f+severa:A", "robin:f+stahl:S", "robin:f+sully:A", "robin:f+sumia:A", "robin:f+tharja:A",
  "robin:f+tiki:A", "robin:f+vaike:S", "robin:f+virion:S", "robin:f+walhart:S", "robin:f+yarne:S", "robin:f+yenfay:S",
  "robin:m+sayri:S", "robin:m+severa:S", "robin:m+stahl:A", "robin:m+sully:S", "robin:m+sumia:S", "robin:m+tharja:S",
  "robin:m+tiki:S", "robin:m+vaike:A", "robin:m+virion:A", "robin:m+walhart:A", "robin:m+yarne:A", "robin:m+yenfay:A",
  "sayri+tiki:A", "severa+stahl:A", "severa+vaike:A", "severa+virion:A", "severa+yarne:S", "stahl+sully:S",
  "stahl+tharja:S", "stahl+yarne:A", "sully+sumia:A", "sully+vaike:S", "sully+virion:S", "tharja+vaike:S",
  "tharja+virion:S", "vaike+yarne:A", "virion+yarne:A"
]

// ---- The bond tracker ----
export const RANKS = ['C', 'B', 'A', 'S']
const byVersion = new Map() // 'robin:f' → [['chrom', 'S'], ...]
for (const entry of SUPPORT_RANKS) {
  const rank = entry.slice(-1)
  const [a, b] = entry.slice(0, -2).split('+')
  for (const [x, y] of [[a, b], [b, a]]) byVersion.set(x, [...(byVersion.get(x) ?? []), [y, rank]])
}
// Robin's version is mine (female, for Ale); Morgan is always the other one
const versionOf = (id, female) => (id === 'robin' ? `robin:${female ? 'f' : 'm'}` : id === 'morgan' ? `morgan:${female ? 'm' : 'f'}` : id)
const plainId = (v) => v.split(':')[0]
export const pairKey = (a, b) => [a, b].sort().join('+')

// Everyone a character can support in my story: the game's supports for their version, the supports I've made up
// (custom: [{ a, b, max }], max C, B or A), and anyone I've paired them with whom the game never let them support.
// The last two are own: true. top is the highest rank the pair can reach here: S only for a couple I've paired
// (marriage is my choice, whatever the game allows).
export function supportsOf(id, { female, partner, custom = [] }) {
  const mine = versionOf(id, female)
  const rows = (byVersion.get(mine) ?? [])
    .filter(([other]) => versionOf(plainId(other), female) === other)
    .map(([other, max]) => ({ other: plainId(other), max, own: false }))
  for (const c of custom) {
    const other = c.a === id ? c.b : c.b === id ? c.a : null
    if (other && !rows.some((r) => r.other === other)) rows.push({ other, max: c.max, own: true, made: true })
  }
  const p = partner(id)
  if (p && !rows.some((r) => r.other === p)) rows.push({ other: p, max: 'S', own: true })
  return rows.map((r) => ({ ...r, paired: r.other === p, top: r.other === p ? 'S' : r.max === 'S' ? 'A' : r.max }))
}

// Each rank of one support, in my story: where it's written (a chapter id) and whether it can be: 'done', 'open',
// 'unmet' (one of them isn't introduced yet), 'waiting' (the rank before isn't written), 'never' (an S for two people
// who aren't paired), or 'early' (written before one of them is introduced or before the rank under it).
// order: chapter id → its place in the story; met: id → the chapter they're introduced in (Ale is there from the start).
export function rankStates(a, b, { top, max, tracker, order }) {
  const at = (chapter) => (chapter && order.has(chapter) ? order.get(chapter) : null)
  const metAt = (x) => (x === 'robin' ? -1 : at(tracker.met[x]))
  const written = tracker.ranks[pairKey(a, b)] ?? {}
  const both = metAt(a) !== null && metAt(b) !== null ? Math.max(metAt(a), metAt(b)) : null
  const states = []
  let floor = both // the earliest chapter the next rank can be in
  for (const rank of RANKS) {
    if (rank === 'S' && max !== 'S' && top !== 'S') break
    const here = at(written[rank])
    const prev = states[states.length - 1]
    let state
    if (rank === 'S' && top !== 'S') state = 'never'
    else if (here !== null) state = floor === null || here < floor ? 'early' : 'done'
    else if (both === null) state = 'unmet'
    else if (prev && prev.chapter === null) state = 'waiting'
    else state = 'open'
    states.push({ rank, state, chapter: here === null ? null : written[rank], min: floor })
    if (here !== null && floor !== null) floor = Math.max(floor, here)
  }
  // A rank can't move past the one above it once that's written
  states.forEach((s, i) => { s.max = states.slice(i + 1).map((n) => at(n.chapter)).find((x) => x !== null) ?? Infinity })
  return states
}
