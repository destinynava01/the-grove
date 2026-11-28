import Forest from './Forest'
import { AREAS, PROJECTS, STATUS } from './projects'

// The Grove: the home page for my own projects. Three areas of the forest, each holding rune stones (projects).
export default function App() {
  return (
    <>
      <Forest />
      <main className="relative mx-auto max-w-6xl px-4 pb-32 sm:px-8">
        <Hero />
        <nav className="rise mx-auto mt-4 flex max-w-xl flex-wrap justify-center gap-3" style={{ animationDelay: '0.5s' }} aria-label="Areas of the Grove">
          {AREAS.map((a) => (
            <a key={a.id} href={`#${a.id}`} className="rounded-full border border-moss/25 bg-night/40 px-4 py-1.5 font-display text-sm tracking-wide text-lichen backdrop-blur-sm transition hover:border-moss/60 hover:text-white">
              <span className="rune mr-1.5" style={{ color: a.glow }}>{a.rune}</span>{a.title.replace('The ', '')}
            </a>
          ))}
        </nav>
        {AREAS.map((a, i) => <Area key={a.id} area={a} delay={0.7 + i * 0.15} />)}
        <footer className="mt-28 text-center font-display text-xs tracking-[0.35em] text-moss/50">
          ᚷ · THE GROVE · ᚷ
        </footer>
      </main>
    </>
  )
}

function Hero() {
  return (
    <header className="flex min-h-[78vh] flex-col items-center justify-center text-center">
      <p className="rise font-display text-xs tracking-[0.6em] text-moss/80 sm:text-sm">ENTER QUIETLY</p>
      <h1 className="rise glow-title mt-4 text-[13vw] leading-none sm:text-8xl" style={{ animationDelay: '0.15s' }}>The Grove</h1>
      <p className="rise mt-6 max-w-xl text-xl italic text-lichen/85 sm:text-2xl" style={{ animationDelay: '0.3s' }}>
        A hidden clearing for the things I make: experiments, memories turned into games, and the games I always wanted to build.
      </p>
      <a href="#workshop" className="rise group mt-12 flex flex-col items-center gap-2 text-moss/70 transition hover:text-moss" style={{ animationDelay: '0.45s' }} aria-label="Walk into the forest">
        <span className="font-display text-xs tracking-[0.4em]">WALK IN</span>
        <svg width="22" height="34" viewBox="0 0 22 34" className="animate-bounce" aria-hidden="true"><path d="M11 2 L11 30 M3 22 L11 31 L19 22" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
      </a>
    </header>
  )
}

function Area({ area, delay }) {
  const items = PROJECTS.filter((p) => p.area === area.id)
  return (
    <section id={area.id} className="rise mt-24 scroll-mt-10" style={{ animationDelay: `${delay}s` }}>
      <div className="flex items-end gap-4 border-b border-moss/15 pb-3">
        <span className="rune text-5xl leading-none" style={{ color: area.glow, textShadow: `0 0 18px ${area.glow}` }} aria-hidden="true">{area.rune}</span>
        <div>
          <h2 className="font-display text-3xl font-bold tracking-wide text-white sm:text-4xl">{area.title}</h2>
          <p className="text-lg italic text-lichen/70">{area.subtitle}</p>
        </div>
        <span className="ml-auto font-display text-xs tracking-[0.3em] text-moss/60">{items.length ? `${items.length} ${items.length === 1 ? 'STONE' : 'STONES'}` : 'UNTOUCHED'}</span>
      </div>
      <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => <Stone key={p.name} project={p} glow={area.glow} />)}
        {items.length < 3 && Array.from({ length: items.length ? 1 : 3 - items.length }, (_, i) => <Seed key={i} glow={area.glow} first={items.length === 0 && i === 0} />)}
      </div>
    </section>
  )
}

function Stone({ project, glow }) {
  const status = STATUS[project.status] ?? STATUS.seed
  const Tag = project.url ? 'a' : 'div'
  return (
    <Tag className="stone flex min-h-64 flex-col items-center px-7 pb-8 pt-12 text-center" style={{ '--glow': glow }}
      {...(project.url ? { href: project.url, target: '_blank', rel: 'noreferrer' } : {})}>
      <span className="carved rune text-6xl leading-none" aria-hidden="true">{project.rune ?? 'ᛟ'}</span>
      <h3 className="mt-5 font-display text-2xl font-bold tracking-wide text-white">{project.name}</h3>
      <p className="mt-2 text-lg leading-snug text-lichen/80">{project.blurb}</p>
      <span className="mt-auto pt-5 font-display text-xs tracking-[0.3em]" style={{ color: glow }}>
        {status.label.toUpperCase()} · <span className="text-lichen/60">{status.note}</span>
      </span>
    </Tag>
  )
}

function Seed({ glow, first }) {
  return (
    <div className="seed-spot flex min-h-64 flex-col items-center justify-end px-7 pb-8 text-center">
      <svg className="sway" width="40" height="54" viewBox="0 0 40 54" aria-hidden="true">
        <path d="M20 54 C20 40 20 30 20 22" stroke="#4ade80" strokeOpacity="0.7" strokeWidth="2" fill="none" />
        <path d="M20 30 C10 28 6 20 8 12 C16 14 20 22 20 30 Z" fill="#4ade80" fillOpacity="0.45" />
        <path d="M20 24 C28 22 33 15 32 8 C24 9 20 16 20 24 Z" fill="#86efac" fillOpacity="0.5" />
        <circle cx="20" cy="6" r="2.4" fill={glow} style={{ filter: `drop-shadow(0 0 6px ${glow})` }} />
      </svg>
      <p className="mt-4 font-display text-sm tracking-[0.25em] text-moss/60">{first ? 'A SEED NOT YET PLANTED' : 'ROOM TO GROW'}</p>
    </div>
  )
}
