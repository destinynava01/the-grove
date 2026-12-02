// Children's hair, the way Awakening does it: a child from the future takes the hair color of the parent you choose
// (Kjelle's comes from whoever Sully marries). The game has one portrait per child and tints the hair, so the Grove
// does the same while drawing: a hair silhouette per child (public/hair/<id>.png, black and white, made from the
// portrait) picks out the hair, and an SVG filter re-tints it. Nothing is read from the picture itself, so the wiki's
// portrait never has to leave the wiki.

// Each first-generation character's hair color, sampled from their portrait (a few hats and helmets set by hand)
export const HAIR = {
  "robin:ale": "#616a49", // Ale's own green
  "chrom": "#4a4a63", "lissa": "#a4907e", "frederick": "#573f33", "sully": "#7d3c34", "virion": "#6a747c",
  "stahl": "#57493b", "vaike": "#d5c6a0", "miriel": "#b0463a", "sumia": "#967b75", "kellam": "#50433a",
  "lonqu": "#4e4138", "ricken": "#a85c3e", "maribelle": "#e3d4b3", "panne": "#524030", "gaius": "#aa6244",
  "cordelia": "#a34a42", "gregor": "#7e4438", "nowi": "#cfc694", "libra": "#beb192", "tharja": "#64595f",
  "anna": "#81403d", "olivia": "#aa908b", "cherche": "#b17472", "henry": "#c8bfc0", "sayri": "#413931",
  "tiki": "#81775b", "basilio": "#7e6a5b", "flavia": "#bca889", "donnel": "#8a5a3a", "emmeryn": "#c6bca5",
  "priam": "#3d2f37", "aversa": "#d9d3dc", "gangrel": "#7c2a28", "walhart": "#bdb8b3", "yenfay": "#d6d2d6",
  "robin:m": "#c1b29e", "robin:f": "#c9baa6",
}

// Children who can take a parent's hair: their silhouette, and the middle brightness of their own hair (0..1)
export const CHILD_HAIR = {
  // colors: a father whose child's canon hair isn't simply his own color. Each is tuned so the tinted hair averages
  // out to the canon art for that pairing: Stahl's Kjelle is an olive gray-brown (#5f584b), Libra's Owain a sandy
  // blond (#877660), Frederick's Laurent a very dark brown (#2f211e),
  // Virion's Inigo a slate gray (#666f74), Vaike's Severa an ash blond (#918064, from a dimmed screenshot, brightened
  // by how much darker Vaike's own hair was in the same shot), Gaius's Cynthia a ginger (#9d5e43),
  // Kellam's Gerome a dark charcoal (#3a3831), Lon'qu's Yarne a near-black brown (#2c231e, measured against his own portrait),
  // Ricken's Brady a reddish brown (#774a42), Henry's Noire a light ash brown (#9b8f86), Gregor's Nah an auburn (#88584c)
  kjelle: { mask: '/hair/kjelle.png', mid: 0.2, colors: { stahl: '#625a4c' } },
  owain: { mask: '/hair/owain.png', mid: 0.571, colors: { libra: '#88755c' } }, // from whoever Lissa marries
  // Laurent's hat hides most of his hair: his silhouette is only the strands beside his face
  laurent: { mask: '/hair/laurent.png', mid: 0.214, colors: { frederick: '#251a18' } }, // from whoever Miriel marries
  inigo: { mask: '/hair/inigo.png', mid: 0.344, colors: { virion: '#656f75' } }, // from whoever Olivia marries
  severa: { mask: '/hair/severa.png', mid: 0.273, colors: { vaike: '#917c5a' } }, // from whoever Cordelia marries
  cynthia: { mask: '/hair/cynthia.png', mid: 0.35, colors: { gaius: '#a05637' } }, // from whoever Sumia marries
  gerome: { mask: '/hair/gerome.png', mid: 0.283, colors: { kellam: '#26241f' } }, // from whoever Cherche marries
  // Yarne's silhouette leaves his pink streak, his arm and the fur collar below his jaw (only his two long strands go
  // down past it)
  yarne: { mask: '/hair/yarne.png', mid: 0.18, colors: { lonqu: '#271f1a' } }, // from whoever Panne marries
  brady: { mask: '/hair/brady.png', mid: 0.347, colors: { ricken: '#633a32' } }, // from whoever Maribelle marries
  // Noire's silhouette leaves her feather, headband, bow and glove; Nah's leaves the gem brooch between her braids
  noire: { mask: '/hair/noire.png', mid: 0.204, colors: { henry: '#a5978e' } }, // from whoever Tharja marries
  nah: { mask: '/hair/nah.png', mid: 0.604, colors: { gregor: '#935d4e' } }, // from whoever Nowi marries
  // Morgan's hair comes from Robin's partner; each of Morgan's portraits has its own silhouette ('morgan:m', 'morgan:f')
  'morgan:m': { mask: '/hair/morgan_m.png', mid: 0.226 },
}

// The tint for one child and one parent's hair color: for each channel, a table from the hair's brightness to the
// new color. Darker strands stay darker and lighter ones lighter, around the parent's own color.
export function tintTables(hex, mid) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h = (h * 60 + 360) % 360
  const rgbAt = (light) => {
    const c = (1 - Math.abs(2 * light - 1)) * s
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
    const m = light - c / 2
    const [a, b2, c2] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
    return [a + m, b2 + m, c2 + m]
  }
  const steps = 33
  const rows = Array.from({ length: steps }, (_, i) => {
    const y = i / (steps - 1)
    const light = y < mid ? l * (y / mid) ** 0.75 : l + (y - mid) * 1.2
    return rgbAt(Math.min(1, Math.max(0, light)))
  })
  return [0, 1, 2].map((ch) => rows.map((row) => row[ch].toFixed(3)).join(' '))
}
