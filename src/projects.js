// Everything that lives in the Grove. To add a project, add an entry to PROJECTS:
//   name    what it's called
//   area    'workshop' (feature tests), 'memories' (diary games) or 'wishes' (games I've wanted to make)
//   blurb   one line about it
//   status  'seed' (just an idea), 'sprout' (being built) or 'bloom' (done)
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
    id: 'wishes',
    title: 'The Wishing Well',
    subtitle: 'Games I always wanted to make',
    rune: 'ᚹ',
    glow: '#fde68a',
  },
]

export const STATUS = {
  seed: { label: 'Seed', note: 'just an idea' },
  sprout: { label: 'Sprout', note: 'growing' },
  bloom: { label: 'Bloom', note: 'ready to play' },
}

export const PROJECTS = [
  // { name: 'Firefly Trails', area: 'workshop', blurb: 'Trying out particle effects', status: 'sprout', url: 'https://…', rune: 'ᛃ' },
]
