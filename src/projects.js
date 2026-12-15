// Everything that lives in the Grove. To add a project, add an entry to PROJECTS:
//   name    what it's called
//   area    'workshop' (feature tests), 'memories' (diary games) or 'wishes' (fan games, in the Starfall Well)
//   blurb   one line about it
//   status  'seed' (just an idea), 'sprout' (being built), 'trim' (written once, being reshaped) or 'bloom' (done)
//   url     where it lives (leave it out until it has a link)
//   rune    one symbol carved on its stone (any character)

export const AREAS = [
  {
    id: 'workshop',
    title: 'The Workshop',
    subtitle: 'Where new tricks are forged and tested',
    rune: 'ᛃ',
    glow: '#7dd3fc',
  },
  {
    id: 'memories',
    title: 'The Memory Glade',
    subtitle: 'Games grown from my own story',
    rune: 'ᛗ',
    glow: '#f0abfc',
  },
  {
    // A well: going in, you fall down it into its own world ('space': its projects orbit you as planets).
    // To add another well, give it its own id, kind: 'well' and a world (and allow its id in grove_notes.sql).
    id: 'wishes',
    kind: 'well',
    world: 'space',
    title: 'The Starfall Well',
    subtitle: 'Fan games, orbiting the worlds I love',
    rune: 'ᚹ',
    glow: '#fde68a',
  },
]

export const STATUS = {
  seed: { label: 'Seed', note: 'just an idea' },
  sprout: { label: 'Sprout', note: 'growing' },
  trim: { label: 'Trimming', note: 'being shaped' },
  bloom: { label: 'Bloom', note: 'ready to play' },
}

export const PROJECTS = [
  { name: 'The Four Monarchs', area: 'memories', blurb: 'Four rulers, four kingdoms, one cycle to break', status: 'seed', url: '#/monarchs', rune: 'ᛟ' },
  // the plan: ideas/back-to-myself.md
  { name: 'Back to Myself', area: 'memories', blurb: 'A ghost caring for its shell until they are whole again, through calm and storms', status: 'seed', rune: 'ᛒ' },
  { name: "Ale's Awakening", area: 'wishes', blurb: 'Fire Emblem Awakening as Ale lived it: the same road, my own words, and the scenes the game never showed', status: 'trim', url: '#/story', rune: 'ᚨ' },
  // the plan: ideas/danganronpa-college.md (working title)
  { name: "Hope's Peak University", area: 'wishes', blurb: 'Danganronpa as a college AU: Ale, a freshman, between her oldest friend and the Overlord of Ice', status: 'seed', url: '#/hopes-peak', rune: 'ᛞ' },
  // { name: 'Firefly Trails', area: 'workshop', blurb: 'Trying out particle effects', status: 'sprout', url: 'https://…', rune: 'ᛃ' },
]
