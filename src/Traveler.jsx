import { useEffect, useRef, useState } from 'react'
import { CLOAKS, HATS, LIGHTS, SKINS } from './travelerLook'

// The traveler: a little cloaked figure with a lantern, drawn in SVG (48 × 64, feet at the bottom)
export function Sprite({ look, walking = false, size = 48 }) {
  const { skin, cloak, hat, light } = look
  return (
    <svg viewBox="0 0 48 64" width={size} height={(size * 64) / 48} className={`sprite block overflow-visible ${walking ? 'walking' : ''}`} aria-hidden="true">
      <ellipse cx="24" cy="62" rx="11" ry="2.4" fill="#000" opacity="0.35" />
      <rect className="leg leg-l" x="18" y="49" width="5" height="12" rx="2.2" fill="#241a12" />
      <rect className="leg leg-r" x="25" y="49" width="5" height="12" rx="2.2" fill="#241a12" />
      <g className="sprite-body">
        <path d="M13 53 Q12 36 24 29 Q36 36 35 53 Q24 56 13 53 Z" fill={cloak} />
        <path d="M13 53 Q12 36 24 29 L24 55 Q18 55 13 53 Z" fill="#000" opacity="0.14" />
        <circle cx="24" cy="33" r="1.6" fill={light} />
        {/* the lantern */}
        <g className="lantern">
          <path d="M33 41 Q37 41 38 44" stroke="#3d3022" strokeWidth="1.4" fill="none" />
          <circle cx="39" cy="48" r="8" fill={light} opacity="0.22" />
          <rect x="36.5" y="44" width="5" height="7" rx="1.2" fill={light} />
          <rect x="36" y="43" width="6" height="1.6" rx="0.8" fill="#3d3022" />
        </g>
        <circle cx="24" cy="21" r="9" fill={skin} />
        <circle cx="21" cy="21.5" r="1.25" fill="#1a1414" />
        <circle cx="27" cy="21.5" r="1.25" fill="#1a1414" />
        <circle cx="19.2" cy="24.6" r="1.5" fill="#f472b6" opacity="0.35" />
        <circle cx="28.8" cy="24.6" r="1.5" fill="#f472b6" opacity="0.35" />
        <Hat kind={hat} cloak={cloak} light={light} />
      </g>
    </svg>
  )
}

function Hat({ kind, cloak, light }) {
  if (kind === 'hood') return (
    <>
      <path d="M13.5 30 Q11 9 24 9 Q37 9 34.5 30 Q33 17 24 16 Q15 17 13.5 30 Z" fill={cloak} />
      <path d="M13.5 30 Q11 9 24 9 Q16 12 15.5 22 Z" fill="#000" opacity="0.15" />
    </>
  )
  if (kind === 'wizard') return (
    <>
      <path d="M16 15 Q20 9 23 2 Q25 -1 26 3 Q28 10 33 15 Z" fill={cloak} />
      <ellipse cx="24" cy="15" rx="13" ry="2.8" fill={cloak} />
      <ellipse cx="24" cy="15" rx="13" ry="2.8" fill="#000" opacity="0.18" />
      <circle cx="25" cy="8" r="1.4" fill={light} />
    </>
  )
  if (kind === 'crown') return (
    <>
      {[[15, 15, -40], [19, 12.5, -20], [24, 11.5, 0], [29, 12.5, 20], [33, 15, 40]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.4" ry="4" transform={`rotate(${r} ${x} ${y})`} fill={i % 2 ? '#4ade80' : '#22c55e'} />
      ))}
      <circle cx="24" cy="10.5" r="1.8" fill={light} />
    </>
  )
  if (kind === 'mushroom') return (
    <>
      <path d="M10 18 Q11 4 24 4 Q37 4 38 18 Q24 15 10 18 Z" fill="#dc2626" />
      <circle cx="18" cy="10" r="1.8" fill="#fef2f2" /><circle cx="26" cy="7.5" r="1.5" fill="#fef2f2" /><circle cx="31" cy="12" r="1.7" fill="#fef2f2" />
    </>
  )
  return null
}

// A small picker for the traveler's look
export function TravelerMaker({ look, onSave, onClose }) {
  const [draft, setDraft] = useState(look)
  const nameRef = useRef(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    nameRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') close.current() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const label = 'font-display text-xs tracking-[0.3em] text-lichen/60'
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Your traveler"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="leaf-editor my-auto w-full max-w-xl" style={{ '--leaf': draft.light }}>
        <h2 className="font-display text-2xl font-bold tracking-wide text-white">Your traveler</h2>
        <p className="text-lg italic text-lichen/70">Who walks the Grove for you?</p>
        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="traveler-stage flex h-44 w-36 shrink-0 items-end justify-center pb-3" style={{ '--glow': draft.light }}>
            <div className="float-slow"><Sprite look={draft} size={88} /></div>
          </div>
          <div className="w-full space-y-4">
            <input ref={nameRef} value={draft.name} onChange={(e) => set('name', e.target.value)} maxLength={24} placeholder="A name (or leave it blank)" aria-label="Traveler's name"
              className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-lg text-lichen placeholder:text-lichen/35 focus:border-white/30 focus:outline-none" />
            <Swatches title="SKIN" options={SKINS} value={draft.skin} onPick={(v) => set('skin', v)} className={label} />
            <Swatches title="CLOAK" options={CLOAKS} value={draft.cloak} onPick={(v) => set('cloak', v)} className={label} />
            <Swatches title="LANTERN" options={LIGHTS} value={draft.light} onPick={(v) => set('light', v)} className={label} glow />
            <div>
              <p className={label}>HAT</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {HATS.map((h) => (
                  <button key={h.id} type="button" onClick={() => set('hat', h.id)} aria-pressed={draft.hat === h.id}
                    className={`rounded-full border px-3 py-1 font-display text-sm transition ${draft.hat === h.id ? 'border-white bg-white/10 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`}>
                    {h.label}
                  </button>
                ))}
              </div>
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

function Swatches({ title, options, value, onPick, className, glow }) {
  return (
    <div>
      <p className={className}>{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((c) => (
          <button key={c} type="button" onClick={() => onPick(c)} aria-label={`${title.toLowerCase()} ${c}`} aria-pressed={value === c}
            className={`h-7 w-7 rounded-full border-2 transition ${value === c ? 'scale-110 border-white' : 'border-transparent opacity-75 hover:opacity-100'}`}
            style={{ background: c, boxShadow: value === c && glow ? `0 0 14px ${c}` : 'none' }} />
        ))}
      </div>
    </div>
  )
}

export function Walker({ look, s }) {
  return (
    <div className="walker" style={{ transform: `translate(${s.x}px, ${s.y}px)`, transitionDuration: `${s.dur}ms`, opacity: s.placed ? 1 : 0 }} aria-hidden="true">
      <div className={`walker-body ${s.entering ? 'entering' : ''}`}>
        <div style={{ transform: `scaleX(${s.facing})` }}><Sprite look={look} walking={s.walking} size={44} /></div>
        {look.name && <span className="walker-name" style={{ color: look.light }}>{look.name}</span>}
      </div>
    </div>
  )
}
