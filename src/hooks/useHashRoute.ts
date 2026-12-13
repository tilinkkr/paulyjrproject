import { useCallback, useEffect, useState } from 'react'

export type Route = 'home' | 'studio'

const read = (): Route => (window.location.hash.replace(/^#\/?/, '') === 'studio' ? 'studio' : 'home')

/** Two screens, kept in the URL hash so the browser Back button returns to the home section. */
export function useHashRoute(initial?: Route): [Route, (next: Route) => void] {
  const [route, setRoute] = useState<Route>(() => {
    if (initial && initial !== read()) {
      try {
        window.history.replaceState(window.history.state, '', initial === 'studio' ? '#studio' : window.location.pathname + window.location.search)
      } catch {
        /* non-fatal */
      }
      return initial
    }
    return read()
  })

  useEffect(() => {
    const onHash = () => setRoute(read())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback((next: Route) => {
    if (next === read()) return setRoute(next)
    if (next === 'studio') window.location.hash = 'studio'
    else window.history.pushState(window.history.state, '', window.location.pathname + window.location.search)
    setRoute(next)
    window.scrollTo(0, 0)
  }, [])

  return [route, go]
}
