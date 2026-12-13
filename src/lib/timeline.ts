import { compareTimes, sortCast, sortScenes, timeToMinutes } from './timeSort'
import type { CallSheet } from './types'

export const LUNCH_AFTER_MINUTES = 6 * 60

/** "06:30" + 360 -> "12:30" (wraps past midnight). "" for an empty/invalid start. */
export function addMinutes(time: string, minutes: number): string {
  const m = timeToMinutes(time)
  if (m === null) return ''
  const total = (((m + minutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** The suggested lunch time, or "" when it's switched off or there's no crew call yet. */
export function lunchTime(sheet: Pick<CallSheet, 'crewCall' | 'lunchBreak'>): string {
  return sheet.lunchBreak ? addMinutes(sheet.crewCall, LUNCH_AFTER_MINUTES) : ''
}

export type TimelineItem =
  | { kind: 'crew'; key: string; time: string }
  | { kind: 'lunch'; key: string; time: string }
  | { kind: 'scene'; key: string; time: string; id: string; sceneNumber: string; description: string }
  | { kind: 'cast'; key: string; time: string; id: string; actorName: string; characterName: string }

const ORDER: Record<TimelineItem['kind'], number> = { crew: 0, cast: 1, scene: 2, lunch: 3 }

/**
 * One chronological list for phones: crew call, cast calls, scenes and lunch, interleaved by time.
 * At the same minute: crew call, then cast calls, then scenes, then lunch. Untimed items go last.
 */
export function buildTimeline(sheet: CallSheet): TimelineItem[] {
  const items: TimelineItem[] = []
  if (sheet.crewCall) items.push({ kind: 'crew', key: 'crew', time: sheet.crewCall })
  const lunch = lunchTime(sheet)
  if (lunch) items.push({ kind: 'lunch', key: 'lunch', time: lunch })
  for (const c of sortCast(sheet.cast, sheet.crewCall)) {
    items.push({ kind: 'cast', key: `cast-${c.id}`, time: c.callTime, id: c.id, actorName: c.actorName, characterName: c.characterName })
  }
  for (const s of sortScenes(sheet.scenes, sheet.crewCall)) {
    items.push({ kind: 'scene', key: `scene-${s.id}`, time: s.time, id: s.id, sceneNumber: s.sceneNumber, description: s.description })
  }
  // Array.prototype.sort is stable, so the per-kind order from sortCast/sortScenes is kept on ties.
  return items.sort((a, b) => compareTimes(a.time, b.time, sheet.crewCall) || ORDER[a.kind] - ORDER[b.kind])
}
