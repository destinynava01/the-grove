import { STATUS } from './projects'

// A project's rune stone, and an empty spot where one could grow
export function Stone({ project, glow }) {
  const status = STATUS[project.status] ?? STATUS.seed
  const Tag = project.url ? 'a' : 'div'
  return (
    <Tag data-tilt className="stone flex min-h-64 flex-col items-center px-7 pb-8 pt-12 text-center" style={{ '--glow': glow }}
      {...(project.url ? (project.url.startsWith('#') ? { href: project.url } : { href: project.url, target: '_blank', rel: 'noreferrer' }) : {})}>
      <span className="carved rune text-6xl leading-none" aria-hidden="true">{project.rune ?? 'ᛟ'}</span>
      <h3 className="mt-5 font-display text-2xl font-bold tracking-wide text-white">{project.name}</h3>
      <p className="mt-2 text-lg leading-snug text-lichen/80">{project.blurb}</p>
      <span className="mt-auto pt-5 font-display text-xs tracking-[0.3em]" style={{ color: glow }}>
        {status.label.toUpperCase()} · <span className="text-lichen/60">{status.note}</span>
      </span>
    </Tag>
  )
}

export function Seed({ glow, first }) {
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
