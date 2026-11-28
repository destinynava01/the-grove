// Companions that follow the traveler around, and the little trails they leave. Drawn in SVG (24 × 24, standing on
// the bottom edge, facing right), in the same inked style as the traveler.
const INK = '#241a17'
const line = { stroke: INK, strokeWidth: 0.6, strokeLinejoin: 'round' }

export function Companion({ kind, color: c, size = 28 }) {
  if (!kind || kind === 'none') return null
  const floaty = kind === 'ghost' || kind === 'fireflies'
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={`pet-svg block overflow-visible pet-${kind}`} aria-hidden="true">
      {!floaty && <ellipse cx="12" cy="23" rx="7" ry="1.2" fill="#000" opacity="0.3" />}
      {kind === 'cat' && (
        <>
          <path d="M5.4 18.6 Q1.4 15 3.4 10.4" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M5.4 18.6 Q1.4 15 3.4 10.4" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" />
          <rect x="6.6" y="19" width="2" height="3.6" rx="1" fill={c} {...line} /><rect x="12" y="19" width="2" height="3.6" rx="1" fill={c} {...line} />
          <ellipse cx="10" cy="17.4" rx="6" ry="4" fill={c} {...line} />
          <path d="M12.8 10.4 L13.2 5.8 L15.8 8.6 Z M17 8.4 L19.4 5.6 L19.8 10 Z" fill={c} {...line} />
          <circle cx="16.2" cy="12.4" r="4.4" fill={c} {...line} />
          <circle cx="14.8" cy="12.2" r="0.6" fill={INK} /><circle cx="17.9" cy="12.2" r="0.6" fill={INK} />
          <path d="M16.1 13.6 L16.7 13.6 L16.4 14.1 Z" fill="#f472b6" />
        </>
      )}
      {kind === 'fox' && (
        <>
          <ellipse cx="4.6" cy="15" rx="2.8" ry="5.2" transform="rotate(-35 4.6 15)" fill={c} {...line} />
          <ellipse cx="2.8" cy="11.8" rx="1.5" ry="2" transform="rotate(-35 2.8 11.8)" fill="#fdf8f0" />
          <rect x="7" y="19" width="2" height="3.6" rx="1" fill={INK} /><rect x="12" y="19" width="2" height="3.6" rx="1" fill={INK} />
          <ellipse cx="10" cy="17.2" rx="5.8" ry="3.9" fill={c} {...line} />
          <path d="M12.2 10.6 L12.4 4.6 L15.6 8.4 Z M16.6 8.2 L19.6 4.4 L19.8 10.4 Z" fill={c} {...line} />
          <circle cx="16" cy="12.6" r="4.2" fill={c} {...line} />
          <path d="M18.2 11.8 L22.6 13.6 L18.4 15.6 Q16 15 16.4 13.4 Z" fill="#fdf8f0" {...line} />
          <circle cx="22.4" cy="13.6" r="0.6" fill={INK} />
          <circle cx="16.4" cy="11.8" r="0.6" fill={INK} />
        </>
      )}
      {kind === 'slime' && (
        <>
          <path d="M3.4 22.6 Q2.6 11.6 12 11 Q21.4 11.6 20.6 22.6 Z" fill={c} fillOpacity="0.9" {...line} />
          <ellipse cx="8" cy="14.6" rx="1.8" ry="1.1" fill="#fff" opacity="0.55" />
          <circle cx="10.4" cy="17.4" r="0.8" fill={INK} /><circle cx="15.6" cy="17.4" r="0.8" fill={INK} />
          <path d="M12 19 Q13 20 14 19" fill="none" stroke={INK} strokeWidth="0.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'ghost' && (
        <>
          <path d="M5 21 Q4 7.6 12 7.2 Q20 7.6 19 21 L17 19.2 L15 21 L13 19.2 L11 21 L9 19.2 L7 21 Z" fill={c} fillOpacity="0.85" {...line} />
          <ellipse cx="10" cy="13" rx="0.9" ry="1.3" fill={INK} /><ellipse cx="14.6" cy="13" rx="0.9" ry="1.3" fill={INK} />
          <ellipse cx="8.6" cy="15.4" rx="1.1" ry="0.6" fill="#f472b6" opacity="0.5" /><ellipse cx="16" cy="15.4" rx="1.1" ry="0.6" fill="#f472b6" opacity="0.5" />
        </>
      )}
      {kind === 'frog' && (
        <>
          <ellipse cx="12" cy="18.6" rx="7.4" ry="4.4" fill={c} {...line} />
          {[8.2, 15.8].map((x) => (
            <g key={x}>
              <circle cx={x} cy="13.2" r="2.8" fill={c} {...line} />
              <circle cx={x} cy="13.2" r="1.7" fill="#fff" />
              <circle cx={x + 0.4} cy="13.4" r="0.85" fill={INK} />
            </g>
          ))}
          <path d="M9.6 19 Q12 20.6 14.4 19" fill="none" stroke={INK} strokeWidth="0.55" strokeLinecap="round" />
          <ellipse cx="7.4" cy="22.2" rx="2" ry="0.9" fill={c} {...line} /><ellipse cx="16.6" cy="22.2" rx="2" ry="0.9" fill={c} {...line} />
        </>
      )}
      {kind === 'dragon' && (
        <>
          <path d="M5 19 Q0.8 18 1.6 13.4 L0.4 12.4 L2.8 11.8 L2.6 13.6 Q2.6 16.6 5.6 17" fill={c} {...line} />
          <path d="M8.4 14 L4.6 7.4 L11.4 11.6 Z" fill={c} {...line} />
          <rect x="7.4" y="19.2" width="2.2" height="3.4" rx="1" fill={c} {...line} /><rect x="12.4" y="19.2" width="2.2" height="3.4" rx="1" fill={c} {...line} />
          <ellipse cx="10.6" cy="17.4" rx="5.6" ry="4" fill={c} {...line} />
          <ellipse cx="11.4" cy="18.4" rx="3.4" ry="2.2" fill="#fff" opacity="0.35" />
          <path d="M14.4 8.6 L13.8 5.4 L16.2 7.6 Z M17.8 7.8 L19.2 4.8 L19.8 8.4 Z" fill="#fde68a" {...line} />
          <circle cx="16.8" cy="11.6" r="4.1" fill={c} {...line} />
          <circle cx="18.2" cy="11" r="0.65" fill={INK} />
          <path d="M20.4 12.6 L20.9 12.6" stroke={INK} strokeWidth="0.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'fireflies' && [0, 1, 2].map((i) => (
        <g key={i} className="firefly-orbit" style={{ animationDelay: `${-i * 0.9}s` }}>
          <circle cx="12" cy="10" r="3" fill={c} opacity="0.25" />
          <circle cx="12" cy="10" r="1.2" fill={c} />
        </g>
      ))}
    </svg>
  )
}

// A small picture of each walking trail, for the Dress-up Room
export function TrailIcon({ kind, color }) {
  const star = (x, y, r) => `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`
  return (
    <svg viewBox="0 0 48 32" width="64" height="42" aria-hidden="true">
      <path d="M2 26 Q24 20 46 26" fill="none" stroke="#3d2f20" strokeWidth="6" strokeLinecap="round" />
      {kind === 'none' && <path d="M18 14 L30 14" stroke="#ffffff55" strokeWidth="1" strokeDasharray="2 3" />}
      {kind === 'sparkles' && [[12, 16, 2.4], [22, 10, 3.2], [33, 15, 2.2], [40, 8, 1.6]].map(([x, y, r]) => <path key={x} d={star(x, y, r)} fill={color} />)}
      {kind === 'stars' && [[12, 15], [24, 9], [36, 14]].map(([x, y]) => <path key={x} d="M0 -3 L0.9 -0.9 L3 -0.8 L1.4 0.6 L1.9 2.8 L0 1.6 L-1.9 2.8 L-1.4 0.6 L-3 -0.8 L-0.9 -0.9 Z" transform={`translate(${x} ${y})`} fill={color} />)}
      {kind === 'petals' && [[12, 13, 20], [22, 18, -30], [31, 10, 50], [39, 17, -10]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx="2.6" ry="1.5" transform={`rotate(${r} ${x} ${y})`} fill="#f9a8d4" />)}
      {kind === 'bubbles' && [[13, 15, 2.4], [22, 9, 3], [32, 14, 2], [39, 7, 1.6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#ffffff22" stroke="#ffffffaa" strokeWidth="0.7" />)}
      {kind === 'footprints' && [[10, 24.4], [17, 22.6], [24, 24], [31, 22.4], [38, 24]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2" ry="1.1" fill="#000" opacity="0.5" />)}
    </svg>
  )
}
