import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

// A tiny hash router: #/ is the clearing, #/workshop, #/memories, #/wishes and #/journal are the places in it
const read = () => window.location.hash.replace(/^#\/?/, '').split('?')[0]

export function useRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => {
      const update = () => { flushSync(() => setRoute(read())); window.scrollTo({ top: 0 }) }
      const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (document.startViewTransition && !calm) document.startViewTransition(update)
      else update()
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

// How the traveler arrives at the next place (say, 'fall' down a well). Read once by the page they land on.
let entrance = null
export const go = (path, how = null) => { entrance = how; window.location.hash = `/${path}` }
export const peekEntrance = () => entrance
export const clearEntrance = () => { entrance = null }
