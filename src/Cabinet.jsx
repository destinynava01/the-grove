import { lazy, Suspense, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { unroll } from './unroll'

// The Cabinet of Curiosities: small, live demos of other things websites can do, each with what it is and what it
// could be used for. Each demo only loads when its drawer is opened.
const DRAWERS = [
  {
    id: 'pond', icon: '🌊', name: 'Shader Pond', tech: 'WebGL shaders',
    what: 'A tiny program runs on your graphics card and works out the colour of every pixel at once. Click or move over the water.',
    uses: 'Real water for Iara’s flooding throne room, magic and glow effects, living skies.',
    Demo: lazy(() => import('./experiments/ShaderPond')),
  },
  {
    id: 'flow', icon: '🌀', name: 'Firefly Currents', tech: 'Generative art',
    what: 'Hundreds of fireflies follow an invisible current made of a few maths rules, so the pattern is never the same twice. Click to stir it.',
    uses: 'Title screens, living backgrounds, art that would be impossible to draw by hand.',
    Demo: lazy(() => import('./experiments/FlowField')),
  },
  {
    id: 'lanterns', icon: '🏮', name: 'Lantern Drop', tech: 'Physics',
    what: 'A tiny physics engine: gravity, bouncing, rolling and stacking. Click to drop a lantern; drag one and let go to throw it.',
    uses: 'Puzzle games, playful menus, things that tumble, swing and pile up.',
    Demo: lazy(() => import('./experiments/Lanterns')),
  },
  {
    id: 'palette', icon: '🎨', name: 'Palette Thief', tech: 'Image processing',
    what: 'Choose a picture and the page reads its pixels to find its main colours and make a pixel-art version, all inside your browser.',
    uses: 'Pulling colour palettes from character art, pixel-art filters, tools for your own drawings.',
    Demo: lazy(() => import('./experiments/PaletteThief')),
  },
  {
    id: 'oracle', icon: '🔮', name: 'The Oracle', tech: 'Speech',
    what: 'The browser reads text aloud in any voice your device has, at any pitch and speed. Ask it for a fortune.',
    uses: 'Character voices for dialogue, reading notes aloud, a talking guide through the Grove.',
    Demo: lazy(() => import('./experiments/Oracle')),
  },
  {
    id: 'weather', icon: '⛅', name: 'Window Weather', tech: 'Live data (APIs)',
    what: 'The page asks a free weather service what it’s like in any city right now, and paints the window to match.',
    uses: 'A Grove whose sky matches the real weather, live scores or news, anything that changes in the real world.',
    Demo: lazy(() => import('./experiments/WindowWeather')),
  },
]

export function Cabinet() {
  const [open, setOpen] = useState(null)
  const panel = useRef(null)
  const pick = (id) => {
    setOpen((o) => (o === id ? null : id))
    setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }
  const current = DRAWERS.find((d) => d.id === open)
  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl font-bold tracking-wide text-white">The Cabinet of Curiosities</h2>
      <p className="mt-1 text-lg italic text-lichen/70">Other things a website can do. Open a drawer to try one.</p>
      <div className="cabinet mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DRAWERS.map((d) => (
          <button key={d.id} type="button" data-tilt onClick={() => pick(d.id)} aria-pressed={open === d.id} className={`curio ${open === d.id ? 'on' : ''}`}>
            <span className="flex items-center gap-3">
              <span className="curio-icon" aria-hidden="true">{d.icon}</span>
              <span>
                <span className="block font-display text-lg font-bold text-white">{d.name}</span>
                <span className="block font-display text-[0.7rem] tracking-[0.25em] text-[#7dd3fc]">{d.tech.toUpperCase()}</span>
              </span>
            </span>
            <span className="mt-2 block text-left text-base leading-snug text-lichen/75">{d.what}</span>
            <span className="curio-knob" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div ref={panel} className="scroll-mt-6">
        <AnimatePresence mode="wait">
          {current && (
            <motion.div key={current.id} className="bench-panel mt-5" {...unroll}>
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-white"><span aria-hidden="true">{current.icon}</span> {current.name}</h3>
                  <p className="mt-1 text-base italic text-lichen/70"><b className="not-italic text-[#7dd3fc]">You could use it for:</b> {current.uses}</p>
                </div>
                <button type="button" onClick={() => setOpen(null)} className="rounded-full border border-white/20 px-4 py-1 font-display text-sm text-lichen/70 hover:bg-white/5">Close the drawer</button>
              </div>
              <Suspense fallback={<p className="py-10 text-center italic text-lichen/60">Opening the drawer…</p>}>
                <current.Demo />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
