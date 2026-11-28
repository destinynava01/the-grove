import { useState } from 'react'

// The little traveler who walks the Grove. Their look is kept in this browser.
export const SKINS = ['#f6d7b8', '#e8b48f', '#c68a5e', '#8d5a3b', '#5b3a26', '#b9e3c6', '#c4b5fd']
export const CLOAKS = ['#2f6b4f', '#3b5ba5', '#6d28d9', '#b45309', '#9f1239', '#334155', '#0e7490']
export const HATS = [
  { id: 'hood', label: 'Hood' },
  { id: 'wizard', label: 'Wizard hat' },
  { id: 'crown', label: 'Leaf crown' },
  { id: 'mushroom', label: 'Mushroom cap' },
  { id: 'none', label: 'Nothing' },
]
export const LIGHTS = ['#fde68a', '#86efac', '#7dd3fc', '#f0abfc', '#fca5a5']

const KEY = 'grove-traveler'
const DEFAULT = { name: '', skin: SKINS[1], cloak: CLOAKS[0], hat: 'hood', light: LIGHTS[0] }

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    return saved ? { ...DEFAULT, ...saved } : DEFAULT
  } catch {
    return DEFAULT
  }
}

export function useTraveler() {
  const [look, setLook] = useState(load)
  const save = (next) => {
    setLook(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage blocked */ }
  }
  return [look, save]
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
