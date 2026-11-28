// Portrait busts of the four monarchs, after the rough drafts: drawn in SVG (200 × 240) with warm ink lines and soft
// shading, framed in an oval of each monarch's colours.
const LINE = '#3b2416'
const ink = { stroke: LINE, strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' }
const thin = { stroke: LINE, strokeWidth: 1.1, strokeLinecap: 'round', fill: 'none' }

export function Portrait({ id, size = 200 }) {
  const P = { iara: Iara, pyraxis: Pyraxis, virello: Virello, marisyl: Marisyl }[id]
  return P ? (
    <svg viewBox="0 0 200 240" width={size} height={(size * 240) / 200} className="portrait block" role="img" aria-label={`Portrait of ${id[0].toUpperCase()}${id.slice(1)}`}>
      <P />
    </svg>
  ) : null
}

function Frame({ id, light, dark, children }) {
  return (
    <>
      <defs>
        <radialGradient id={`bg-${id}`} cx="0.5" cy="0.42" r="0.65"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={dark} /></radialGradient>
        <clipPath id={`oval-${id}`}><ellipse cx="100" cy="120" rx="92" ry="112" /></clipPath>
      </defs>
      <ellipse cx="100" cy="120" rx="92" ry="112" fill={`url(#bg-${id})`} />
      <g clipPath={`url(#oval-${id})`}><g transform="translate(100 120) scale(1.24) translate(-100 -110)">{children}</g></g>
    </>
  )
}

// ---- Iara: deep brown skin, full curly dark hair, eyes closed, the teal gown's high collar hiding her neck ----
function Iara() {
  const skin = '#7a4b35'
  const hair = '#2e1a12'
  return (
    <Frame id="iara" light="#7fb8bd" dark="#1d4a51">
      {/* hair behind: a full cloud of curls falling past her shoulders */}
      <path d="M58 76 Q50 46 80 38 Q100 32 122 38 Q152 46 144 76 Q166 94 154 120 Q170 144 158 172 Q168 200 150 220 L50 220 Q32 200 42 172 Q30 144 46 120 Q34 94 56 72 Z" fill={hair} {...ink} />
      {[[50, 120], [154, 124], [44, 168], [158, 170], [56, 200], [146, 204], [62, 84], [140, 84]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} q${x < 100 ? -6 : 6} 6 0 12 q${x < 100 ? 6 : -6} 5 0 10`} {...thin} stroke="#5a3a28" />
      ))}
      {/* the gown */}
      <path d="M22 240 Q26 186 66 172 Q84 166 100 168 Q116 166 134 172 Q174 186 178 240 Z" fill="#3f6f72" {...ink} />
      <path d="M70 176 Q86 200 100 206 Q114 200 130 176" fill="none" stroke="#2c5254" strokeWidth="1.4" />
      {[60, 80, 120, 140].map((x) => <path key={x} d={`M${x} 184 Q${x + (x < 100 ? 4 : -4)} 212 ${x} 240`} stroke="#2c5254" strokeWidth="1" fill="none" />)}
      {/* the high collar, all the way up to her jaw */}
      <path d="M80 128 Q100 138 120 128 L124 166 Q100 174 76 166 Z" fill="#3f6f72" {...ink} />
      <path d="M77 150 Q100 158 123 150 L124 166 Q100 174 76 166 Z" fill="#d4af37" {...ink} />
      <path d="M80 158 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4" fill="none" stroke="#2c5254" strokeWidth="1.2" />
      {/* face */}
      <path d="M71 88 Q71 52 100 50 Q129 52 129 88 Q129 116 117 130 Q108 140 100 140 Q92 140 83 130 Q71 116 71 88 Z" fill={skin} {...ink} />
      <path d="M71 88 Q71 52 100 50 Q84 60 80 88 Q78 112 90 136 Q83 130 78 122 Q71 110 71 88 Z" fill="#000" opacity="0.12" />
      {/* hair in front: a centre part, falling in waves either side of her face */}
      <path d="M100 48 Q74 52 66 80 Q62 104 68 128 Q60 152 66 182 L54 186 Q46 150 52 118 Q48 64 100 48 Z" fill={hair} {...ink} />
      <path d="M100 48 Q126 52 134 80 Q138 104 132 128 Q140 152 134 182 L146 186 Q154 150 148 118 Q152 64 100 48 Z" fill={hair} {...ink} />
      <path d="M100 48 Q86 54 78 66 Q90 58 100 56 Q110 58 122 66 Q114 54 100 48 Z" fill={hair} {...ink} />
      <path d="M74 70 Q70 90 72 106 M126 70 Q130 90 128 106" {...thin} stroke="#5a3a28" />
      {/* the teal earring */}
      <path d="M69 104 L69 110 M69 110 Q65 116 69 122 Q73 116 69 110 Z" fill="#2f8f97" stroke={LINE} strokeWidth="1" />
      {/* closed eyes, soft brows, a quiet smile, a warm blush */}
      <path d="M79 94 Q87 100 95 94 M105 94 Q113 100 121 94" {...thin} strokeWidth="1.8" />
      <path d="M80 96 l-2 2 M84 98 l-1 2.4 M116 98 l1 2.4 M120 96 l2 2" {...thin} />
      <path d="M78 84 Q87 80 95 83 M105 83 Q113 80 122 84" {...thin} strokeWidth="1.6" />
      <ellipse cx="83" cy="108" rx="8" ry="4" fill="#b2493b" opacity="0.28" />
      <ellipse cx="117" cy="108" rx="8" ry="4" fill="#b2493b" opacity="0.28" />
      <path d="M100 96 Q98 106 101 111 Q99 113 96 112" {...thin} />
      <path d="M92 122 Q100 127 108 122" {...thin} strokeWidth="1.5" />
    </Frame>
  )
}

// ---- Pyraxis: swept auburn hair, stubble, a hard stare, the crimson coat's high collar ----
function Pyraxis() {
  const skin = '#c98a6a'
  return (
    <Frame id="pyraxis" light="#e07a3a" dark="#3a0d08">
      <g transform="translate(0 -12)">
      {/* the coat */}
      <path d="M16 240 Q20 184 64 170 Q84 164 100 166 Q116 164 136 170 Q180 184 184 240 Z" fill="#7a1d18" {...ink} />
      <path d="M78 168 L100 214 L122 168 Q112 164 100 164 Q88 164 78 168 Z" fill="#1f1716" {...ink} />
      <path d="M58 172 Q48 146 62 128 L80 166 Z M142 172 Q152 146 138 128 L120 166 Z" fill="#9a2a22" {...ink} />
      <path d="M60 140 L76 164 M140 140 L124 164" stroke="#5a1410" strokeWidth="1" />
      {/* neck */}
      <path d="M88 128 L88 166 Q100 172 112 166 L112 128 Z" fill={skin} {...ink} />
      <path d="M88 150 Q100 158 112 150 L112 166 Q100 172 88 166 Z" fill="#000" opacity="0.14" />
      </g>
      {/* face: a squarer jaw */}
      <path d="M70 86 Q70 52 100 50 Q130 52 130 86 Q131 116 121 130 Q110 142 100 142 Q90 142 79 130 Q69 116 70 86 Z" fill={skin} {...ink} />
      <path d="M70 86 Q70 52 100 50 Q84 60 80 86 Q78 112 92 138 Q84 134 79 130 Q69 116 70 86 Z" fill="#000" opacity="0.1" />
      {/* stubble along the jaw */}
      <path d="M76 112 Q80 132 100 142 Q120 132 124 112 Q122 124 112 128 Q100 134 88 128 Q78 124 76 112 Z" fill="#6b3a22" opacity="0.32" />
      {/* ears */}
      <path d="M70 92 Q62 90 63 100 Q64 110 72 108" fill={skin} {...ink} />
      <path d="M130 92 Q138 90 137 100 Q136 110 128 108" fill={skin} {...ink} />
      {/* hair: swept back, full on top */}
      <path d="M68 92 Q60 60 74 44 Q80 36 90 38 Q94 28 106 30 Q114 24 122 32 Q136 38 136 56 Q142 70 132 92 Q130 72 122 64 Q112 56 100 58 Q86 58 78 68 Q70 76 70 94 Z" fill="#8a3b22" {...ink} />
      <path d="M78 70 Q84 52 102 44 M88 62 Q98 46 116 42 M100 58 Q112 48 128 50 M122 64 Q130 56 134 62 M74 80 Q72 62 82 52" {...thin} stroke="#5a2414" />
      {/* a hard stare: heavy brows angled down, narrowed eyes */}
      <path d="M76 80 L95 85 M105 85 L124 80" stroke={LINE} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M79 93 Q87 89 95 93 Q87 96 79 93 Z M105 93 Q113 89 121 93 Q113 96 105 93 Z" fill="#fff" {...thin} />
      <circle cx="88" cy="93" r="2.6" fill="#3b2416" /><circle cx="112" cy="93" r="2.6" fill="#3b2416" />
      <path d="M79 92 Q87 88 95 92 M105 92 Q113 88 121 92" {...thin} strokeWidth="1.7" />
      <path d="M100 94 L98 110 Q100 112 104 110" {...thin} />
      <path d="M90 123 Q100 121 110 123" {...thin} strokeWidth="1.7" />
    </Frame>
  )
}

// ---- Virello: tousled blond hair, a tilted gold crown, a sly half-smile, an open white shirt and gold ----
function Virello() {
  const skin = '#d9a06f'
  return (
    <Frame id="virello" light="#f3d77a" dark="#7a5a1a">
      <g transform="translate(0 -12)">
      {/* the shirt, open in a deep V, trimmed with gold embroidery */}
      <path d="M18 240 Q22 186 64 172 Q84 166 100 168 Q116 166 136 172 Q178 186 182 240 Z" fill="#f4efe2" {...ink} />
      <path d="M78 168 L100 230 L122 168 Q110 164 100 164 Q90 164 78 168 Z" fill={skin} {...ink} />
      <path d="M80 170 L100 224 L120 170" fill="none" stroke="#c9a227" strokeWidth="3" />
      <path d="M82 176 l3 2 M86 186 l3 2 M90 196 l3 2 M94 206 l3 2 M118 176 l-3 2 M114 186 l-3 2 M110 196 l-3 2 M106 206 l-3 2" stroke="#9a7a1a" strokeWidth="1.2" />
      <path d="M100 210 Q98 204 100 198" stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
      {/* the gold chain and pendant */}
      <path d="M84 168 Q100 196 116 168" fill="none" stroke="#c9a227" strokeWidth="1.6" />
      <rect x="93" y="186" width="14" height="16" rx="2" fill="#e0b43a" {...ink} />
      <rect x="96.5" y="190" width="7" height="8" rx="1" fill="#c9a227" />
      {/* neck */}
      <path d="M88 128 L88 168 Q100 174 112 168 L112 128 Z" fill={skin} {...ink} />
      <path d="M88 150 Q100 158 112 150 L112 166 Q100 172 88 166 Z" fill="#000" opacity="0.12" />
      </g>
      {/* face */}
      <path d="M71 88 Q71 52 100 50 Q129 52 129 88 Q129 116 118 130 Q108 140 100 140 Q92 140 82 130 Q71 116 71 88 Z" fill={skin} {...ink} />
      <path d="M71 88 Q71 52 100 50 Q84 60 80 88 Q78 112 92 136 Q84 132 80 126 Q71 114 71 88 Z" fill="#000" opacity="0.1" />
      <path d="M71 94 Q63 92 64 102 Q65 111 73 109" fill={skin} {...ink} />
      <path d="M129 94 Q137 92 136 102 Q135 111 127 109" fill={skin} {...ink} />
      {/* tousled blond hair, falling around his face */}
      <path d="M68 94 Q60 60 78 44 Q96 32 118 38 Q140 46 136 76 Q138 90 132 104 Q130 86 124 76 L120 86 L114 70 L106 82 L100 66 L92 80 L86 68 L80 84 L76 74 Q72 84 72 100 Z" fill="#e8c35a" {...ink} />
      <path d="M72 100 Q66 112 70 124 L76 110 Z M132 104 Q138 116 132 126 L126 112 Z" fill="#e8c35a" {...ink} />
      <path d="M84 50 Q96 44 110 46 M80 60 Q94 52 106 54" {...thin} stroke="#b8913a" />
      {/* the crown, tilted at a jaunty angle */}
      <g transform="rotate(14 104 40)">
        <path d="M82 46 L84 28 L92 38 L100 22 L108 38 L116 28 L118 46 Z" fill="#e0b43a" {...ink} />
        <rect x="81" y="44" width="38" height="6" rx="2" fill="#c9a227" {...ink} />
        {[[84, 27], [100, 21], [116, 27]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" fill="#f3d77a" stroke={LINE} strokeWidth="1" />)}
      </g>
      {/* a sly half-smile under relaxed, half-lidded eyes; one brow raised */}
      <path d="M77 82 Q86 78 95 82 M105 80 Q114 75 123 79" {...thin} strokeWidth="2" />
      <path d="M79 94 Q87 91 95 94 Q87 97 79 94 Z M105 94 Q113 91 121 94 Q113 97 105 94 Z" fill="#fff" {...thin} />
      <circle cx="88" cy="94.5" r="2.4" fill="#4a3424" /><circle cx="114" cy="94.5" r="2.4" fill="#4a3424" />
      <path d="M78 93 Q87 89 96 93 M104 93 Q113 89 122 93" {...thin} strokeWidth="1.8" />
      <path d="M100 96 Q98 106 101 111 Q99 113 96 112" {...thin} />
      <path d="M90 121 Q101 127 112 119" {...thin} strokeWidth="1.6" />
      <path d="M112 119 l2 -1.6" {...thin} />
    </Frame>
  )
}

// ---- Marisyl: short choppy black hair with bangs, big friendly eyes, a green dress with a petal bodice ----
function Marisyl() {
  const skin = '#d9a67c'
  return (
    <Frame id="marisyl" light="#a7cf86" dark="#2f4524">
      <g transform="translate(0 -20)">
      {/* shoulders and the dress */}
      <path d="M24 240 Q28 188 66 176 Q84 170 100 172 Q116 170 134 176 Q172 188 176 240 Z" fill={skin} {...ink} />
      <path d="M48 240 Q50 214 62 204 Q72 216 86 210 Q94 222 100 216 Q106 222 114 210 Q128 216 138 204 Q150 214 152 240 Z" fill="#4d6b3a" {...ink} />
      <path d="M62 204 Q70 212 86 210 M114 210 Q130 212 138 204 M86 210 Q94 226 100 216 Q106 226 114 210" fill="none" stroke="#3a5229" strokeWidth="1.2" />
      <path d="M62 204 L58 176 L68 174 L72 210 M138 204 L142 176 L132 174 L128 210" fill="#4d6b3a" {...ink} />
      {/* neck */}
      <path d="M90 128 L90 172 Q100 178 110 172 L110 128 Z" fill={skin} {...ink} />
      <path d="M90 150 Q100 158 110 150 L110 170 Q100 176 90 170 Z" fill="#000" opacity="0.1" />
      {/* hair behind */}
      <path d="M64 96 Q56 50 96 40 Q140 36 138 92 L140 124 L130 116 L128 128 L118 118 L82 118 L72 128 L70 116 L60 124 Z" fill="#1f1a1a" {...ink} />
      </g>
      {/* face */}
      <path d="M72 88 Q72 54 100 52 Q128 54 128 88 Q128 114 117 128 Q108 138 100 138 Q92 138 83 128 Q72 114 72 88 Z" fill={skin} {...ink} />
      <path d="M72 88 Q72 54 100 52 Q86 62 82 88 Q80 110 92 134 Q84 130 80 124 Q72 112 72 88 Z" fill="#000" opacity="0.08" />
      {/* choppy bangs and side pieces */}
      <path d="M66 98 Q62 54 100 44 Q138 52 134 98 Q130 82 126 76 L122 88 L116 70 L110 84 L104 68 L98 84 L92 70 L86 86 L80 72 L76 88 Q72 80 70 92 Z" fill="#1f1a1a" {...ink} />
      <path d="M66 98 Q62 116 68 130 L74 116 Q70 108 72 96 Z M134 98 Q138 116 132 130 L126 116 Q130 108 128 96 Z" fill="#1f1a1a" {...ink} />
      <path d="M96 42 Q102 32 112 34 Q104 36 102 44" fill="#1f1a1a" {...ink} />
      <path d="M86 52 Q100 46 114 52" {...thin} stroke="#4a4040" />
      {/* big friendly eyes, a gentle smile */}
      <path d="M79 84 Q87 81 94 84 M106 84 Q113 81 121 84" {...thin} strokeWidth="1.6" />
      <ellipse cx="87" cy="96" rx="7.5" ry="7" fill="#fff" {...thin} />
      <ellipse cx="113" cy="96" rx="7.5" ry="7" fill="#fff" {...thin} />
      <circle cx="87" cy="97" r="4.8" fill="#3a2a20" /><circle cx="113" cy="97" r="4.8" fill="#3a2a20" />
      <circle cx="89" cy="94.5" r="1.6" fill="#fff" /><circle cx="115" cy="94.5" r="1.6" fill="#fff" />
      <path d="M79 92 Q87 87 95 92 M105 92 Q113 87 121 92" {...thin} strokeWidth="2" />
      <ellipse cx="80" cy="110" rx="6" ry="3" fill="#e0866a" opacity="0.3" />
      <ellipse cx="120" cy="110" rx="6" ry="3" fill="#e0866a" opacity="0.3" />
      <path d="M100 100 Q99 108 101 112 Q99 113 97 112" {...thin} />
      <path d="M92 120 Q100 126 108 120" {...thin} strokeWidth="1.6" />
    </Frame>
  )
}
