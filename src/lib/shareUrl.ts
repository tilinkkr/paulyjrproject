import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { makeId } from './id'
import { parseStoredSheet } from './sheetSchema'
import type { CallSheet } from './types'

export const SHARE_PARAM = 'sheet'

/**
 * Compact tuple form keeps share links short:
 * { v, t, d, ln, la, c, s: [[sceneNumber, description, time]], k: [[actor, character, callTime]] }
 */
interface CompactSheet {
  v: 1
  t: string
  d: string
  ln: string
  la: string
  c: string
  /** lunch marker: 0 = off (omitted when on) */
  l?: 0
  /** optional set info, omitted when empty: notes, AD name, AD phone, hospital */
  n?: string
  an?: string
  ap?: string
  h?: string
  s: [string, string, string][]
  k: [string, string, string][]
}

export function encodeSheet(sheet: CallSheet): string {
  const compact: CompactSheet = {
    v: 1,
    t: sheet.productionTitle,
    d: sheet.shootDate,
    ln: sheet.locationName,
    la: sheet.locationAddress,
    c: sheet.crewCall,
    ...(sheet.lunchBreak ? {} : { l: 0 as const }),
    ...(sheet.notes ? { n: sheet.notes } : {}),
    ...(sheet.contactName ? { an: sheet.contactName } : {}),
    ...(sheet.contactPhone ? { ap: sheet.contactPhone } : {}),
    ...(sheet.hospital ? { h: sheet.hospital } : {}),
    s: sheet.scenes.map((s) => [s.sceneNumber, s.description, s.time]),
    k: sheet.cast.map((c) => [c.actorName, c.characterName, c.callTime]),
  }
  return compressToEncodedURIComponent(JSON.stringify(compact))
}

const tuple = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : '')) : []

/** Returns null for anything malformed: a bad link must never crash the app. */
export function decodeSheet(encoded: string): CallSheet | null {
  try {
    const json = decompressFromEncodedURIComponent(encoded)
    if (!json) return null
    const c = JSON.parse(json) as Partial<CompactSheet> | null
    if (!c || typeof c !== 'object' || c.v !== 1) return null
    const rows = (v: unknown) => (Array.isArray(v) ? v.map(tuple) : [])
    // Re-validate through the same lenient schema used for localStorage.
    return parseStoredSheet({
      version: 1,
      productionTitle: c.t,
      shootDate: c.d,
      locationName: c.ln,
      locationAddress: c.la,
      crewCall: c.c,
      lunchBreak: c.l !== 0,
      notes: c.n,
      contactName: c.an,
      contactPhone: c.ap,
      hospital: c.h,
      scenes: rows(c.s).map(([sceneNumber, description, time]) => ({
        id: makeId(),
        sceneNumber,
        description,
        time,
      })),
      cast: rows(c.k).map(([actorName, characterName, callTime]) => ({
        id: makeId(),
        actorName,
        characterName,
        callTime,
      })),
    })
  } catch {
    return null
  }
}

export function buildShareUrl(sheet: CallSheet, location: Pick<Location, 'origin' | 'pathname'> = window.location): string {
  const params = new URLSearchParams({ [SHARE_PARAM]: encodeSheet(sheet) })
  return `${location.origin}${location.pathname}?${params.toString()}`
}

export function readSheetFromSearch(search: string): CallSheet | null {
  const encoded = new URLSearchParams(search).get(SHARE_PARAM)
  return encoded ? decodeSheet(encoded) : null
}
