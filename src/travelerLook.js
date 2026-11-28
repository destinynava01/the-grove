import { useState } from 'react'

// The little traveler who walks the Grove. Every part can be swapped; their look is kept in this browser.

// Pick-one parts: [id, label]
export const PARTS = {
  body: [['person', 'Regular'], ['small', 'Small'], ['tall', 'Tall'], ['round', 'Round'], ['ghost', 'Ghost']],
  hair: [['shaggy', 'Shaggy'], ['short', 'Short'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['none', 'None']],
  horns: [['ram', 'Ram curls'], ['goat', 'Goat'], ['antlers', 'Antlers'], ['none', 'None']],
  ears: [['sheep', 'Sheep'], ['elf', 'Pointed'], ['cat', 'Cat'], ['round', 'Round'], ['none', 'Hidden']],
  eyes: [['sleepy', 'Sleepy'], ['round', 'Round'], ['sparkly', 'Sparkly'], ['closed', 'Happy']],
  mouth: [['grin', 'Toothy grin'], ['smile', 'Smile'], ['open', 'Open'], ['flat', 'Flat']],
  outfit: [['hoodie', 'Hoodie'], ['cloak', 'Cloak'], ['robe', 'Robe']],
  hat: [['none', 'None'], ['hood', 'Hood'], ['wizard', 'Wizard hat'], ['crown', 'Leaf crown'], ['mushroom', 'Mushroom cap']],
  item: [['none', 'Nothing'], ['lantern', 'Lantern']],
}

// Colours: a few suggestions each (any colour can be picked too)
export const COLORS = {
  skin: ['#f6d7b8', '#e8b48f', '#c98a72', '#a8674c', '#6e4430', '#b9e3c6', '#c4b5fd'],
  hairColor: ['#95c95a', '#2b2118', '#6b4426', '#e9c46a', '#f1f1f1', '#f472b6', '#60a5fa'],
  hornColor: ['#d2a482', '#efe4d2', '#6b4a35', '#2a2a2a', '#c4b5fd'],
  eyeColor: ['#3f3f46', '#6b4426', '#2f6b4f', '#2563eb', '#b91c1c', '#a855f7'],
  outfitColor: ['#f6d9cf', '#2f6b4f', '#3b5ba5', '#6d28d9', '#b45309', '#9f1239', '#334155'],
  light: ['#fde68a', '#86efac', '#7dd3fc', '#f0abfc', '#fca5a5'],
}

// Your character: green shaggy hair, ram horns, sheep ears, sleepy eyes, a toothy grin and a pink hoodie
export const DEFAULT_LOOK = {
  name: '',
  body: 'person',
  skin: '#c98a72',
  hair: 'shaggy',
  hairColor: '#95c95a',
  horns: 'ram',
  hornColor: '#d2a482',
  ears: 'sheep',
  eyes: 'sleepy',
  eyeColor: '#3f3f46',
  mouth: 'grin',
  blush: true,
  mole: true,
  outfit: 'hoodie',
  outfitColor: '#f6d9cf',
  hat: 'none',
  item: 'none',
  light: '#fde68a',
}

const KEY = 'grove-traveler-2'

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    return saved ? { ...DEFAULT_LOOK, ...saved } : DEFAULT_LOOK
  } catch {
    return DEFAULT_LOOK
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

// A random traveler, for "Surprise me"
export function randomLook(name = '') {
  const pick = (list) => list[Math.floor(Math.random() * list.length)]
  const look = { ...DEFAULT_LOOK, name }
  for (const [k, list] of Object.entries(PARTS)) look[k] = pick(list)[0]
  for (const [k, list] of Object.entries(COLORS)) look[k] = pick(list)
  look.blush = Math.random() < 0.6
  look.mole = Math.random() < 0.3
  return look
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
