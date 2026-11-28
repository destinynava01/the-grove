// The Grove reacts to you: one pointer listener for the whole site.
//   --cx / --cy   where the pointer is (px), for the soft light that follows it through the forest
//   --mx / --my   the pointer from -1 to 1 across the screen, for the forest's parallax
//   [data-tilt]   anything marked with this leans toward the pointer in 3D (sets --rx / --ry on it)
import { reducedMotion } from './travelerLook'

export function installAmbient() {
  if (typeof window === 'undefined' || reducedMotion()) return
  const root = document.documentElement
  let frame = 0
  let last = null
  let tilted = null

  const apply = () => {
    frame = 0
    if (!last) return
    const { x, y, target } = last
    root.style.setProperty('--cx', `${x}px`)
    root.style.setProperty('--cy', `${y}px`)
    root.style.setProperty('--mx', ((x / window.innerWidth) * 2 - 1).toFixed(3))
    root.style.setProperty('--my', ((y / window.innerHeight) * 2 - 1).toFixed(3))
    const el = target instanceof Element ? target.closest('[data-tilt]') : null
    if (tilted && tilted !== el) { tilted.style.removeProperty('--rx'); tilted.style.removeProperty('--ry') }
    tilted = el
    if (el) {
      const r = el.getBoundingClientRect()
      const px = (x - r.left) / r.width - 0.5
      const py = (y - r.top) / r.height - 0.5
      el.style.setProperty('--rx', `${(-py * 7).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(px * 9).toFixed(2)}deg`)
    }
  }
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    last = { x: e.clientX, y: e.clientY, target: e.target }
    if (!frame) frame = requestAnimationFrame(apply)
  }, { passive: true })
  document.addEventListener('pointerleave', () => {
    if (tilted) { tilted.style.removeProperty('--rx'); tilted.style.removeProperty('--ry'); tilted = null }
  })
}
