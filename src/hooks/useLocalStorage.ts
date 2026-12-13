import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react'

export interface UseLocalStorageOptions<T> {
  /** Validate / migrate whatever is in storage. Return null to reject it and use the initial value. */
  deserialize?: (raw: unknown) => T | null
  /** Ignore what's stored and start from `initialValue` (e.g. a shared link should win). It is still persisted. */
  skipInitialRead?: boolean
}

export interface StorageStatus {
  /** Last read/write error, if storage is blocked, full or corrupted. The app keeps working in memory. */
  error: Error | null
  remove: () => void
}

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    // Accessing localStorage itself can throw (Safari private mode, sandboxed iframes, blocked cookies).
    return null
  }
}

/** DOMException (e.g. QuotaExceededError) isn't always an Error subclass, so keep anything error-shaped. */
function toError(err: unknown): Error {
  if (err instanceof Error) return err
  if (err && typeof err === 'object' && 'name' in err && 'message' in err) return err as Error
  return new Error(String(err))
}

function resolveInitial<T>(initial: T | (() => T)): T {
  return typeof initial === 'function' ? (initial as () => T)() : initial
}

/**
 * useState that persists to localStorage as JSON.
 * Every storage touch is wrapped in try/catch so quota errors, disabled storage
 * or corrupt JSON never crash the app: it just falls back to in-memory state.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T | (() => T),
  options: UseLocalStorageOptions<T> = {},
): [T, (value: SetStateAction<T>) => void, StorageStatus] {
  const { deserialize, skipInitialRead = false } = options
  const [error, setError] = useState<Error | null>(null)

  // Lazy initialiser: storage is read once, on mount.
  const [value, setValue] = useState<T>((): T => {
    const fallbackValue = resolveInitial(initialValue)
    if (skipInitialRead) return fallbackValue
    try {
      const raw = getStorage()?.getItem(key)
      if (raw == null) return fallbackValue
      const parsed: unknown = JSON.parse(raw)
      if (!deserialize) return parsed as T
      return deserialize(parsed) ?? fallbackValue
    } catch {
      return fallbackValue
    }
  })
  const firstWrite = useRef(true)

  useEffect(() => {
    // Don't rewrite an untouched value we just read back, unless it came from elsewhere (skipInitialRead).
    if (firstWrite.current && !skipInitialRead) {
      firstWrite.current = false
      return
    }
    firstWrite.current = false
    try {
      const storage = getStorage()
      if (!storage) throw new Error('localStorage is unavailable')
      storage.setItem(key, JSON.stringify(value))
      setError(null)
    } catch (err) {
      setError(toError(err))
    }
  }, [key, value, skipInitialRead])

  // Keep multiple open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || e.storageArea !== getStorage()) return
      try {
        if (e.newValue == null) return
        const parsed: unknown = JSON.parse(e.newValue)
        const next = deserialize ? deserialize(parsed) : (parsed as T)
        if (next != null) setValue(next)
      } catch {
        /* ignore corrupt updates from other tabs */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, deserialize])

  const remove = useCallback(() => {
    try {
      getStorage()?.removeItem(key)
    } catch (err) {
      setError(toError(err))
    }
  }, [key])

  return [value, setValue, { error, remove }]
}
