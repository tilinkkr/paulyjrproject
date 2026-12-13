import { useCallback } from 'react'
import { makeId } from '../lib/id'
import { parseStoredSheet } from '../lib/sheetSchema'
import { EMPTY_SHEET, type CallSheet, type CastMember, type Scene, type SheetHeader } from '../lib/types'
import type { ParsedSheet } from '../lib/aiSchema'
import { useLocalStorage, type StorageStatus } from './useLocalStorage'

export const STORAGE_KEY = 'tiny-call-sheet:v1'

export type CallSheetAction =
  | { type: 'updateHeader'; patch: Partial<SheetHeader> }
  | { type: 'addScene'; scene: Scene }
  | { type: 'updateScene'; id: string; patch: Partial<Omit<Scene, 'id'>> }
  | { type: 'removeScene'; id: string }
  | { type: 'addCast'; member: CastMember }
  | { type: 'updateCast'; id: string; patch: Partial<Omit<CastMember, 'id'>> }
  | { type: 'removeCast'; id: string }
  | { type: 'importParsed'; parsed: ParsedSheet }
  | { type: 'load'; sheet: CallSheet }
  | { type: 'reset' }

export function callSheetReducer(state: CallSheet, action: CallSheetAction): CallSheet {
  switch (action.type) {
    case 'updateHeader':
      return { ...state, ...action.patch }
    case 'addScene':
      return { ...state, scenes: [...state.scenes, action.scene] }
    case 'updateScene':
      return {
        ...state,
        scenes: state.scenes.map((s) => (s.id === action.id ? { ...s, ...action.patch } : s)),
      }
    case 'removeScene':
      return { ...state, scenes: state.scenes.filter((s) => s.id !== action.id) }
    case 'addCast':
      return { ...state, cast: [...state.cast, action.member] }
    case 'updateCast':
      return {
        ...state,
        cast: state.cast.map((c) => (c.id === action.id ? { ...c, ...action.patch } : c)),
      }
    case 'removeCast':
      return { ...state, cast: state.cast.filter((c) => c.id !== action.id) }
    case 'importParsed':
      return {
        ...state,
        scenes: [...state.scenes, ...action.parsed.scenes.map((s) => ({ ...s, id: makeId() }))],
        cast: [...state.cast, ...action.parsed.cast.map((c) => ({ ...c, id: makeId() }))],
      }
    case 'load':
      return action.sheet
    case 'reset':
      return EMPTY_SHEET
  }
}

/**
 * The whole app state: a reducer whose state lives in localStorage.
 * Pass `override` (e.g. a sheet decoded from a share link) to start from it instead of storage.
 */
export function useCallSheet(override?: CallSheet | null): [
  CallSheet,
  (action: CallSheetAction) => void,
  StorageStatus,
] {
  const [sheet, setSheet, status] = useLocalStorage<CallSheet>(STORAGE_KEY, override ?? EMPTY_SHEET, {
    deserialize: parseStoredSheet,
    skipInitialRead: Boolean(override),
  })
  const dispatch = useCallback(
    (action: CallSheetAction) => setSheet((prev) => callSheetReducer(prev, action)),
    [setSheet],
  )
  return [sheet, dispatch, status]
}
