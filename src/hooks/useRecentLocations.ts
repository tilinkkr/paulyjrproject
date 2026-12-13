import { useCallback } from 'react'
import { useLocalStorage } from './useLocalStorage'

export interface SavedLocation {
  name: string
  address: string
}

const KEY = 'tiny-call-sheet:locations'
const MAX = 6

const parse = (raw: unknown): SavedLocation[] | null =>
  Array.isArray(raw)
    ? raw
        .filter((x): x is SavedLocation => x && typeof x.name === 'string' && typeof x.address === 'string')
        .slice(0, MAX)
    : null

/** Locations used before, newest first, so a repeat location is one tap. */
export function useRecentLocations() {
  const [list, setList] = useLocalStorage<SavedLocation[]>(KEY, [], { deserialize: parse })
  const remember = useCallback(
    (loc: SavedLocation) => {
      const name = loc.name.trim()
      if (!name) return
      setList((prev) => [{ name, address: loc.address.trim() }, ...prev.filter((p) => p.name.toLowerCase() !== name.toLowerCase())].slice(0, MAX))
    },
    [setList],
  )
  return { recent: list, remember }
}
