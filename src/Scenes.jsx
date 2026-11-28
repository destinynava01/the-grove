// The little scene for each place in the Grove, drawn in SVG (320 × 200). Used on the portals and as each page's banner.

function Sky({ id, top = '#0b1430', bottom = '#123b36' }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
      </defs>
      <rect width="320" height="200" fill={`url(#${id}-sky)`} />
      {[[30, 20], [80, 40], [140, 14], [210, 30], [262, 18], [300, 46], [180, 52]].map(([x, y], i) => <circle key={i} className="twinkle" style={{ animationDelay: `${-i}s` }} cx={x} cy={y} r="1" fill="#e2f7ff" />)}
    </>
  )
}
const Pines = ({ fill = '#0a201f', base = 200 }) => (
  <path d={`M0 ${base} L0 150 L14 112 L28 150 L40 120 L54 150 L64 126 L78 150 L250 150 L262 118 L276 150 L288 106 L302 150 L312 128 L320 150 L320 ${base} Z`} fill={fill} />
)

export function WorkshopScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      <Sky id="ws" top="#08122a" bottom="#0f2a3a" />
      <Pines fill="#0c2430" />
      <rect y="168" width="320" height="32" fill="#06141a" />
      {/* the cabin */}
      <path d="M100 168 L100 112 L160 74 L220 112 L220 168 Z" fill="#1e1a17" stroke="#3b2f25" strokeWidth="2" />
      <path d="M92 116 L160 70 L228 116" fill="none" stroke="#2c2218" strokeWidth="8" strokeLinecap="round" />
      <rect x="186" y="78" width="14" height="26" fill="#2c2218" />
      <rect x="120" y="120" width="34" height="28" rx="2" fill="#7dd3fc" className="flicker" />
      <path d="M137 120 L137 148 M120 134 L154 134" stroke="#1e1a17" strokeWidth="3" />
      <rect x="170" y="126" width="26" height="42" rx="2" fill="#2c2218" />
      <circle cx="191" cy="148" r="1.8" fill="#fde68a" />
      <ellipse cx="137" cy="170" rx="44" ry="6" fill="#7dd3fc" opacity="0.18" />
      {/* sparks from the chimney */}
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} className="spark" style={{ animationDelay: `${-i * 0.7}s` }} cx={193 + (i % 2 ? 4 : -3)} cy="74" r="1.6" fill="#7dd3fc" />)}
    </svg>
  )
}

export function GladeScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      <Sky id="gl" top="#120a2a" bottom="#2a1840" />
      <circle cx="250" cy="44" r="18" fill="#f5f3ff" opacity="0.9" />
      <circle cx="250" cy="44" r="44" fill="#f0abfc" opacity="0.08" />
      <Pines fill="#1a1030" />
      <ellipse cx="160" cy="178" rx="170" ry="30" fill="#120b22" />
      <ellipse cx="160" cy="170" rx="88" ry="14" fill="#f0abfc" opacity="0.12" />
      {/* the stone ring */}
      {[[86, 160, 14, 34], [116, 150, 12, 30], [148, 146, 12, 32], [180, 147, 12, 31], [212, 152, 12, 29], [236, 162, 14, 33]].map(([x, y, w, h], i) => (
        <path key={i} d={`M${x} ${y + 12} L${x + 2} ${y - h + 18} Q${x + w / 2} ${y - h + 10} ${x + w - 2} ${y - h + 18} L${x + w} ${y + 12} Z`} fill="#3b3350" stroke="#5b4f78" strokeWidth="1" />
      ))}
      {/* floating memories */}
      {[[120, 110], [160, 94], [200, 112], [140, 128], [182, 130]].map(([x, y], i) => (
        <circle key={i} className="float" style={{ animationDelay: `${-i * 1.1}s` }} cx={x} cy={y} r={i % 2 ? 3.5 : 4.5} fill="#f0abfc" opacity="0.9" />
      ))}
    </svg>
  )
}

export function WellScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      <Sky id="wl" top="#0c1226" bottom="#2a2410" />
      <Pines fill="#14160e" />
      <rect y="168" width="320" height="32" fill="#0d0e08" />
      {/* golden light rising from the well */}
      <path d="M124 128 L196 128 L230 10 L90 10 Z" fill="#fde68a" opacity="0.1" />
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} className="rise-star" style={{ animationDelay: `${-i * 0.9}s` }} cx={132 + i * 11} cy="124" r="1.8" fill="#fde68a" />)}
      {/* the well */}
      <ellipse cx="160" cy="128" rx="40" ry="10" fill="#fde68a" opacity="0.55" />
      <path d="M120 128 L120 166 Q160 178 200 166 L200 128" fill="#3f3a33" stroke="#5a5247" strokeWidth="2" />
      {[138, 150].map((y) => <path key={y} d={`M120 ${y} Q160 ${y + 10} 200 ${y}`} fill="none" stroke="#5a5247" strokeWidth="1.5" />)}
      <rect x="122" y="76" width="5" height="52" fill="#4a3826" /><rect x="193" y="76" width="5" height="52" fill="#4a3826" />
      <path d="M112 80 L160 58 L208 80 Z" fill="#3a2b1c" stroke="#5a4430" strokeWidth="1.5" />
      <line x1="160" y1="80" x2="160" y2="104" stroke="#a8a29e" strokeWidth="1" />
      <rect x="153" y="104" width="14" height="10" rx="2" fill="#78583a" />
    </svg>
  )
}

export function JournalScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      <Sky id="jr" top="#071420" bottom="#0f2b22" />
      <Pines fill="#0a1f19" />
      <rect y="170" width="320" height="30" fill="#06120e" />
      {/* the great tree */}
      <path d="M118 172 Q130 140 128 100 Q126 70 104 52 Q140 60 150 40 Q162 64 196 52 Q178 74 180 104 Q180 140 202 172 Z" fill="#2a2118" stroke="#3d3022" strokeWidth="2" />
      <ellipse cx="160" cy="44" rx="86" ry="40" fill="#123326" />
      <ellipse cx="118" cy="56" rx="40" ry="24" fill="#164030" /><ellipse cx="204" cy="58" rx="42" ry="24" fill="#164030" />
      {/* the hollow, with a lantern and an open book */}
      <path d="M140 160 Q140 116 160 108 Q180 116 180 160 Z" fill="#0b0805" />
      <ellipse cx="160" cy="150" rx="22" ry="18" fill="#fbbf24" opacity="0.16" className="flicker" />
      <rect x="155" y="124" width="10" height="13" rx="2" fill="#fde68a" className="flicker" />
      <path d="M154 124 L166 124 L160 118 Z" fill="#3d3022" />
      <path d="M146 156 Q153 151 160 154 Q167 151 174 156 L174 160 Q167 156 160 158 Q153 156 146 160 Z" fill="#f5f0e1" />
      {[[60, 120], [250, 110], [90, 90], [230, 140]].map(([x, y], i) => <circle key={i} className="float" style={{ animationDelay: `${-i * 1.3}s` }} cx={x} cy={y} r="1.8" fill="#f5ffb0" />)}
    </svg>
  )
}

