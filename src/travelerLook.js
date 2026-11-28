import { useEffect, useState } from 'react'
import { cloud } from './cloud'

// The little traveler who walks the Grove. Every part can be swapped. Their look is kept in this browser, and when
// signed in, in your account too (the grove_traveler table), so it's the same on every device.

// Pick-one parts: [id, label]
export const PARTS = {
  body: [['person', 'Regular'], ['small', 'Small'], ['tall', 'Tall'], ['round', 'Round'], ['ghost', 'Ghost']],
  hair: [['shaggy', 'Shaggy'], ['bob', 'Bob'], ['side', 'Side-swept'], ['pixie', 'Pixie'], ['long', 'Long'], ['wavy', 'Wavy'], ['ponytail', 'Ponytail'], ['buns', 'Buns'], ['twintails', 'Twin tails'], ['curly', 'Curly'], ['spiky', 'Spiky'], ['none', 'Bald']],
  horns: [['ram', 'Ram curls'], ['goat', 'Goat'], ['antlers', 'Antlers'], ['none', 'None']],
  ears: [['sheep', 'Sheep'], ['elf', 'Pointed'], ['cat', 'Cat'], ['round', 'Round'], ['none', 'Hidden']],
  eyes: [['sleepy', 'Sleepy'], ['round', 'Round'], ['sparkly', 'Sparkly'], ['closed', 'Happy'], ['wink', 'Wink'], ['cat', 'Cat'], ['sharp', 'Determined']],
  mouth: [['grin', 'Toothy grin'], ['smile', 'Smile'], ['open', 'Open'], ['flat', 'Flat'], ['cat', 'Cat'], ['fang', 'Fang'], ['tongue', 'Tongue out']],
  glasses: [['none', 'None'], ['round', 'Round'], ['square', 'Square'], ['sun', 'Sunglasses']],
  space: [['starcloak', 'Starry cloak'], ['astronaut', 'Astronaut'], ['none', 'My own clothes']],
  top: [['tee', 'T-shirt'], ['longsleeve', 'Long sleeves'], ['hoodie', 'Hoodie'], ['sweater', 'Sweater'], ['jacket', 'Jacket'], ['dress', 'Dress'], ['cloak', 'Cloak'], ['spacesuit', 'Spacesuit']],
  pattern: [['none', 'Plain'], ['stripes', 'Stripes'], ['dots', 'Dots'], ['stars', 'Stars'], ['hearts', 'Hearts'], ['checks', 'Checks']],
  bottom: [['pants', 'Pants'], ['shorts', 'Shorts'], ['skirt', 'Skirt'], ['longskirt', 'Long skirt'], ['overalls', 'Overalls']],
  hat: [['none', 'None'], ['beanie', 'Beanie'], ['beret', 'Beret'], ['bow', 'Bow'], ['flowers', 'Flower crown'], ['crown', 'Leaf crown'], ['tiara', 'Little crown'], ['catears', 'Cat ears'], ['frog', 'Frog hat'], ['witch', 'Witch hat'], ['wizard', 'Wizard hat'], ['mushroom', 'Mushroom cap'], ['headphones', 'Headphones'], ['halo', 'Halo'], ['hood', 'Hood'], ['bubble', 'Space helmet']],
  companion: [['none', 'Nobody'], ['cat', 'Cat'], ['fox', 'Fox'], ['slime', 'Slime'], ['ghost', 'Ghost'], ['frog', 'Frog'], ['dragon', 'Little dragon'], ['fireflies', 'Fireflies']],
  trail: [['none', 'None'], ['sparkles', 'Sparkles'], ['stars', 'Stars'], ['petals', 'Petals'], ['bubbles', 'Bubbles'], ['footprints', 'Footprints']],
  item: [['none', 'Nothing'], ['lantern', 'Lantern'], ['jar', 'Firefly jar'], ['flower', 'Flower'], ['book', 'Spellbook'], ['wand', 'Wand'], ['staff', 'Staff'], ['sword', 'Sword'], ['rod', 'Fishing rod'], ['balloon', 'Balloon']],
}

// Colours: a few suggestions each (any colour can be picked too)
export const COLORS = {
  skin: ['#f6d7b8', '#e8b48f', '#c98a72', '#a8674c', '#6e4430', '#b9e3c6', '#c4b5fd'],
  hairColor: ['#95c95a', '#2b2118', '#6b4426', '#e9c46a', '#f1f1f1', '#f472b6', '#60a5fa'],
  hornColor: ['#d2a482', '#efe4d2', '#6b4a35', '#2a2a2a', '#c4b5fd'],
  eyeColor: ['#3f3f46', '#6b4426', '#2f6b4f', '#2563eb', '#b91c1c', '#a855f7'],
  topColor: ['#f6d9cf', '#f4f1ea', '#2f6b4f', '#3b5ba5', '#6d28d9', '#b45309', '#9f1239', '#334155'],
  bottomColor: ['#3f3a4a', '#3b5ba5', '#5b4636', '#d6c7a1', '#2f6b4f', '#1f2937', '#f9a8d4'],
  shoeColor: ['#2b2420', '#f4f1ea', '#9f1239', '#3b5ba5', '#b45309'],
  patternColor: ['#9f1239', '#f4f1ea', '#fde68a', '#f9a8d4', '#7dd3fc', '#86efac', '#2b2420'],
  companionColor: ['#f59e0b', '#f4f1ea', '#2b2420', '#86efac', '#c4b5fd', '#f9a8d4', '#7dd3fc'],
  hatColor: ['#9f1239', '#6d28d9', '#3b5ba5', '#2f6b4f', '#65a30d', '#f9a8d4', '#2b2420'],
  light: ['#fde68a', '#86efac', '#7dd3fc', '#f0abfc', '#fca5a5'],
}

// Your character: green shaggy hair, sleepy eyes, a toothy grin, blush, a beauty mark and a pink hoodie
export const DEFAULT_LOOK = {
  name: '',
  body: 'person',
  skin: '#c98a72',
  hair: 'shaggy',
  hairColor: '#95c95a',
  horns: 'none',
  hornColor: '#d2a482',
  ears: 'none',
  eyes: 'sleepy',
  eyeColor: '#3f3f46',
  mouth: 'grin',
  blush: true,
  mole: true,
  top: 'hoodie',
  topColor: '#f6d9cf',
  bottom: 'pants',
  bottomColor: '#3f3a4a',
  shoeColor: '#2b2420',
  pattern: 'none',
  patternColor: '#9f1239',
  glasses: 'none',
  freckles: false,
  hatColor: '#9f1239',
  companion: 'none',
  companionColor: '#f59e0b',
  trail: 'none',
  space: 'starcloak',
  hat: 'none',
  item: 'none',
  light: '#fde68a',
}

const KEY = 'grove-traveler-2'

// Fill in anything an older saved look doesn't have
function normalize(saved) {
  if (!saved || typeof saved !== 'object') return DEFAULT_LOOK
    // Looks saved before clothes were split into a top and a bottom
    if (saved.outfitColor && !saved.topColor) saved.topColor = saved.outfitColor
    if (saved.outfit && !saved.top) saved.top = { hoodie: 'hoodie', cloak: 'cloak', robe: 'dress' }[saved.outfit] ?? 'hoodie'
  if (saved.hair === 'short') saved.hair = 'pixie'
  return { ...DEFAULT_LOOK, ...saved }
}

function readLocal() {
  try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')) } catch { return DEFAULT_LOOK }
}
function writeLocal(look) {
  try { localStorage.setItem(KEY, JSON.stringify(look)) } catch { /* storage blocked */ }
}

// The traveler's look. Signed in, it comes from (and saves to) your account; the first time, what this browser has is
// copied up. If the account table isn't there yet, it quietly stays in this browser.
export function useTraveler(session) {
  const [look, setLook] = useState(readLocal)
  const userId = session?.user?.id
  useEffect(() => {
    if (!cloud || !userId) return
    let gone = false
    cloud.from('grove_traveler').select('look').eq('user_id', userId).maybeSingle().then(({ data, error }) => {
      if (gone || error) return
      if (data?.look) {
        const next = normalize(data.look)
        setLook(next)
        writeLocal(next)
      } else {
        cloud.from('grove_traveler').upsert({ user_id: userId, look: readLocal() }).then(() => {})
      }
    })
    return () => { gone = true }
  }, [userId])
  const save = (next) => {
    setLook(next)
    writeLocal(next)
    if (cloud && userId) {
      cloud.from('grove_traveler').upsert({ user_id: userId, look: next, updated_at: new Date().toISOString() }).then(({ error }) => {
        if (error) console.warn('The Grove could not save your traveler to your account:', error.message)
      })
    }
  }
  return [look, save, Boolean(cloud && userId)]
}

// What the traveler wears down the Starfall Well
export function starfallLook(look) {
  if (look.space === 'astronaut') return { ...look, top: 'spacesuit', topColor: '#eceff4', pattern: 'none', bottom: 'pants', bottomColor: '#d4d8e0', shoeColor: '#6b7280', hat: 'bubble' }
  if (look.space === 'starcloak') return { ...look, top: 'cloak', topColor: '#1e1b4b', pattern: 'stars', patternColor: '#fde68a', hat: 'bubble' }
  return look
}

// A random traveler, for "Surprise me"
export function randomLook(name = '') {
  const pick = (list) => list[Math.floor(Math.random() * list.length)]
  const look = { ...DEFAULT_LOOK, name }
  for (const [k, list] of Object.entries(PARTS)) look[k] = pick(list)[0]
  for (const [k, list] of Object.entries(COLORS)) look[k] = pick(list)
  look.blush = Math.random() < 0.6
  look.mole = Math.random() < 0.3
  look.freckles = Math.random() < 0.3
  if (Math.random() < 0.5) look.pattern = 'none'
  if (Math.random() < 0.6) look.glasses = 'none'
  return look
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
