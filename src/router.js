import { useEffect, useState } from 'react'

// A tiny hash router: #/ is the clearing, #/workshop, #/memories, #/wishes and #/journal are the places in it
const read = () => window.location.hash.replace(/^#\/?/, '').split('?')[0]

export function useRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => { setRoute(read()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export const go = (path) => { window.location.hash = `/${path}` }
