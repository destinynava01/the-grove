import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Companion, TrailIcon } from './Companion'
import { Sprite } from './Traveler'
import { useIdlePose } from './walker'
import { COLORS, DEFAULT_LOOK, PARTS, randomLook, starfallLook } from './travelerLook'

// The Dress-up Room: a big mirror on one side, drawers of clothes and looks on the other. Every option shows a little
// preview of your traveler wearing it. Nothing changes until you choose "Wear it".

const DRAWERS = [
  ['body', 'Body', '🧍'],
  ['hair', 'Hair', '💇'],
  ['face', 'Face', '🙂'],
  ['head', 'Horns & ears', '🐏'],
  ['clothes', 'Clothes', '👕'],
  ['hats', 'Hats', '🎩'],
  ['things', 'Things', '🏮'],
  ['friends', 'Friends & trails', '🐾'],
]

const LABEL = 'font-display text-xs tracking-[0.3em] text-lichen/60'
const chip = (on) => `rounded-full border px-3 py-1 font-display text-sm transition ${on ? 'border-white bg-white/10 text-white' : 'border-white/15 text-lichen/70 hover:border-white/40'}`

export function WardrobePage({ look, setLook, synced }) {
  const [draft, setDraft] = useState({ ...DEFAULT_LOOK, ...look })
  const [drawer, setDrawer] = useState('hair')
  const [walking, setWalking] = useState(false)
  const [turned, setTurned] = useState(false)
  const idle = useIdlePose(walking)
  const changed = JSON.stringify(draft) !== JSON.stringify({ ...DEFAULT_LOOK, ...look })
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const leave = () => { window.location.hash = '/' }
  const wear = () => { setLook({ ...draft, name: draft.name.trim() }); leave() }

  // Esc leaves without saving (after asking, if something changed)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.target.closest?.('input')) return
      if (!changed || window.confirm('Leave without wearing your changes?')) leave()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [changed])

  const tiles = (k, title, crop) => <Tiles k={k} title={title} draft={draft} set={set} crop={crop} />
  const color = (k, title, glow) => <ColorRow title={title} options={COLORS[k]} value={draft[k]} onPick={(v) => set(k, v)} glow={glow} />
  const toggle = (k, title) => <button type="button" onClick={() => set(k, !draft[k])} aria-pressed={draft[k]} className={chip(draft[k])}>{draft[k] ? '✓ ' : ''}{title}</button>

  return (
    <>
      <a href="#/" className="mt-8 inline-block font-display text-sm tracking-[0.25em] text-moss/80 hover:text-moss">← BACK TO THE CLEARING</a>
      <header className="rise mt-4">
        <span className="rune text-4xl text-ember" style={{ textShadow: '0 0 18px #fde68a' }} aria-hidden="true">ᛒ</span>
        <h1 className="glow-title mt-1 text-4xl sm:text-5xl">The Dress-up Room</h1>
        <p className="mt-1 text-xl italic text-lichen/80">Try things on. The mirror shows you; nothing changes until you wear it.</p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* The mirror */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="mirror mx-auto" style={{ '--glow': draft.light }}>
            <div className="mirror-glass">
              <div className={walking ? '' : 'float-slow'} style={{ transform: `scaleX(${turned ? -1 : 1})` }}>
                <Sprite look={draft} size={170} walking={walking} pose={idle} />
              </div>
              {draft.companion !== 'none' && (
                <div className={`mirror-pet ${walking ? 'moving' : ''}`}><Companion kind={draft.companion} color={draft.companionColor} size={70} /></div>
              )}
            </div>
          </div>
          <input value={draft.name} onChange={(e) => set('name', e.target.value)} maxLength={24} placeholder="A name (or leave it blank)" aria-label="Traveler's name"
            className="mx-auto mt-5 block w-full max-w-[300px] rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-center text-lg text-lichen placeholder:text-lichen/35 focus:border-white/30 focus:outline-none" />
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => setWalking((v) => !v)} aria-pressed={walking} className={chip(walking)}>{walking ? '■ Stand' : '▶ Walk'}</button>
            <button type="button" onClick={() => setTurned((v) => !v)} className={chip(false)}>↔ Turn</button>
            <button type="button" onClick={() => setDraft(randomLook(draft.name))} className={chip(false)}>🎲 Surprise me</button>
            <button type="button" onClick={() => setDraft({ ...DEFAULT_LOOK, name: draft.name })} className={chip(false)}>↺ My character</button>
          </div>
        </div>

        {/* The drawers */}
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Drawers">
            {DRAWERS.map(([id, name, icon]) => (
              <button key={id} type="button" role="tab" aria-selected={drawer === id} onClick={() => setDrawer(id)} className={`drawer-front ${drawer === id ? 'open' : ''}`}>
                <span aria-hidden="true">{icon}</span> {name}
              </button>
            ))}
          </div>
          <motion.div key={drawer} className="drawer-inside mt-3 space-y-6" role="tabpanel" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }}>
            {drawer === 'body' && <>{tiles('body', 'SHAPE')}{color('skin', 'SKIN')}</>}
            {drawer === 'hair' && <>{tiles('hair', 'STYLE', 'head')}{color('hairColor', 'COLOUR')}</>}
            {drawer === 'face' && (
              <>
                {tiles('eyes', 'EYES', 'head')}{color('eyeColor', 'EYE COLOUR')}{tiles('mouth', 'MOUTH', 'head')}{tiles('glasses', 'GLASSES', 'head')}
                <div><p className={LABEL}>EXTRAS</p><div className="mt-2 flex flex-wrap gap-2">{toggle('blush', 'Blush')}{toggle('freckles', 'Freckles')}{toggle('mole', 'Beauty mark')}</div></div>
              </>
            )}
            {drawer === 'head' && <>{tiles('horns', 'HORNS', 'head')}{color('hornColor', 'HORN COLOUR')}{tiles('ears', 'EARS', 'head')}</>}
            {drawer === 'clothes' && (
              <>
                {tiles('top', 'TOP', 'body')}{color('topColor', 'TOP COLOUR')}{tiles('pattern', 'PRINT', 'body')}{draft.pattern !== 'none' && color('patternColor', 'PRINT COLOUR')}
                {tiles('bottom', 'BOTTOM', 'body')}{color('bottomColor', 'BOTTOM COLOUR')}{color('shoeColor', 'SHOES')}
                <Picks k="space" title="DOWN THE STARFALL WELL" draft={draft} set={set} render={(id) => <Sprite look={starfallLook({ ...draft, space: id })} size={54} />} />
              </>
            )}
            {drawer === 'hats' && <>{tiles('hat', 'HAT', 'head')}{color('hatColor', 'HAT COLOUR')}</>}
            {drawer === 'things' && <>{tiles('item', 'CARRYING')}{color('light', 'GLOW', true)}</>}
            {drawer === 'friends' && (
              <>
                <Picks k="companion" title="COMPANION" draft={draft} set={set} render={(id) => (id === 'none' ? <span className="text-3xl opacity-40">∅</span> : <Companion kind={id} color={draft.companionColor} size={56} />)} />
                {draft.companion !== 'none' && color('companionColor', 'COMPANION COLOUR')}
                <Picks k="trail" title="WALKING TRAIL" draft={draft} set={set} render={(id) => <TrailIcon kind={id} color={draft.light} />} />
              </>
            )}
          </motion.div>
        </div>
      </div>

      <div className="wardrobe-bar">
        <span className="hidden text-lg italic text-lichen/60 sm:inline">{changed ? 'Not worn yet' : 'This is what you’re wearing'} · {synced ? 'saved to your account' : 'saved in this browser'}</span>
        <button type="button" onClick={leave} className="rounded-full border border-white/20 px-5 py-2.5 font-display text-lichen/80 hover:bg-white/5">Cancel</button>
        <button type="button" onClick={wear} className="rounded-full px-6 py-2.5 font-display font-bold tracking-wide text-[#06140f] transition hover:brightness-110" style={{ background: draft.light }}>
          Wear it
        </button>
      </div>
    </>
  )
}

// One drawer section: a tile for each option, each showing your traveler wearing it
function Tiles({ k, title, draft, set, crop }) {
  return (
    <div>
      <p className={LABEL}>{title}</p>
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
        {PARTS[k].map(([id, name]) => (
          <button key={id} type="button" onClick={() => set(k, id)} aria-pressed={draft[k] === id} className={`wardrobe-tile ${draft[k] === id ? 'on' : ''}`} style={{ '--glow': draft.light }}>
            <span className="flex h-[74px] items-end justify-center overflow-hidden">
              <Sprite look={{ ...draft, [k]: id }} size={crop === 'head' ? 70 : crop === 'body' ? 66 : 54} crop={crop} />
            </span>
            <span className="mt-1 block text-center font-display text-[0.7rem] leading-tight tracking-wide">{name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// Like Tiles, but each option draws its own little picture
function Picks({ k, title, draft, set, render }) {
  return (
    <div>
      <p className={LABEL}>{title}</p>
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
        {PARTS[k].map(([id, name]) => (
          <button key={id} type="button" onClick={() => set(k, id)} aria-pressed={draft[k] === id} className={`wardrobe-tile ${draft[k] === id ? 'on' : ''}`} style={{ '--glow': draft.light }}>
            <span className="flex h-[74px] items-center justify-center overflow-hidden">{render(id)}</span>
            <span className="mt-1 block text-center font-display text-[0.7rem] leading-tight tracking-wide">{name}</span>
          </button>
        ))}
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
            className={`h-8 w-8 rounded-full border-2 transition ${value === c ? 'scale-110 border-white' : 'border-transparent opacity-80 hover:opacity-100'}`}
            style={{ background: c, boxShadow: value === c && glow ? `0 0 14px ${c}` : 'none' }} />
        ))}
        <label className={`any-color relative h-8 w-8 cursor-pointer rounded-full border-2 transition ${custom ? 'scale-110 border-white' : 'border-transparent'}`} title="Any colour">
          <span className="absolute inset-[3px] rounded-full" style={{ background: value }} />
          <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`Any ${title.toLowerCase()}`} />
        </label>
      </div>
    </div>
  )
}
