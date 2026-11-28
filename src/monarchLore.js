// The Four Monarchs: notes for a game I always wanted to make. Names are placeholders for now.
// Each monarch has a world (what their banner does to everything when you hover it), a few notes, and spoilers that
// stay folded until opened.

export const GAME = {
  title: 'The Four Monarchs',
  tagline: 'Four rulers, four kingdoms, and one cycle that might finally end',
  routes: ['A route for each of the four monarchs', 'The pacifist route, the best ending: the player unites all four kingdoms instead of choosing one', 'A genocide route'],
}

export const MONARCHS = [
  {
    id: 'iara',
    name: 'Iara',
    title: 'Monarch of Water',
    world: 'water',
    realm: 'A kingdom of segmented islands',
    crown: 'Chosen',
    colors: { cloth: '#2f6f78', deep: '#1d4a51', trim: '#d4af37' },
    notes: [
      ['How she came to the throne', 'When a monarch of the islands dies, they are believed to be reborn at once. The advisors choose the newborn who is “chosen”: monarchs are chosen at birth, though the people are unsure what marks them. Only this kingdom crowns its rulers this way.'],
      ['Her mysteries', 'Her eyes have been closed her entire life. Her neck and legs are never seen, hidden by a high collar and a floor-length gown, so the player is never quite sure she is entirely human.'],
      ['Her look', 'Long, wavy dark brown hair, a teal gown with a high gold-trimmed collar, a dusty rose sash, and a teal teardrop earring.'],
      ['Her weapon', 'A long lance whose head is shaped like a jellyfish. Twisting its midsection unwraps the tentacles, making it even more deadly, and a dagger can be drawn from the other end.'],
      ['The rule of her kingdom', 'Monarchs of the islands are not allowed to marry or have children.'],
      ['The weeping woman', 'A woman stands staring at the castle, weeping for her missing child and wishing her a better life, without ever saying who the child is.'],
      ['Her bonds', 'Close friends with Marisyl. Things are tense with Pyraxis since a moment in their teens, when the rumours about his family began.'],
    ],
    spoilers: [
      ['The genocide route', 'She is the strongest of the monarchs, and recommended as the last battle. In the throne room every door and window seals shut. When she confronts the player she opens her eyes for the first time, and water pours out, filling the room: the battle is timed.'],
      ['The pacifist route (best ending)', 'When the player unites all four kingdoms, Iara marries Virello. It ends the cycle of reborn monarchs: their child begins a brand new one.'],
    ],
  },
  {
    id: 'pyraxis',
    name: 'Pyraxis',
    title: 'Monarch of Fire',
    world: 'fire',
    realm: 'A volcanic, sun-scorched kingdom',
    crown: 'Bloodline',
    colors: { cloth: '#8b1e1e', deep: '#4a0d0d', trim: '#e0a43a' },
    notes: [
      ['How he came to the throne', 'He comes from a long bloodline of monarchs. He was the youngest of three brothers. One day their parents were dead, and the eldest, an excellent swordsman, took the throne. Then he too was dead, and the middle brother, an excellent fire mage, took it. Then he died as well, and now Pyraxis sits on the throne.'],
      ['His weapon', 'He combined the sword and the magic into one unique weapon of his own.'],
      ['The rumour', 'His people whisper that he killed his entire family so he could become king. He is seen as a terrifying king, and the rumour is what caused the rift between him and Iara.'],
      ['His look', 'Swept-back auburn hair, stubble, a hard stare, and a long crimson coat over black.'],
      ['His bonds', 'Friends with Virello. Things with Iara are tense, though there are hints he misses her; by the end it seems more that he misses his friend. Marisyl likes him.'],
    ],
    spoilers: [],
  },
  {
    id: 'virello',
    name: 'Virello',
    title: 'Monarch of Sand & Gold',
    world: 'gold',
    realm: 'A kingdom built on wealth and luxury',
    crown: 'Adopted into wealth',
    colors: { cloth: '#e8d8a8', deep: '#b8913a', trim: '#c9a227' },
    notes: [
      ['How he came to the throne', 'He was adopted by wealthy people who had begun a kingdom of their own, built up on their fortune, and he grew up to rule it. Untraditional, and a bit eccentric.'],
      ['His gift', 'The outfits the other monarchs wear are his gifts to them.'],
      ['Living in his kingdom', 'If the player chooses to live here, the price of goods is higher, but so are the wages.'],
      ['How he is seen', 'Dazzling, and in some ways the icon of the whole kingdom. To others he may seem all decoration and no substance.'],
      ['His look', 'Blond and lithe: tousled hair, a tilted gold crown, an open white shirt with gold embroidery, a gold pendant and sash.'],
      ['His bonds', 'Friends with Pyraxis, and acquainted with Marisyl. He never outright admits how he feels about Iara outside the pacifist route, though there are signs.'],
    ],
    spoilers: [['The pacifist route (best ending)', 'When the player unites all four kingdoms, he marries Iara, and their child begins a new cycle.']],
  },
  {
    id: 'marisyl',
    name: 'Marisyl',
    title: 'Monarch of the Land',
    world: 'land',
    realm: 'Plants and animals; a kingdom of farms and livestock',
    crown: 'Trusted by the people',
    colors: { cloth: '#4d6b3a', deep: '#2f4524', trim: '#d9b44a' },
    notes: [
      ['How she came to the throne', 'She started this kingdom herself. In a way she was chosen by the people: not by birth, and not by advisors, but because the people trusted her.'],
      ['Her dominion', 'Plants and animals. Her kingdom is focused on agriculture and livestock.'],
      ['Her place among the four', 'The youngest of the four monarchs, though not a child.'],
      ['Her look', 'Short black hair, and a dress made of petals.'],
      ['Her bonds', 'Close friends with Iara, acquainted with Virello, and she likes Pyraxis.'],
    ],
    spoilers: [],
  },
]
