import { useEffect, useId, useState } from 'react'
import { useIdlePose } from './walker'
import { Companion } from './Companion'
import { DEFAULT_LOOK } from './travelerLook'

// The traveler, drawn in SVG (48 × 64, feet at the bottom) from swappable parts: body, hair, horns, ears, face,
// glasses, clothes (with prints), hat and something to carry. Inked outlines and soft shading, in a chibi style.
const INK = '#241a17'
const mirror = 'translate(48 0) scale(-1 1)'
const HEAD = 'M13.6 19.6 Q13.6 9.8 24 9.8 Q34.4 9.8 34.4 19.6 Q34.4 26.6 29.8 30.1 Q26.9 32.2 24 32.2 Q21.1 32.2 18.2 30.1 Q13.6 26.6 13.6 19.6 Z'
// Mix a #rrggbb colour toward black by t (0 to 1)
const darker = (hex, t) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v) => Math.round(v * (1 - t)).toString(16).padStart(2, '0')
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`
}
const BODY_SCALE = { small: 'translate(24 62) scale(0.86) translate(-24 -62)', tall: 'translate(24 62) scale(1.1) translate(-24 -62)' }

export function Sprite({ look: given, walking = false, size = 48, crop, pose }) {
  const look = { ...DEFAULT_LOOK, ...given }
  const face = pose === 'yawn' ? { ...look, eyes: 'closed', mouth: 'open' } : look
  const ghost = look.body === 'ghost'
  const w = look.body === 'round' ? 8.6 : 6.6 // half the width across the shoulders
  const pid = `pat${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const pat = look.pattern !== 'none' ? `url(#${pid})` : null
  const [vx, vy, vw, vh] = { head: [7, 1, 34, 34], body: [6, 27, 36, 37] }[crop] ?? [0, 0, 48, 64]
  return (
    <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} width={size} height={(size * vh) / vw} className={`sprite block ${crop ? 'overflow-hidden' : 'overflow-visible'} ${walking ? 'walking' : ''} ${ghost ? 'ghost' : ''} ${pose ? `pose-${pose}` : ''}`} aria-hidden="true">
      {pat && <defs><Pattern id={pid} kind={look.pattern} color={look.patternColor} /></defs>}
      <ellipse cx="24" cy="62" rx={ghost ? 8 : w + 5} ry="2.2" fill="#000" opacity={ghost ? 0.2 : 0.35} />
      <g transform={BODY_SCALE[look.body]}>
        {!ghost && <Legs look={look} w={w} />}
        <g className="sprite-body">
          <BackHair look={look} />
          {look.top === 'hoodie' && <path d="M17.6 34 Q16.4 29.6 20.4 29.8 L27.6 29.8 Q31.6 29.6 30.4 34 Z" fill={look.topColor} stroke={INK} strokeWidth="0.6" />}
          <rect x="21.7" y="29" width="4.6" height="4.4" fill={look.skin} stroke={INK} strokeWidth="0.5" />
          <path d="M21.7 30.4 Q24 33.6 26.3 30.4 L26.3 33.4 L21.7 33.4 Z" fill="#b8392c" opacity="0.55" />
          <Top look={look} w={w} ghost={ghost} pat={pat} />
          {!ghost && <Bottom look={look} w={w} />}
          <Arms look={look} w={w} pat={pat} />
          <path d={HEAD} fill={look.skin} stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
          <Horns look={look} />
          {look.ears !== 'cat' && <Ears look={look} />}
          <Face look={face} />
          <FrontHair look={look} />
          <Glasses kind={look.glasses} />
          {look.ears === 'cat' && <Ears look={look} />}
          <Hat look={look} />
          <Item look={look} x={24 + w + 2} />
        </g>
      </g>
    </svg>
  )
}

// Small repeating prints for clothes
function Pattern({ id, kind, color }) {
  const tile = { stripes: 3, dots: 3.2, stars: 5, hearts: 5, checks: 4 }[kind] ?? 4
  return (
    <pattern id={id} width={tile} height={tile} patternUnits="userSpaceOnUse">
      {kind === 'stripes' && <rect width="3" height="1.1" fill={color} />}
      {kind === 'dots' && <circle cx="1.6" cy="1.6" r="0.6" fill={color} />}
      {kind === 'stars' && <path d="M2.5 1.2 L2.85 2.15 L3.85 2.2 L3.05 2.8 L3.35 3.8 L2.5 3.2 L1.65 3.8 L1.95 2.8 L1.15 2.2 L2.15 2.15 Z" fill={color} />}
      {kind === 'hearts' && <path d="M2.5 3.6 Q1 2.6 1.4 1.8 Q1.9 1.1 2.5 1.8 Q3.1 1.1 3.6 1.8 Q4 2.6 2.5 3.6 Z" fill={color} />}
      {kind === 'checks' && <><rect width="2" height="2" fill={color} opacity="0.55" /><rect x="2" y="2" width="2" height="2" fill={color} opacity="0.55" /></>}
    </pattern>
  )
}

// ---- Clothes and body ----
const shade = (o = 0.12) => ({ fill: '#000', opacity: o })
const LONG_SLEEVES = ['longsleeve', 'hoodie', 'sweater', 'jacket', 'spacesuit']

function Legs({ look, w }) {
  const xs = w > 7 ? [18.2, 24.8] : [19.1, 24.3]
  const b = look.bottom
  const covered = b === 'pants' || b === 'overalls'
  return xs.map((x, i) => (
    <g key={x} className={`leg ${i ? 'leg-r' : 'leg-l'}`}>
      <rect x={x + 0.4} y="47" width="4.6" height="13" rx="2" fill={look.skin} stroke={INK} strokeWidth="0.55" />
      {covered && <rect x={x} y="46.5" width="5.4" height="13" rx="1.6" fill={look.bottomColor} stroke={INK} strokeWidth="0.6" />}
      {b === 'shorts' && <rect x={x} y="46.5" width="5.4" height="5.6" rx="1.4" fill={look.bottomColor} stroke={INK} strokeWidth="0.6" />}
      <path d={`M${x - 0.3} 61.2 Q${x - 0.2} 58.4 ${x + 2.7} 58.4 Q${x + 5.8} 58.4 ${x + 6} 61.2 Z`} fill={look.shoeColor} stroke={INK} strokeWidth="0.6" strokeLinejoin="round" />
    </g>
  ))
}

function Top({ look, w, ghost, pat }) {
  const c = look.topColor
  const L = 24 - w
  const R = 24 + w
  const end = ghost ? 52 : 46.6
  const torso = `M${L} 33.4 Q${L} 31.2 ${L + 3} 31 L${R - 3} 31 Q${R} 31.2 ${R} 33.4 L${R + 0.5} ${end} L${L - 0.5} ${end} Z`
  if (look.top === 'cloak') return (
    <>
      <path d={`M${L - 1.6} 55 Q${L - 2.4} 36 ${L + 1} 32.2 Q24 29.6 ${R - 1} 32.2 Q${R + 2.4} 36 ${R + 1.6} 55 Q24 56.8 ${L - 1.6} 55 Z`} fill={c} stroke={INK} strokeWidth="0.8" />
      {pat && <path d={`M${L - 1.6} 55 Q${L - 2.4} 36 ${L + 1} 32.2 Q24 29.6 ${R - 1} 32.2 Q${R + 2.4} 36 ${R + 1.6} 55 Q24 56.8 ${L - 1.6} 55 Z`} fill={pat} />}
      <path d={`M${L - 1.6} 55 Q${L - 2.4} 36 ${L + 1} 32.2 Q20 31 21.5 33 Q19 42 20 56 Q15 56 ${L - 1.6} 55 Z`} {...shade(0.12)} />
      <path d="M21.2 31.4 L24 34.4 L26.8 31.4" fill="none" stroke={INK} strokeWidth="0.6" />
      <circle cx="24" cy="34.4" r="1.3" fill={look.light} stroke={INK} strokeWidth="0.4" />
    </>
  )
  return (
    <>
      <path d={torso} fill={c} stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
      {pat && <path d={torso} fill={pat} />}
      {ghost && <path d={`M${L - 0.5} 52 L${L + 2} 56 L${L + 4.5} 52.6 L24 57 L${R - 4.5} 52.6 L${R - 2} 56 L${R + 0.5} 52 Z`} fill={c} stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />}
      <path d={`M${L} 33.4 Q${L} 31.2 ${L + 3} 31 L${L + 4.2} 31 Q${L + 2} 38 ${L + 2.4} ${end} L${L - 0.5} ${end} Z`} {...shade(0.08)} />
      {/* neckline */}
      {look.top === 'tee' || look.top === 'longsleeve' || look.top === 'dress'
        ? <path d="M21.3 31 Q24 34 26.7 31 Z" fill={look.skin} stroke={INK} strokeWidth="0.55" />
        : null}
      {look.top === 'hoodie' && (
        <>
          <path d="M21 31 L24 36.4 L27 31 Z" fill={look.skin} stroke={INK} strokeWidth="0.55" />
          <path d="M16.8 34.8 Q15.4 30.6 19.8 30.2 Q22 31.6 24 36.6 Q26 31.6 28.2 30.2 Q32.6 30.6 31.2 34.8 Q28.4 33 24 37.8 Q19.6 33 16.8 34.8 Z" fill={c} stroke={INK} strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M17.6 33.6 Q20 32.4 23.4 36.6 M30.4 33.6 Q28 32.4 24.6 36.6" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="0.5" />
          <path d="M22.4 35.8 L22 41.6 M25.6 35.8 L26 41.6" stroke="#000" strokeOpacity="0.4" strokeWidth="0.55" strokeLinecap="round" />
          <path d="M21.6 41.6 L22.4 41.6 M25.6 41.6 L26.4 41.6" stroke={INK} strokeWidth="0.8" strokeLinecap="round" />
          <path d={`M19.6 41.2 L28.4 41.2 L29.4 ${end - 1} L18.6 ${end - 1} Z`} fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="0.55" />
        </>
      )}
      {look.top === 'sweater' && (
        <>
          <path d="M20.6 31 Q24 34.4 27.4 31" fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="1.4" />
          <path d={`M${L - 0.4} ${end - 2} L${R + 0.4} ${end - 2}`} stroke="#000" strokeOpacity="0.2" strokeWidth="0.5" />
          <path d={`M20 ${end - 2} v2 M22 ${end - 2} v2 M24 ${end - 2} v2 M26 ${end - 2} v2 M28 ${end - 2} v2`} stroke="#000" strokeOpacity="0.18" strokeWidth="0.4" />
        </>
      )}
      {look.top === 'spacesuit' && (
        <>
          <rect x="20.6" y="35.4" width="6.8" height="5" rx="1" fill="#cbd5e1" stroke={INK} strokeWidth="0.5" />
          <circle cx="22.4" cy="37.4" r="0.7" fill="#ef4444" /><circle cx="24.4" cy="37.4" r="0.7" fill={look.light} /><circle cx="26.2" cy="37.4" r="0.7" fill="#60a5fa" />
          <rect x="21.6" y="39" width="4.8" height="0.7" rx="0.3" fill="#64748b" />
          <path d={`M${L - 0.4} ${end - 2.2} L${R + 0.4} ${end - 2.2}`} stroke="#94a3b8" strokeWidth="1.4" />
          <path d="M20.6 31 Q24 33 27.4 31" fill="none" stroke="#94a3b8" strokeWidth="1.6" />
        </>
      )}
      {look.top === 'jacket' && (
        <>
          <path d={`M22 31 L26 31 L25.6 ${end} L22.4 ${end} Z`} fill="#f4f1ea" stroke={INK} strokeWidth="0.5" />
          <path d={`M22 31 L20.4 36 L22.4 37.4 M26 31 L27.6 36 L25.6 37.4`} fill="none" stroke={INK} strokeWidth="0.55" strokeLinejoin="round" />
          <path d={`M20.2 42 L21.6 42 M26.4 42 L27.8 42`} stroke={INK} strokeOpacity="0.5" strokeWidth="0.5" />
        </>
      )}
      {look.top === 'dress' && (
        <>
          <path d={`M${L - 0.5} 44 L${R + 0.5} 44 L${R + 3.6} 54.5 Q24 56.4 ${L - 3.6} 54.5 Z`} fill={c} stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
          {pat && <path d={`M${L - 0.5} 44 L${R + 0.5} 44 L${R + 3.6} 54.5 Q24 56.4 ${L - 3.6} 54.5 Z`} fill={pat} />}
        </>
      )}
      {look.top === 'dress' && <path d={`M${L - 0.4} 44 L${R + 0.4} 44`} stroke="#000" strokeOpacity="0.25" strokeWidth="0.9" />}
    </>
  )
}

function Bottom({ look, w }) {
  if (look.top === 'dress' || look.top === 'cloak') return null
  const c = look.bottomColor
  const L = 24 - w
  const R = 24 + w
  const b = look.bottom
  if (b === 'skirt' || b === 'longskirt') {
    const y = b === 'skirt' ? 53.6 : 59.6
    return <path d={`M${L - 0.5} 45 L${R + 0.5} 45 L${R + 3} ${y} Q24 ${y + 1.8} ${L - 3} ${y} Z`} fill={c} stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
  }
  return (
    <>
      <path d={`M${L - 0.5} 45 L${R + 0.5} 45 L${R + 0.4} 49 L${L - 0.4} 49 Z`} fill={c} stroke={INK} strokeWidth="0.7" />
      {b === 'overalls' && (
        <>
          <path d={`M20 37.6 L28 37.6 L28.2 45.4 L19.8 45.4 Z`} fill={c} stroke={INK} strokeWidth="0.7" />
          <path d={`M20.2 37.8 L${L + 1.4} 31.4 M27.8 37.8 L${R - 1.4} 31.4`} stroke={c} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="21" cy="38.8" r="0.55" fill={look.light} /><circle cx="27" cy="38.8" r="0.55" fill={look.light} />
        </>
      )}
    </>
  )
}

function Arms({ look, w, pat }) {
  const top = look.top
  const sleeveTo = top === 'cloak' ? 0 : LONG_SLEEVES.includes(top) ? 1 : 0.42
  return [-1, 1].map((side) => {
    const sx = 24 + side * (w - 0.6)
    const hx = 24 + side * (w + 2)
    const arm = `M${sx} 33.2 L${hx} 43.6`
    const mid = `M${sx} 33.2 L${sx + (hx - sx) * sleeveTo} ${33.2 + 10.4 * sleeveTo}`
    return (
      <g key={side} className={`arm ${side < 0 ? 'arm-l' : 'arm-r'}`}>
        {top !== 'cloak' && (
          <>
            <path d={arm} stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
            <path d={arm} stroke={look.skin} strokeWidth="3.1" strokeLinecap="round" />
            <path d={mid} stroke={look.topColor} strokeWidth="3.3" strokeLinecap="round" />
            {pat && sleeveTo > 0 && <path d={mid} stroke={pat} strokeWidth="3.3" strokeLinecap="round" />}
          </>
        )}
        <circle cx={hx} cy="44.4" r="1.9" fill={look.skin} stroke={INK} strokeWidth="0.6" />
      </g>
    )
  })
}

// ---- Hair: every style is drawn to hug the head (centre 24, 21; radius 10.5) ----
const cap = (depth, hairline) => `M12.4 ${depth} L12.4 21 A11.6 11.6 0 0 1 35.6 21 L35.6 ${depth} ${hairline} Z`
const FRONTS = {
  shaggy: 'M10.4 30.6 Q11.6 29.4 12.4 29.6 Q11 26 11.8 23.4 Q10 22.4 9.8 20.6 Q11.4 21 12 20.4 Q11.4 15 14.4 11.8 Q18.4 7.6 24.4 7.8 Q30.6 7.8 34 11.6 Q35.6 13.4 36.4 12.6 Q36.2 14.6 35.4 15.6 Q37.2 18.6 36.4 22.2 Q38.2 22.8 38.6 24.6 Q37 24.4 36.2 24.8 Q36.8 27.6 37.6 30.6 Q36.2 30.2 35.2 29.2 Q34.4 27.4 33.4 26.6 Q33.6 23 32.6 20.4 Q31.6 19.2 30.8 20.8 Q30.4 17.4 28.6 16.2 Q28.2 18.8 27 20.2 Q26.8 16.8 25 15.6 Q24.8 18.6 23.6 21.2 Q22.8 17 21 16.2 Q20.6 18.6 19.2 19.8 Q18.8 17.6 17.2 17.6 Q16.4 19.6 15.4 20.6 Q15.4 23.6 14.8 26.6 Q12.8 28.8 10.4 30.6 Z',
  bob: cap(25.5, 'L33.8 25.5 L33.4 17.8 Q24 16.4 14.6 17.8 L14.2 25.5 L12.4 25.5'),
  side: cap(25, 'L33.9 25 L33.6 18 Q27.5 14.6 20.5 18.4 Q16.5 20.6 14.3 24.5 L12.4 25'),
  pixie: cap(22.5, 'L34.4 22.5 Q33.4 17 28.6 16.6 Q25.6 18.2 22.4 16.4 Q17.4 16.6 13.6 22.5 L12.4 22.5'),
  part: cap(28, 'L33.6 28 Q33.6 16.8 24 14.8 Q14.4 16.8 14.4 28 L12.4 28'),
  curly: cap(24, 'L34 24 Q33.6 19 31.5 18.2 Q30.6 16 28.4 16.8 Q27 14.8 24.6 15.8 Q22.4 14.6 20.8 16.6 Q18.4 16 17.4 18.2 Q14.8 18.8 14 24 L12.4 24'),
}
const STYLE_FRONT = { shaggy: 'shaggy', bob: 'bob', side: 'side', pixie: 'pixie', long: 'part', wavy: 'part', ponytail: 'side', buns: 'bob', twintails: 'part', curly: 'curly', spiky: 'pixie' }

function BackHair({ look }) {
  const c = look.hairColor
  const p = { fill: darker(c, 0.12), stroke: darker(c, 0.62), strokeWidth: 0.55, strokeLinejoin: 'round' }
  switch (look.hair) {
    case 'shaggy': return <path d="M10.8 20 Q10.2 9.4 24 8.2 Q37.8 9.4 37.2 20 Q38.6 24 37.6 28 Q39.4 30.6 40 33.2 Q37.6 32.2 36.4 31.4 Q35.6 33.2 33.6 34 Q34 32.6 33.4 31.8 L14.6 31.8 Q14 32.6 14.4 34 Q12.4 33.2 11.6 31.4 Q10.4 32.2 8 33.2 Q8.6 30.6 10.4 28 Q9.4 24 10.8 20 Z" {...p} />
    case 'bob': return <path d="M11.8 22 A12.2 12.2 0 0 1 36.2 22 L36.4 30.5 Q35 31.6 33.2 30.6 L14.8 30.6 Q13 31.6 11.6 30.5 Z" {...p} />
    case 'side': return <path d="M11.9 22 A12.1 12.1 0 0 1 36.1 22 L36 27.5 Q34 29 32.5 27.5 L15.5 27.5 Q14 29 12 27.5 Z" {...p} />
    case 'long': return <path d="M11.8 22 A12.2 12.2 0 0 1 36.2 22 L37.6 46 Q30.5 47.6 24 46.6 Q17.5 47.6 10.4 46 Z" {...p} />
    case 'wavy': return <path d="M11.8 22 A12.2 12.2 0 0 1 36.2 22 Q38.6 27 36.8 32 Q39 37 37.2 42 Q38.4 45 36 46.5 Q30 47.5 24 46.5 Q18 47.5 12 46.5 Q9.6 45 10.8 42 Q9 37 11.2 32 Q9.4 27 11.8 22 Z" {...p} />
    case 'ponytail': return (
      <>
        <path d="M33 12.5 Q42 13 41.2 25 Q40.8 33 36.6 38.6 Q37.4 30 34.4 24 Z" {...p} />
        <circle cx="34.4" cy="13.8" r="1.5" fill={look.light} stroke={INK} strokeWidth="0.5" />
      </>
    )
    case 'buns': return [14.2, 33.8].map((x) => <circle key={x} cx={x} cy="11.6" r="4.4" {...p} />)
    case 'twintails': return [1, -1].map((s) => (
      <g key={s} transform={s < 0 ? mirror : undefined}>
        <path d="M13.6 16.5 Q6 18.5 7 30 Q7.6 37.5 11.8 41.5 Q11 33 13.8 25.5 Z" {...p} />
        <circle cx="12.8" cy="17.6" r="1.4" fill={look.light} stroke={INK} strokeWidth="0.5" />
      </g>
    ))
    case 'curly': {
      const puffs = [[13, 15], [17.2, 9.6], [24, 7.6], [30.8, 9.6], [35, 15], [36.2, 21.5], [11.8, 21.5], [35.2, 27.6], [12.8, 27.6]]
      return (
        <>
          {puffs.map(([x, y]) => <circle key={`o${x}${y}`} cx={x} cy={y} r="5.4" fill={c} stroke={darker(c, 0.62)} strokeWidth="1.1" />)}
          {puffs.map(([x, y]) => <circle key={`i${x}${y}`} cx={x} cy={y} r="5.4" fill={c} />)}
        </>
      )
    }
    default: return null
  }
}

function FrontHair({ look }) {
  const front = FRONTS[STYLE_FRONT[look.hair]]
  if (!front) return null
  const c = look.hairColor
  const line = { stroke: darker(c, 0.62), strokeWidth: 0.55, strokeLinejoin: 'round' }
  const strand = { fill: 'none', stroke: darker(c, 0.4), strokeWidth: 0.4, strokeLinecap: 'round', strokeOpacity: 0.8 }
  return (
    <>
      {/* the soft shadow the bangs cast on the forehead */}
      {look.hair !== 'none' && <path d="M14.6 18.4 Q24 13.6 33.4 18.4 L33.4 21.6 Q24 18 14.6 21.6 Z" fill={darker(c, 0.5)} opacity="0.16" />}
      {look.hair === 'spiky' && <path d="M14.6 15 L13.6 8.4 L18.2 11.2 L19.4 5.4 L23 9.6 L25.6 4.6 L27.4 9.6 L31.6 6.4 L31.4 11.6 L35.2 10.2 L33.6 15.4 Z" fill={c} {...line} />}
      <path d={front} fill={c} {...line} />
      {look.hair === 'shaggy' && (
        <>
          <path d="M27.4 8.2 Q29.4 4.6 32.6 4.8 Q30 6 29.6 8.4" fill={c} {...line} />
          <path d="M16.6 13.4 Q15 16.4 15.4 19.6 M31.4 12.8 Q33.4 16 33 19.4 M22 10 Q20.6 12.6 21 15.4 M27.4 10.2 Q28.8 12.4 28.4 15 M13.2 22.4 Q12.6 25.4 13.4 28" {...strand} />
        </>
      )}
      {look.hair !== 'shaggy' && look.hair !== 'curly' && <path d="M18.4 12.6 Q16.6 15.4 16.8 18 M29.6 12.6 Q31.4 15.4 31.2 18" {...strand} />}
    </>
  )
}

function Horns({ look }) {
  const c = look.hornColor
  if (look.horns === 'ram') {
    const curl = 'M17 13.5 C11 10 5.5 14.5 6.5 21 C7.2 25.5 12.6 26.2 13 22 C13.3 19.6 10.8 19 10 20.8'
    const one = (
      <>
        <path d={curl} fill="none" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
        <path d={curl} fill="none" stroke={c} strokeWidth="3.9" strokeLinecap="round" />
        <path d={curl} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="3.9" strokeDasharray="0.5 2.6" />
      </>
    )
    return <>{one}<g transform={mirror}>{one}</g></>
  }
  if (look.horns === 'goat') {
    const one = <path d="M18.5 12.5 Q16.4 6 19 3.2 Q19.6 8 21.2 11.4 Z" fill={c} stroke={INK} strokeWidth="0.7" />
    return <>{one}<g transform={mirror}>{one}</g></>
  }
  if (look.horns === 'antlers') {
    const d = 'M18.5 12 L15.5 5 M16.6 7.6 L12.6 6.6 M15.5 5 L14 2.2 M15.5 5 L17.6 2.6'
    const one = (
      <>
        <path d={d} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <path d={d} fill="none" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    )
    return <>{one}<g transform={mirror}>{one}</g></>
  }
  return null
}

function Ears({ look }) {
  const s = look.skin
  let one = null
  if (look.ears === 'sheep') one = (
    <g transform="rotate(28 11.6 21.6)">
      <ellipse cx="11.6" cy="21.6" rx="4.3" ry="2.1" fill={s} stroke={INK} strokeWidth="0.7" />
      <ellipse cx="11.2" cy="21.7" rx="2.6" ry="0.9" fill="#e79a8f" />
    </g>
  )
  if (look.ears === 'elf') one = <path d="M14 19.2 L7.4 16.4 L13.8 24.2 Z" fill={s} stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
  if (look.ears === 'round') one = <circle cx="13.6" cy="22.4" r="2.5" fill={s} stroke={INK} strokeWidth="0.7" />
  if (look.ears === 'cat') one = (
    <>
      <path d="M15.4 13.6 L15.8 5.4 L21.6 10.6 Z" fill={look.hairColor} stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M16.6 11.8 L16.8 7.8 L19.6 10.4 Z" fill="#f4a3b4" />
    </>
  )
  return one && <>{one}<g transform={mirror}>{one}</g></>
}

function Face({ look }) {
  const ey = 23.2
  // side: -1 for the left eye, 1 for the right; o points toward the outer corner
  const eye = (x, side) => {
    const o = side
    const kind = look.eyes === 'wink' ? (side < 0 ? 'closed' : 'round') : look.eyes
    if (kind === 'cat') return (
      <g key={x}>
        <ellipse cx={x} cy={ey} rx="2.1" ry="1.9" fill={look.eyeColor} stroke={INK} strokeWidth="0.55" />
        <ellipse cx={x} cy={ey} rx="0.45" ry="1.55" fill="#1a1416" />
        <circle cx={x + 0.75} cy={ey - 0.7} r="0.45" fill="#fff" />
        <path d={`M${x + 1.9 * o} ${ey - 1.2} L${x + 2.9 * o} ${ey - 1.9}`} stroke={INK} strokeWidth="0.55" strokeLinecap="round" />
      </g>
    )
    if (kind === 'sharp') return (
      <g key={x}>
        <ellipse cx={x} cy={ey + 0.2} rx="1.8" ry="1.8" fill={look.eyeColor} stroke={INK} strokeWidth="0.5" />
        <circle cx={x + 0.55} cy={ey - 0.4} r="0.5" fill="#fff" />
        <path d={`M${x - 2.4 * o} ${ey - 0.6} L${x + 2.6 * o} ${ey - 1.9} L${x + 2.6 * o} ${ey - 3.4} L${x - 2.4 * o} ${ey - 3.4} Z`} fill={look.skin} />
        <path d={`M${x - 2.3 * o} ${ey - 0.6} L${x + 2.7 * o} ${ey - 1.9}`} stroke={INK} strokeWidth="1" strokeLinecap="round" />
      </g>
    )
    if (kind === 'closed') return <path key={x} d={`M${x - 2} ${ey + 0.4} Q${x} ${ey - 1.6} ${x + 2} ${ey + 0.4}`} fill="none" stroke={INK} strokeWidth="0.95" strokeLinecap="round" />
    if (kind === 'sleepy') {
      const ix = x - 0.25 * o // the iris sits a little toward the nose
      return (
        <g key={x}>
          <path d={`M${x - 2.7} ${ey} Q${x} ${ey - 1.9} ${x + 2.7} ${ey} Q${x} ${ey + 1.9} ${x - 2.7} ${ey} Z`} fill="#fff" />
          <circle cx={ix} cy={ey + 0.1} r="1.75" fill={look.eyeColor} />
          <circle cx={ix} cy={ey + 0.1} r="0.8" fill="#1a1416" />
          <circle cx={ix + 0.55} cy={ey - 0.45} r="0.5" fill="#fff" />
          {/* the heavy lid: thick and nearly flat, with the lashes sweeping straight out */}
          <path d={`M${x - 2.8 * o} ${ey - 1.05} Q${x} ${ey - 1.35} ${x + 2.8 * o} ${ey - 0.4} L${x + 2.8 * o} ${ey - 3.2} L${x - 2.8 * o} ${ey - 3.2} Z`} fill={look.skin} />
          <path d={`M${x - 2.7 * o} ${ey - 1.05} Q${x} ${ey - 1.35} ${x + 2.8 * o} ${ey - 0.4} L${x + 3.5 * o} ${ey - 0.5}`} fill="none" stroke={INK} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${x - 2} ${ey + 1.3} Q${x} ${ey + 1.85} ${x + 2} ${ey + 1.3}`} fill="none" stroke={INK} strokeOpacity="0.5" strokeWidth="0.42" />
          <path d={`M${x - 1.6} ${ey + 2.35} Q${x} ${ey + 2.75} ${x + 1.5} ${ey + 2.35}`} fill="none" stroke={INK} strokeOpacity="0.22" strokeWidth="0.35" />
        </g>
      )
    }
    const big = kind === 'sparkly'
    return (
      <g key={x}>
        <ellipse cx={x} cy={ey} rx={big ? 2 : 1.7} ry={big ? 2.4 : 2} fill={look.eyeColor} stroke={INK} strokeWidth="0.5" />
        <circle cx={x + 0.6} cy={ey - 0.8} r={big ? 0.75 : 0.55} fill="#fff" />
        {big && <circle cx={x - 0.6} cy={ey + 1} r="0.38" fill="#fff" />}
        <path d={`M${x + 1.6 * o} ${ey - 1.6} L${x + 2.5 * o} ${ey - 2.3}`} stroke={INK} strokeWidth="0.5" strokeLinecap="round" />
      </g>
    )
  }
  const mouth = {
    grin: (
      <>
        <path d="M21.9 27.3 Q24.7 27.7 27.6 26.6 Q27.4 29.1 25 29.35 Q22.5 29.3 21.9 27.3 Z" fill="#fff" stroke={INK} strokeWidth="0.6" strokeLinejoin="round" />
        <path d="M22.3 28.05 Q24.8 28.4 27.2 27.6" fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="0.3" />
      </>
    ),
    smile: <path d="M22 27.4 Q24 29.4 26.2 27.2" fill="none" stroke={INK} strokeWidth="0.75" strokeLinecap="round" />,
    open: (
      <>
        <ellipse cx="24" cy="28.2" rx="1.5" ry="1.2" fill="#5b1f1f" stroke={INK} strokeWidth="0.5" />
        <ellipse cx="24" cy="28.8" rx="0.85" ry="0.45" fill="#f47c7c" />
      </>
    ),
    flat: <path d="M22.4 28 L25.6 28" stroke={INK} strokeWidth="0.7" strokeLinecap="round" />,
    cat: <path d="M22 27.6 Q23 28.9 24 27.9 Q25 28.9 26 27.6" fill="none" stroke={INK} strokeWidth="0.7" strokeLinecap="round" strokeLinejoin="round" />,
    fang: (
      <>
        <path d="M22 27.4 Q24 29.2 26.2 27.2" fill="none" stroke={INK} strokeWidth="0.75" strokeLinecap="round" />
        <path d="M24.7 28.2 L25.2 29.3 L25.7 28.05" fill="#fff" stroke={INK} strokeWidth="0.4" strokeLinejoin="round" />
      </>
    ),
    tongue: (
      <>
        <path d="M23.3 28.2 Q24 30.2 24.9 28.2 Z" fill="#f47c7c" stroke={INK} strokeWidth="0.4" />
        <path d="M22 27.4 Q24 29 26.2 27.2" fill="none" stroke={INK} strokeWidth="0.75" strokeLinecap="round" />
      </>
    ),
  }[look.mouth]
  return (
    <>
      {look.blush && (
        // a flush across the nose and both cheeks, hatched like a sketch
        <g>
          <ellipse cx="24" cy="25.4" rx="6.8" ry="1.7" fill="#ef4444" opacity="0.2" />
          {[18.3, 29.7].map((x) => <ellipse key={x} cx={x} cy="25.6" rx="2.4" ry="1.3" fill="#ef4444" opacity="0.25" />)}
          <path d={Array.from({ length: 12 }, (_, i) => `M${17.3 + i * 1.22} 24.5 l0.55 1.6`).join(' ')} stroke="#dc2626" strokeOpacity="0.5" strokeWidth="0.32" />
        </g>
      )}
      {eye(20, -1)}
      {eye(28, 1)}
      {look.freckles && [[17.6, 26.4], [18.8, 27.1], [19.6, 26.1], [28.4, 26.1], [29.2, 27.1], [30.4, 26.4]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.28" fill={darker(look.skin, 0.4)} />)}
      {look.eyes === 'sharp' && <path d="M17.8 18.6 Q19.8 19.2 21.6 20 M30.2 18.6 Q28.2 19.2 26.4 20" fill="none" stroke={INK} strokeWidth="0.65" strokeLinecap="round" />}
      {look.eyes !== 'closed' && look.eyes !== 'sharp' && (
        // worried brows, raised toward the middle
        <path d="M17.8 19.7 Q19.8 19.1 21.4 18.2 M30.2 19.7 Q28.2 19.1 26.6 18.2" fill="none" stroke={INK} strokeWidth="0.6" strokeLinecap="round" />
      )}
      <path d="M24.3 24.4 Q24.6 25.4 24 25.7" fill="none" stroke={INK} strokeOpacity="0.55" strokeWidth="0.45" strokeLinecap="round" />
      {mouth}
      {look.mole && <circle cx="27.5" cy="30.2" r="0.42" fill={INK} />}
    </>
  )
}

function Hat({ look }) {
  const c = look.hatColor
  const line = { stroke: INK, strokeWidth: 0.6, strokeLinejoin: 'round' }
  switch (look.hat) {
    case 'hood': return (
      <g transform="translate(24 21) scale(1.22) translate(-24 -21)">
        <path d="M13.5 30 Q11 9 24 9 Q37 9 34.5 30 Q33 17 24 16 Q15 17 13.5 30 Z" fill={look.topColor} {...line} />
        <path d="M13.5 30 Q11 9 24 9 Q16 12 15.5 22 Z" fill="#000" opacity="0.12" />
      </g>
    )
    case 'wizard': return (
      <g transform="translate(0 -4)">
        <path d="M15 15 Q20 9 23 1 Q25 -2 26 2 Q28 10 34 15 Z" fill={c} {...line} />
        <ellipse cx="24" cy="15" rx="14" ry="3" fill={c} {...line} />
        <circle cx="25" cy="7" r="1.4" fill={look.light} />
      </g>
    )
    case 'witch': return (
      <g transform="translate(0 -2)">
        <ellipse cx="24" cy="13" rx="16" ry="3.2" fill={c} {...line} />
        <path d="M16.4 12.6 Q19 6 22.6 0.4 Q24.2 -2.8 28.4 -1.6 Q25.6 -0.6 26.2 2.4 Q28.6 7.6 31.6 12.6 Z" fill={c} {...line} />
        <path d="M17 11 Q24 12.6 31 11 L31.4 12.6 Q24 14.2 16.6 12.6 Z" fill={look.light} />
      </g>
    )
    case 'beanie': return (
      <>
        <path d="M12.6 15 Q12.6 5 24 5 Q35.4 5 35.4 15 Z" fill={c} {...line} />
        <rect x="12" y="13" width="24" height="3.6" rx="1.6" fill={darker(c, 0.15)} {...line} />
        <path d="M15 13.4 v2.8 M18 13.4 v2.8 M21 13.4 v2.8 M24 13.4 v2.8 M27 13.4 v2.8 M30 13.4 v2.8 M33 13.4 v2.8" stroke="#000" strokeOpacity="0.2" strokeWidth="0.5" />
        <circle cx="24" cy="4.4" r="2.4" fill={look.light} {...line} />
      </>
    )
    case 'flowers': return (
      <>
        <path d="M12.4 15.6 Q24 7.6 35.6 15.6" fill="none" stroke="#4d7c0f" strokeWidth="1.2" />
        {[[13.6, 14.2], [18.4, 10.8], [24, 9.6], [29.6, 10.8], [34.4, 14.2]].map(([x, y], i) => (
          <g key={x}>
            {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x + 1.3 * Math.cos((a * Math.PI) / 180)} cy={y + 1.3 * Math.sin((a * Math.PI) / 180)} r="1.05" fill={i % 2 ? c : '#fdf2f8'} stroke={INK} strokeWidth="0.3" />)}
            <circle cx={x} cy={y} r="0.7" fill="#fbbf24" />
          </g>
        ))}
      </>
    )
    case 'frog': return (
      <>
        <path d="M11.8 16 Q11 6.4 24 6.2 Q37 6.4 36.2 16 Q24 13.6 11.8 16 Z" fill={c} {...line} />
        {[18, 30].map((x) => (
          <g key={x}>
            <circle cx={x} cy="6.4" r="3.4" fill={c} {...line} />
            <circle cx={x} cy="6.4" r="2.1" fill="#fff" />
            <circle cx={x + 0.3} cy="6.6" r="1.1" fill="#1a1416" />
          </g>
        ))}
        <path d="M20.6 12.4 Q24 14.2 27.4 12.4" fill="none" stroke={INK} strokeWidth="0.6" strokeLinecap="round" />
        <ellipse cx="16.4" cy="12.8" rx="1.3" ry="0.7" fill="#f472b6" opacity="0.5" /><ellipse cx="31.6" cy="12.8" rx="1.3" ry="0.7" fill="#f472b6" opacity="0.5" />
      </>
    )
    case 'catears': return (
      <>
        <path d="M13 15.4 Q24 6.6 35 15.4" fill="none" stroke={c} strokeWidth="1.3" />
        {[1, -1].map((s) => (
          <g key={s} transform={s < 0 ? mirror : undefined}>
            <path d="M14.6 13.4 L15.4 4.8 L21.4 9.6 Z" fill={c} {...line} />
            <path d="M15.9 11.4 L16.3 7.2 L19.4 9.6 Z" fill="#f4a3b4" />
          </g>
        ))}
      </>
    )
    case 'halo': return (
      <>
        <ellipse cx="24" cy="4" rx="7.4" ry="1.9" fill="none" stroke={look.light} strokeWidth="3.6" opacity="0.3" />
        <ellipse cx="24" cy="4" rx="7.4" ry="1.9" fill="none" stroke={look.light} strokeWidth="1.3" />
      </>
    )
    case 'tiara': return (
      <>
        <path d="M17.6 11.4 L18.2 5.6 L21.2 8.8 L24 4 L26.8 8.8 L29.8 5.6 L30.4 11.4 Z" fill="#fbbf24" {...line} />
        <circle cx="24" cy="8.2" r="0.9" fill={c} /><circle cx="20.4" cy="9.6" r="0.6" fill={look.light} /><circle cx="27.6" cy="9.6" r="0.6" fill={look.light} />
      </>
    )
    case 'bow': return (
      <g transform="rotate(14 31 10)">
        <path d="M31 10 Q26 5.2 25.4 8.6 Q24.8 12.6 31 10 Z" fill={c} {...line} />
        <path d="M31 10 Q36 5.2 36.6 8.6 Q37.2 12.6 31 10 Z" fill={c} {...line} />
        <circle cx="31" cy="10" r="1.3" fill={darker(c, 0.15)} {...line} />
      </g>
    )
    case 'beret': return (
      <>
        <path d="M11.2 13 Q11.4 6 24.4 5.8 Q37 6.2 36.8 11.4 Q30.4 14 11.2 13 Z" fill={c} {...line} />
        <path d="M24.6 5.8 L25.6 3.6" stroke={INK} strokeWidth="1" strokeLinecap="round" />
      </>
    )
    case 'headphones': return (
      <>
        <path d="M12.6 21 Q11.6 6.4 24 6.2 Q36.4 6.4 35.4 21" fill="none" stroke={INK} strokeWidth="2.4" />
        <path d="M12.6 21 Q11.6 6.4 24 6.2 Q36.4 6.4 35.4 21" fill="none" stroke={c} strokeWidth="1.4" />
        <rect x="10.4" y="18" width="4" height="7" rx="1.8" fill={c} {...line} />
        <rect x="33.6" y="18" width="4" height="7" rx="1.8" fill={c} {...line} />
      </>
    )
    case 'bubble': return (
      <>
        <circle cx="24" cy="20" r="13.4" fill="#bae6fd" fillOpacity="0.14" stroke="#e0f2fe" strokeOpacity="0.85" strokeWidth="0.8" />
        <path d="M15 13 Q18 8.6 23 7.8" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M14.4 15.8 L14.8 15" stroke="#fff" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />
        <path d="M14.6 31.4 Q24 35.4 33.4 31.4" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
      </>
    )
    case 'crown': return (
      <g transform="translate(0 -3)">
        {[[14.5, 15, -40], [19, 12.3, -20], [24, 11.4, 0], [29, 12.3, 20], [33.5, 15, 40]].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx="2.5" ry="4.2" transform={`rotate(${r} ${x} ${y})`} fill={i % 2 ? '#4ade80' : '#22c55e'} stroke={INK} strokeWidth="0.5" />
        ))}
        <circle cx="24" cy="10.4" r="1.9" fill={look.light} stroke={INK} strokeWidth="0.4" />
      </g>
    )
    case 'mushroom': return (
      <g transform="translate(0 -3.5)">
        <path d="M9 18 Q10 3.5 24 3.5 Q38 3.5 39 18 Q24 15 9 18 Z" fill="#dc2626" {...line} />
        <circle cx="17.5" cy="10" r="1.9" fill="#fef2f2" /><circle cx="26" cy="7.2" r="1.6" fill="#fef2f2" /><circle cx="31.5" cy="12" r="1.8" fill="#fef2f2" />
      </g>
    )
    default: return null
  }
}

function Glasses({ kind }) {
  if (kind === 'none' || !kind) return null
  const frame = { fill: kind === 'sun' ? '#1f2937' : '#fff', fillOpacity: kind === 'sun' ? 0.88 : 0.16, stroke: INK, strokeWidth: 0.6 }
  return (
    <>
      {kind === 'square'
        ? <><rect x="16.8" y="20.9" width="6.4" height="4.6" rx="0.9" {...frame} /><rect x="24.8" y="20.9" width="6.4" height="4.6" rx="0.9" {...frame} /></>
        : <><circle cx="20" cy="23.2" r="2.9" {...frame} /><circle cx="28" cy="23.2" r="2.9" {...frame} /></>}
      <path d="M22.9 22.9 Q24 22.2 25.1 22.9 M17.1 22.6 L13.9 21.8 M30.9 22.6 L34.1 21.8" fill="none" stroke={INK} strokeWidth="0.55" strokeLinecap="round" />
      {kind === 'sun' && <path d="M18.4 22 L19.4 21.2 M26.4 22 L27.4 21.2" stroke="#fff" strokeOpacity="0.6" strokeWidth="0.5" strokeLinecap="round" />}
    </>
  )
}

function Item({ look, x }) {
  const y = 44.4
  const light = look.light
  switch (look.item) {
    case 'lantern': return (
      <g className="lantern">
        <path d={`M${x} 43.6 Q${x + 2.4} 43.4 ${x + 2.8} 45.6`} stroke="#3d3022" strokeWidth="1.2" fill="none" />
        <circle cx={x + 3} cy="49.4" r="7.5" fill={light} opacity="0.22" />
        <rect x={x + 0.6} y="46" width="5" height="6.6" rx="1.2" fill={light} stroke={INK} strokeWidth="0.5" />
        <rect x={x + 0.1} y="45.2" width="6" height="1.5" rx="0.7" fill="#3d3022" />
      </g>
    )
    case 'staff': return (
      <>
        <path d={`M${x + 0.4} 28 L${x} 60`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d={`M${x + 0.4} 28 L${x} 60`} stroke="#8b5a2b" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx={x + 0.4} cy="26.6" r="5" fill={light} opacity="0.25" />
        <circle cx={x + 0.4} cy="26.6" r="2.1" fill={light} stroke={INK} strokeWidth="0.5" />
      </>
    )
    case 'wand': return (
      <>
        <path d={`M${x} ${y} L${x + 3.4} ${y - 7}`} stroke="#3d3022" strokeWidth="1" strokeLinecap="round" />
        <path d={`M${x + 3.8} ${y - 10.4} L${x + 4.4} ${y - 8.6} L${x + 6.2} ${y - 8.4} L${x + 4.8} ${y - 7.2} L${x + 5.3} ${y - 5.4} L${x + 3.8} ${y - 6.4} L${x + 2.3} ${y - 5.4} L${x + 2.8} ${y - 7.2} L${x + 1.4} ${y - 8.4} L${x + 3.2} ${y - 8.6} Z`} fill={light} stroke={INK} strokeWidth="0.4" />
      </>
    )
    case 'sword': return (
      <>
        <path d={`M${x + 0.2} ${y - 1} L${x + 1.6} ${y - 14}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d={`M${x + 0.2} ${y - 1} L${x + 1.6} ${y - 14}`} stroke="#e5e7eb" strokeWidth="1.4" strokeLinecap="round" />
        <path d={`M${x - 2} ${y - 1.6} L${x + 2.6} ${y - 1}`} stroke="#a16207" strokeWidth="1.3" strokeLinecap="round" />
      </>
    )
    case 'book': return (
      <>
        <rect x={x - 1} y={y - 0.6} width="5.4" height="6.6" rx="0.6" fill="#7c3aed" stroke={INK} strokeWidth="0.5" />
        <path d={`M${x + 3.8} ${y} L${x + 3.8} ${y + 5.4}`} stroke="#f5f0e1" strokeWidth="0.8" />
        <circle cx={x + 1.6} cy={y + 2.6} r="0.8" fill={light} />
      </>
    )
    case 'rod': return (
      <>
        <path d={`M${x} ${y + 1} L${x + 7} ${y - 16}`} stroke="#8b5a2b" strokeWidth="1" strokeLinecap="round" />
        <path d={`M${x + 7} ${y - 16} L${x + 7.4} ${y - 4}`} stroke="#e5e7eb" strokeWidth="0.3" />
        <circle cx={x + 7.4} cy={y - 3.6} r="0.9" fill="#ef4444" stroke={INK} strokeWidth="0.3" />
      </>
    )
    case 'balloon': return (
      <>
        <path d={`M${x} ${y} Q${x + 2} ${y - 8} ${x + 3} ${y - 16}`} fill="none" stroke="#e5e7eb" strokeWidth="0.35" />
        <ellipse cx={x + 3} cy={y - 20} rx="3.6" ry="4.3" fill={light} stroke={INK} strokeWidth="0.5" />
        <path d={`M${x + 2.4} ${y - 15.8} L${x + 3.6} ${y - 15.8} L${x + 3} ${y - 15} Z`} fill={light} stroke={INK} strokeWidth="0.3" />
        <ellipse cx={x + 1.8} cy={y - 21.6} rx="0.8" ry="1.3" fill="#fff" opacity="0.5" />
      </>
    )
    case 'jar': return (
      <g className="lantern">
        <circle cx={x + 2.4} cy={y + 3.6} r="6" fill={light} opacity="0.18" />
        <rect x={x - 0.2} y={y + 0.4} width="5.2" height="6.4" rx="1.4" fill="#e0f2fe" fillOpacity="0.35" stroke={INK} strokeWidth="0.5" />
        <rect x={x + 0.2} y={y - 0.4} width="4.4" height="1.2" rx="0.4" fill="#8b5a2b" />
        {[[1.4, 2.6], [3.4, 3.8], [2, 5.2]].map(([dx, dy]) => <circle key={dx} className="twinkle" cx={x + dx} cy={y + dy} r="0.6" fill={light} />)}
      </g>
    )
    case 'flower': return (
      <>
        <path d={`M${x} ${y} Q${x + 1.6} ${y - 4} ${x + 1.2} ${y - 8}`} fill="none" stroke="#4d7c0f" strokeWidth="0.7" />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x + 1.2 + 1.4 * Math.cos((a * Math.PI) / 180)} cy={y - 9 + 1.4 * Math.sin((a * Math.PI) / 180)} r="1.1" fill="#f9a8d4" stroke={INK} strokeWidth="0.3" />)}
        <circle cx={x + 1.2} cy={y - 9} r="0.7" fill="#fbbf24" />
      </>
    )
    default: return null
  }
}

export function Walker({ look, pose, idle, ready, walkerRef }) {
  return (
    <div ref={walkerRef} className="walker" style={{ opacity: ready ? 1 : 0 }} aria-hidden="true">
      <div className={`walker-body ${pose.entering ? 'entering' : ''}`}>
        <div style={{ transform: `scaleX(${pose.facing})` }}><Sprite look={look} walking={pose.walking} size={52} pose={idle} /></div>
        {look.name && <span className="walker-name" style={{ color: look.light }}>{look.name}</span>}
      </div>
    </div>
  )
}

// The companion on the trail: moved along the path by the walker; sits when you stop
export function PetWalker({ look, ready, petRef }) {
  if (!look.companion || look.companion === 'none') return null
  return (
    <div ref={petRef} className="pet" style={{ opacity: ready ? 1 : 0 }} aria-hidden="true">
      <div className="pet-inner"><div className="pet-face"><Companion kind={look.companion} color={look.companionColor} size={30} /></div></div>
    </div>
  )
}

// The traveler living in a place: stands in its scene, idles, and waves when clicked
export function Resident({ look, at }) {
  const idle = useIdlePose(false)
  const [waving, setWaving] = useState(false)
  useEffect(() => {
    if (!waving) return
    const t = setTimeout(() => setWaving(false), 2200)
    return () => clearTimeout(t)
  }, [waving])
  const pet = look.companion && look.companion !== 'none'
  return (
    <button type="button" className="resident" style={{ left: at }} onClick={() => setWaving(true)} aria-label={`${look.name || 'Your traveler'}: click to wave`}>
      {pet && <span className="resident-pet arrive" style={{ animationDelay: '0.25s' }}><Companion kind={look.companion} color={look.companionColor} size={34} /></span>}
      <span className="arrive block"><Sprite look={look} size={78} pose={waving ? 'wave' : idle} /></span>
      {look.name && <span className="walker-name" style={{ color: look.light }}>{look.name}</span>}
    </button>
  )
}
