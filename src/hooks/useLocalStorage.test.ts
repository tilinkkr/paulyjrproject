import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLocalStorage } from './useLocalStorage'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useLocalStorage', () => {
  it('returns the initial value when nothing is stored', () => {
    const { result } = renderHook(() => useLocalStorage('k', { n: 1 }))
    expect(result.current[0]).toEqual({ n: 1 })
  })

  it('reads an existing JSON value from localStorage', () => {
    window.localStorage.setItem('k', JSON.stringify({ n: 42 }))
    const { result } = renderHook(() => useLocalStorage('k', { n: 1 }))
    expect(result.current[0]).toEqual({ n: 42 })
  })

  it('writes updates (including functional updates) to localStorage as JSON', () => {
    const { result } = renderHook(() => useLocalStorage('count', 0))
    act(() => result.current[1](5))
    act(() => result.current[1]((n) => n + 1))
    expect(result.current[0]).toBe(6)
    expect(window.localStorage.getItem('count')).toBe('6')
  })

  it('falls back to the initial value when stored JSON is corrupt', () => {
    window.localStorage.setItem('k', '{not json')
    const { result } = renderHook(() => useLocalStorage('k', 'fallback'))
    expect(result.current[0]).toBe('fallback')
  })

  it('uses the deserializer to reject invalid stored shapes', () => {
    window.localStorage.setItem('k', JSON.stringify({ wrong: true }))
    const { result } = renderHook(() =>
      useLocalStorage<{ n: number }>('k', { n: 1 }, {
        deserialize: (raw) =>
          raw && typeof raw === 'object' && typeof (raw as { n?: unknown }).n === 'number' ? (raw as { n: number }) : null,
      }),
    )
    expect(result.current[0]).toEqual({ n: 1 })
  })

  it('does not crash when setItem throws (quota exceeded) and keeps the value in memory', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    const { result } = renderHook(() => useLocalStorage('k', 'a'))
    expect(() => act(() => result.current[1]('b'))).not.toThrow()
    expect(result.current[0]).toBe('b')
    expect(result.current[2].error?.name).toBe('QuotaExceededError')
  })

  it('does not crash when getItem throws (storage blocked)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    const { result } = renderHook(() => useLocalStorage('k', 'safe'))
    expect(result.current[0]).toBe('safe')
  })

  it('skipInitialRead ignores stored data but persists the initial value', () => {
    window.localStorage.setItem('k', JSON.stringify('old'))
    const { result } = renderHook(() => useLocalStorage('k', 'shared', { skipInitialRead: true }))
    expect(result.current[0]).toBe('shared')
    expect(window.localStorage.getItem('k')).toBe('"shared"')
  })

  it('remove() deletes the key', () => {
    const { result } = renderHook(() => useLocalStorage('k', 1))
    act(() => result.current[1](2))
    act(() => result.current[2].remove())
    expect(window.localStorage.getItem('k')).toBeNull()
  })
})
