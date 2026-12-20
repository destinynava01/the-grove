// What the story is, and its two kinds of chapter: shared by the writing desk and a friend's shared link

export const STORY = {
  id: 'awakening',
  title: 'Ale\'s Awakening',
  kicker: 'A FIRE EMBLEM AWAKENING RETELLING',
  tagline: 'The story as Ale lived it: the same road, my own words, and the scenes the game never showed.',
  avatar: 'Ale', // stands in for Robin, in the script and the bonds
  bonds: [['robin', 'chrom']], // where the bonds start, before any are saved
}

// Oneshots: what-ifs outside the story, on their own tab, private (never on the shared link)
export const ONESHOTS = {
  oneshot: { label: 'Oneshot', mark: '\u2727', color: '#c4b5fd', hint: 'a what-if, outside the story' },
}

export const KINDS = {
  canon: { label: 'From the game', mark: '✦', color: '#fde68a', hint: 'follows the story, in my own words' },
  extra: { label: 'My own scene', mark: '❦', color: '#f9a8d4', hint: 'a moment the game never showed' },
}
