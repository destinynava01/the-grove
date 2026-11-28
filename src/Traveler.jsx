import { useEffect, useRef, useState } from 'react'
import { COLORS, DEFAULT_LOOK, PARTS, randomLook } from './travelerLook'

// The traveler, drawn in SVG (48 × 64, feet at the bottom) from swappable parts: body, hair, horns, ears, face,
// outfit, hat and something to carry. Inked outlines and soft shading, in a chibi style.
const INK = '#241a17'
const mirror = 'translate(48 0) scale(-1 1)'
const BODY_SCALE = { small: 'translate(24 62) scale(0.86) translate(-24 -62)', tall: 'translate(24 62) scale(1.1) translate(-24 -62)' }

export function Sprite({ look: given, walking = false, size = 48 }) {
  const look = { ...DEFAULT_LOOK, ...given }
  const ghost = look.body === 'ghost'
  const round = look.body === 'round'
  return (
    <svg viewBox="0 0 48 64" width={size} height={(size * 64) / 48} className={`sprite block overflow-visible ${walking ? 'walking' : ''} ${ghost ? 'ghost' : ''}`} aria-hidden="true">
      <ellipse cx="24" cy="62" rx={ghost ? 8 : round ? 13 : 11} ry="2.4" fill="#000" opacity={ghost ? 0.2 : 0.35} />
      <g transform={BODY_SCALE[look.body]}>
        {!ghost && look.outfit !== 'robe' && (
          <>
            <rect className="leg leg-l" x={round ? 17.5 : 19} y="50" width="4.6" height="11" rx="2.2" fill="#3a3340" stroke={INK} strokeWidth="0.6" />
            <rect className="leg leg-r" x={round ? 25.9 : 24.4} y="50" width="4.6" height="11" rx="2.2" fill="#3a3340" stroke={INK} strokeWidth="0.6" />
          </>
        )}
        <g className="sprite-body">
          <BackHair look={look} />
          <Outfit look={look} ghost={ghost} round={round} />
          <rect x="21.5" y="29" width="5" height="5" fill={look.skin} />
          <circle cx="24" cy="21" r="10.5" fill={look.skin} stroke={INK} strokeWidth="0.8" />
          <Horns look={look} />
          {look.ears !== 'cat' && <Ears look={look} />}
          <Face look={look} />
          <FrontHair look={look} />
          {look.ears === 'cat' && <Ears look={look} />}
          <Hat look={look} />
          {look.item === 'lantern' && <Lantern light={look.light} x={round ? 36 : 33.8} />}
        </g>
      </g>
    </svg>
  )
}

function Outfit({ look, ghost, round }) {
  const c = look.outfitColor
  const hands = (round ? [12, 36] : [14.2, 33.8]).map((x) => <circle key={x} cx={x} cy="47.5" r="2" fill={look.skin} stroke={INK} strokeWidth="0.6" />)
  if (ghost) return (
    <>
      <path d="M14 52 Q13 38 17 34.5 Q20 32.5 24 32.5 Q28 32.5 31 34.5 Q35 38 34 52 L31.5 56 L29 52.5 L26.5 57 L24 52.5 L21.5 57 L19 52.5 L16.5 56 Z" fill={c} opacity="0.88" stroke={INK} strokeWidth="0.7" />
      <path d="M14 52 Q13 38 17 34.5 Q20 33 22 33 Q17 40 18 53 L16.5 56 Z" fill="#000" opacity="0.1" />
      {hands}
    </>
  )
  if (look.outfit === 'cloak') return (
    <>
      <path d={round ? 'M11.5 54 Q10 37 24 31.5 Q38 37 36.5 54 Q24 57 11.5 54 Z' : 'M14 54 Q13 37 24 31.5 Q35 37 34 54 Q24 56.5 14 54 Z'} fill={c} stroke={INK} strokeWidth="0.8" />
      <path d="M14 54 Q13 37 24 31.5 L24 56 Q18 56 14 54 Z" fill="#000" opacity="0.14" />
      <circle cx="24" cy="34" r="1.5" fill={look.light} stroke={INK} strokeWidth="0.4" />
      {hands}
    </>
  )
  if (look.outfit === 'robe') return (
    <>
      <path d={round ? 'M12 60 Q10 38 17 34.5 Q20.5 32.5 24 32.5 Q27.5 32.5 31 34.5 Q38 38 36 60 Q24 62 12 60 Z' : 'M15 60 Q14 38 18 34.5 Q21 32.5 24 32.5 Q27 32.5 30 34.5 Q34 38 33 60 Q24 61.6 15 60 Z'} fill={c} stroke={INK} strokeWidth="0.8" />
      <rect x={round ? 12 : 14.6} y="43.5" width={round ? 24 : 18.8} height="2.6" rx="1" fill={look.light} opacity="0.9" />
      <path d="M21 33 L24 37 L27 33" fill="none" stroke={INK} strokeWidth="0.6" />
      {hands}
    </>
  )
  // hoodie
  return (
    <>
      <path d={round ? 'M12 54 Q10 40 16 35 Q19.5 32.5 24 32.5 Q28.5 32.5 32 35 Q38 40 36 54 Q24 57 12 54 Z' : 'M14.5 54 Q13.5 40 17 35 Q19.5 32.5 24 32.5 Q28.5 32.5 31 35 Q34.5 40 33.5 54 Q24 56 14.5 54 Z'} fill={c} stroke={INK} strokeWidth="0.8" />
      <path d="M17 35 Q15.8 31 20 31 L28 31 Q32.2 31 31 35 Q28 33.4 24 33.4 Q20 33.4 17 35 Z" fill={c} stroke={INK} strokeWidth="0.6" />
      <path d="M21 33 L24 37.6 L27 33 Z" fill={look.skin} stroke={INK} strokeWidth="0.6" />
      <path d="M22.7 36.4 L22.3 42 M25.3 36.4 L25.7 42" stroke="#000" strokeOpacity="0.35" strokeWidth="0.6" strokeLinecap="round" />
      <path d="M19 47.2 Q24 49.6 29 47.2" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="0.6" />
      <path d="M14.5 54 Q13.5 40 17 35 Q18.5 34 20 33.6 Q16.6 41 17.6 54.6 Z" fill="#000" opacity="0.08" />
      {hands}
    </>
  )
}

function BackHair({ look }) {
  const c = look.hairColor
  if (look.hair === 'shaggy') return <path d="M12.5 24 Q10.5 9 24 8 Q37.5 9 35.5 24 Q37 29 35.5 33 Q34 30.5 32.5 32.5 Q31.5 30 30 31 L18 31 Q16.5 30 15.5 32.5 Q14 30.5 12.5 33 Q11 29 12.5 24 Z" fill={c} stroke={INK} strokeWidth="0.8" />
  if (look.hair === 'long') return <path d="M12.5 24 Q10.5 9 24 8 Q37.5 9 35.5 24 L37.5 45 Q34 43.5 32.5 46 Q29 44 24 45 Q19 44 15.5 46 Q14 43.5 10.5 45 Z" fill={c} stroke={INK} strokeWidth="0.8" />
  if (look.hair === 'ponytail') return <path d="M32 13 Q41.5 14 40.5 27 Q40 34 36 39 Q36.6 31 33.4 24 Z" fill={c} stroke={INK} strokeWidth="0.8" />
  return null
}

function FrontHair({ look }) {
  const c = look.hairColor
  const shine = <path d="M18.4 12.6 L20.8 11.9 M22.8 11.5 L25.6 11.4 M27.6 11.8 L29.4 12.4" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.1" strokeLinecap="round" />
  if (look.hair === 'shaggy' || look.hair === 'long') return (
    <>
      <path d="M13.4 22 Q12.4 10.5 24 9.6 Q35.6 10.5 34.6 22 Q33.2 17 30.8 17.8 Q30 14.2 26.8 15.6 Q25.4 12.8 22.2 15.2 Q19.6 13.4 18 17.4 Q15.2 16.6 13.4 22 Z" fill={c} stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M14 19 Q12.6 25 15.2 29.5 Q15.4 25 16.4 21.5 Z" fill={c} stroke={INK} strokeWidth="0.6" />
      <path d="M34 19 Q35.4 25 32.8 29.5 Q32.6 25 31.6 21.5 Z" fill={c} stroke={INK} strokeWidth="0.6" />
      {look.hair === 'shaggy' && <path d="M27 10 Q29.5 5.6 33 6 Q29.8 7.4 29.4 10.4 Z" fill={c} stroke={INK} strokeWidth="0.6" />}
      {shine}
    </>
  )
  if (look.hair === 'short' || look.hair === 'ponytail') return (
    <>
      <path d="M13.4 19.5 Q12.8 9.8 24 9.2 Q35.2 9.8 34.6 19.5 Q31 14.6 24 14.8 Q17 14.6 13.4 19.5 Z" fill={c} stroke={INK} strokeWidth="0.8" />
      {shine}
    </>
  )
  return null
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
  // side: -1 for the left eye, 1 for the right, so lids droop and lashes flick toward the outside
  const eye = (x, side) => {
    const o = -side // toward the outer corner
    if (look.eyes === 'closed') return <path key={x} d={`M${x - 1.8} 23.2 Q${x} 21.2 ${x + 1.8} 23.2`} fill="none" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
    if (look.eyes === 'sleepy') return (
      <g key={x}>
        <ellipse cx={x} cy="22.9" rx="2.1" ry="1.45" fill="#fff" />
        <circle cx={x + 0.3} cy="23" r="1.35" fill={look.eyeColor} />
        <circle cx={x + 0.75} cy="22.6" r="0.42" fill="#fff" />
        <path d={`M${x + 2.5 * o} 22.5 Q${x} 21.1 ${x - 2.5 * o} 21.7 L${x - 2.5 * o} 19.6 L${x + 2.5 * o} 19.6 Z`} fill={look.skin} />
        <path d={`M${x + 2.5 * o} 22.5 Q${x} 21.1 ${x - 2.5 * o} 21.7`} fill="none" stroke={INK} strokeWidth="1" strokeLinecap="round" />
        <path d={`M${x - 1.6} 24.9 Q${x} 25.4 ${x + 1.6} 24.9`} fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="0.45" />
      </g>
    )
    const big = look.eyes === 'sparkly'
    return (
      <g key={x}>
        <ellipse cx={x} cy="22.8" rx={big ? 1.9 : 1.6} ry={big ? 2.3 : 1.9} fill={look.eyeColor} stroke={INK} strokeWidth="0.5" />
        <circle cx={x + 0.6} cy="22" r={big ? 0.7 : 0.5} fill="#fff" />
        {big && <circle cx={x - 0.6} cy="23.8" r="0.35" fill="#fff" />}
        {big && <path d={`M${x + 1.8 * o} 21 L${x + 2.6 * o} 20.4`} stroke={INK} strokeWidth="0.5" strokeLinecap="round" />}
      </g>
    )
  }
  const mouth = {
    grin: (
      <>
        <path d="M21.8 26.7 Q24.2 27.1 26.7 26.3 Q26.4 28.5 24.2 28.6 Q22.1 28.5 21.8 26.7 Z" fill="#fff" stroke={INK} strokeWidth="0.55" strokeLinejoin="round" />
        <path d="M22.1 27.4 Q24.2 27.75 26.4 27.2" fill="none" stroke={INK} strokeOpacity="0.4" strokeWidth="0.3" />
      </>
    ),
    smile: <path d="M22.2 26.8 Q24 28.6 25.8 26.8" fill="none" stroke={INK} strokeWidth="0.75" strokeLinecap="round" />,
    open: (
      <>
        <ellipse cx="24" cy="27.6" rx="1.4" ry="1.15" fill="#5b1f1f" stroke={INK} strokeWidth="0.5" />
        <ellipse cx="24" cy="28.2" rx="0.8" ry="0.45" fill="#f47c7c" />
      </>
    ),
    flat: <path d="M22.6 27.4 L25.4 27.4" stroke={INK} strokeWidth="0.7" strokeLinecap="round" />,
  }[look.mouth]
  return (
    <>
      {look.blush && (
        <g>
          {[18.4, 29.6].map((x) => <ellipse key={x} cx={x} cy="25.3" rx="2.3" ry="1.1" fill="#ef4444" opacity="0.3" />)}
          <path d="M17.2 24.6 l0.6 1.3 M18.4 24.5 l0.6 1.3 M19.6 24.6 l0.6 1.3 M28.4 24.6 l0.6 1.3 M29.6 24.5 l0.6 1.3 M30.8 24.6 l0.6 1.3" stroke="#dc2626" strokeOpacity="0.55" strokeWidth="0.35" />
        </g>
      )}
      {eye(20.2, -1)}
      {eye(27.8, 1)}
      {look.eyes !== 'closed' && (
        // worried brows, raised toward the middle
        <path d="M18.2 19.4 Q19.8 19.1 21.6 18.2 M29.8 19.4 Q28.2 19.1 26.4 18.2" fill="none" stroke={INK} strokeWidth="0.55" strokeLinecap="round" />
      )}
      <path d="M24 24.4 L23.9 25.3" stroke={INK} strokeOpacity="0.5" strokeWidth="0.45" strokeLinecap="round" />
      {mouth}
      {look.mole && <circle cx="26.4" cy="29.6" r="0.38" fill={INK} />}
    </>
  )
}

function Hat({ look }) {
  const c = look.outfitColor
  if (look.hat === 'hood') return (
    <g transform="translate(24 21) scale(1.22) translate(-24 -21)">
      <path d="M13.5 30 Q11 9 24 9 Q37 9 34.5 30 Q33 17 24 16 Q15 17 13.5 30 Z" fill={c} stroke={INK} strokeWidth="0.6" />
      <path d="M13.5 30 Q11 9 24 9 Q16 12 15.5 22 Z" fill="#000" opacity="0.12" />
    </g>
  )
  if (look.hat === 'wizard') return (
    <g transform="translate(0 -4)">
      <path d="M15 15 Q20 9 23 1 Q25 -2 26 2 Q28 10 34 15 Z" fill={c} stroke={INK} strokeWidth="0.7" />
      <ellipse cx="24" cy="15" rx="14" ry="3" fill={c} stroke={INK} strokeWidth="0.7" />
      <circle cx="25" cy="7" r="1.4" fill={look.light} />
    </g>
  )
  if (look.hat === 'crown') return (
    <g transform="translate(0 -3)">
      {[[14.5, 15, -40], [19, 12.3, -20], [24, 11.4, 0], [29, 12.3, 20], [33.5, 15, 40]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.5" ry="4.2" transform={`rotate(${r} ${x} ${y})`} fill={i % 2 ? '#4ade80' : '#22c55e'} stroke={INK} strokeWidth="0.5" />
      ))}
      <circle cx="24" cy="10.4" r="1.9" fill={look.light} stroke={INK} strokeWidth="0.4" />
    </g>
  )
  if (look.hat === 'mushroom') return (
    <g transform="translate(0 -3.5)">
      <path d="M9 18 Q10 3.5 24 3.5 Q38 3.5 39 18 Q24 15 9 18 Z" fill="#dc2626" stroke={INK} strokeWidth="0.7" />
      <circle cx="17.5" cy="10" r="1.9" fill="#fef2f2" /><circle cx="26" cy="7.2" r="1.6" fill="#fef2f2" /><circle cx="31.5" cy="12" r="1.8" fill="#fef2f2" />
    </g>
  )
  return null
}

function Lantern({ light, x }) {
  return (
    <g className="lantern">
      <path d={`M${x} 46.5 Q${x + 2.6} 46.5 ${x + 3} 48.6`} stroke="#3d3022" strokeWidth="1.2" fill="none" />
      <circle cx={x + 3.2} cy={x === 36 ? 52.5 : 52.5} r="7.5" fill={light} opacity="0.22" />
      <rect x={x + 0.8} y="49" width="5" height="6.6" rx="1.2" fill={light} stroke={INK} strokeWidth="0.5" />
      <rect x={x + 0.3} y="48.2" width="6" height="1.5" rx="0.7" fill="#3d3022" />
    </g>
  )
}

// The dress-up screen
const TABS = [
  ['body', 'Body'],
  ['hair', 'Hair'],
  ['head', 'Horns & ears'],
  ['face', 'Face'],
  ['outfit', 'Outfit'],
]

export function TravelerMaker({ look, onSave, onClose }) {
  const [draft, setDraft] = useState({ ...DEFAULT_LOOK, ...look })
  const [tab, setTab] = useState('body')
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') close.current() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const choice = (k, title) => <Choice title={title} options={PARTS[k]} value={draft[k]} onPick={(v) => set(k, v)} />
  const color = (k, title, glow) => <ColorRow title={title} options={COLORS[k]} value={draft[k]} onPick={(v) => set(k, v)} glow={glow} />
  const toggle = (k, title) => (
    <button type="button" onClick={() => set(k, !draft[k])} aria-pressed={draft[k]} className={chip(draft[k])}>{draft[k] ? '✓ ' : ''}{title}</button>
  )
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Your traveler"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="leaf-editor my-auto w-full max-w-2xl" style={{ '--leaf': draft.light }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">Your traveler</h2>
            <p className="text-lg italic text-lichen/70">Who walks the Grove for you?</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setDraft(randomLook(draft.name))} className={chip(false)}>🎲 Surprise me</button>
            <button type="button" onClick={() => setDraft({ ...DEFAULT_LOOK, name: draft.name })} className={chip(false)}>↺ My character</button>
          </div>
        </div>
        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="traveler-stage flex h-56 w-44 shrink-0 items-end justify-center pb-4" style={{ '--glow': draft.light }}>
            <div className="float-slow"><Sprite look={draft} size={112} /></div>
          </div>
          <div className="w-full min-w-0 space-y-4">
            <input value={draft.name} onChange={(e) => set('name', e.target.value)} maxLength={24} placeholder="A name (or leave it blank)" aria-label="Traveler's name"
              className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-lg text-lichen placeholder:text-lichen/35 focus:border-white/30 focus:outline-none" />
            <div className="flex flex-wrap gap-1 border-b border-white/10 pb-2" role="tablist">
              {TABS.map(([id, name]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                  className={`rounded-full px-3 py-1 font-display text-sm transition ${tab === id ? 'bg-white/15 text-white' : 'text-lichen/60 hover:text-lichen'}`}>{name}</button>
              ))}
            </div>
            <div className="min-h-56 space-y-4">
              {tab === 'body' && <>{choice('body', 'SHAPE')}{color('skin', 'SKIN')}</>}
              {tab === 'hair' && <>{choice('hair', 'STYLE')}{color('hairColor', 'COLOUR')}</>}
              {tab === 'head' && <>{choice('horns', 'HORNS')}{color('hornColor', 'HORN COLOUR')}{choice('ears', 'EARS')}</>}
              {tab === 'face' && (
                <>
                  {choice('eyes', 'EYES')}{color('eyeColor', 'EYE COLOUR')}{choice('mouth', 'MOUTH')}
                  <div><p className={LABEL}>EXTRAS</p><div className="mt-2 flex flex-wrap gap-2">{toggle('blush', 'Blush')}{toggle('mole', 'Beauty mark')}</div></div>
                </>
              )}
              {tab === 'outfit' && <>{choice('outfit', 'CLOTHES')}{color('outfitColor', 'COLOUR')}{choice('hat', 'HAT')}{choice('item', 'CARRYING')}{color('light', 'GLOW', true)}</>}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { onSave({ ...draft, name: draft.name.trim() }); onClose() }}
            className="rounded-full px-6 py-2.5 font-display font-bold tracking-wide text-[#06140f] transition hover:brightness-110" style={{ background: draft.light }}>
            Set off
          </button>
          <button type="button" onClick={onClose} className="rounded-full border border-white/20 px-5 py-2.5 font-display text-lichen/80 hover:bg-white/5">Cancel</button>
        </div>
      </div>
    </div>
  )
}

const LABEL = 'font-display text-xs tracking-[0.3em] text-lichen/60'
const chip = (on) => `rounded-full border px-3 py-1 font-display text-sm transition ${on ? 'border-white bg-white/10 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`

function Choice({ title, options, value, onPick }) {
  return (
    <div>
      <p className={LABEL}>{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([id, name]) => <button key={id} type="button" onClick={() => onPick(id)} aria-pressed={value === id} className={chip(value === id)}>{name}</button>)}
      </div>
    </div>
  )
}

// Suggested colours, plus a rainbow circle that opens a picker for any colour at all
function ColorRow({ title, options, value, onPick, glow }) {
  const custom = !options.includes(value)
  return (
    <div>
      <p className={LABEL}>{title}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {options.map((c) => (
          <button key={c} type="button" onClick={() => onPick(c)} aria-label={`${title.toLowerCase()} ${c}`} aria-pressed={value === c}
            className={`h-7 w-7 rounded-full border-2 transition ${value === c ? 'scale-110 border-white' : 'border-transparent opacity-80 hover:opacity-100'}`}
            style={{ background: c, boxShadow: value === c && glow ? `0 0 14px ${c}` : 'none' }} />
        ))}
        <label className={`any-color relative h-7 w-7 cursor-pointer rounded-full border-2 transition ${custom ? 'scale-110 border-white' : 'border-transparent'}`} title="Any colour">
          <span className="absolute inset-[3px] rounded-full" style={{ background: value }} />
          <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`Any ${title.toLowerCase()}`} />
        </label>
      </div>
    </div>
  )
}

export function Walker({ look, pose, ready, walkerRef }) {
  return (
    <div ref={walkerRef} className="walker" style={{ opacity: ready ? 1 : 0 }} aria-hidden="true">
      <div className={`walker-body ${pose.entering ? 'entering' : ''}`}>
        <div style={{ transform: `scaleX(${pose.facing})` }}><Sprite look={look} walking={pose.walking} size={52} /></div>
        {look.name && <span className="walker-name" style={{ color: look.light }}>{look.name}</span>}
      </div>
    </div>
  )
}
