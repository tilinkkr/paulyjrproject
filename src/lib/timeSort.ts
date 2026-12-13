import type { CastMember, Scene } from './types'

const HHMM = /^([01]?\d|2[0-3]):([0-5]\d)$/

/** "07:30" -> 450. Returns null for empty or invalid input. */
export function timeToMinutes(time: string | null | undefined): number | null {
  if (!time) return null
  const m = HHMM.exec(time.trim())
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

/**
 * Normalise loose human / model time strings to 24-hour "HH:MM".
 * Accepts "8:00 AM", "8am", "08:00", "0800", "20:15", "12 p.m.", "noon".
 * Returns "" when the input can't be understood.
 */
export function normalizeTime(input: string | null | undefined): string {
  if (!input) return ''
  const s = input.trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ')
  if (!s) return ''
  if (s === 'noon') return '12:00'
  if (s === 'midnight') return '00:00'
  const m = /^(\d{1,2})(?::?(\d{2}))?\s*(am|pm|a|p)?$/.exec(s)
  if (!m) return ''
  let hours = Number(m[1])
  const minutes = m[2] ? Number(m[2]) : 0
  const meridiem = m[3]?.[0]
  if (minutes > 59) return ''
  if (meridiem) {
    if (hours < 1 || hours > 12) return ''
    if (meridiem === 'a' && hours === 12) hours = 0
    if (meridiem === 'p' && hours !== 12) hours += 12
  } else if (hours > 23) {
    return ''
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/** "07:30" -> "7:30 AM". Empty/invalid -> fallback. */
export function formatTime(time: string | null | undefined, fallback = 'TBD'): string {
  const mins = timeToMinutes(time)
  if (mins === null) return fallback
  const h24 = Math.floor(mins / 60)
  const mm = String(mins % 60).padStart(2, '0')
  const suffix = h24 < 12 ? 'AM' : 'PM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${mm} ${suffix}`
}

/** Anything this long before crew call belongs to the next day (a night shoot running past midnight). */
export const NEXT_DAY_BEFORE_CALL = 4 * 60

/**
 * Minutes into the shoot day. With a crew call as the anchor, a time more than 4 hours before it
 * counts as after midnight: crew call 18:00 puts 01:30 after 23:00, while an early 05:30 makeup
 * call on a 06:30 day still comes first. Null for empty or invalid times.
 */
export function shootMinutes(time: string | null | undefined, anchor?: string): number | null {
  const m = timeToMinutes(time)
  if (m === null) return null
  const a = timeToMinutes(anchor)
  return a !== null && m < a - NEXT_DAY_BEFORE_CALL ? m + 1440 : m
}

/** True when a time falls after midnight on the shoot day (shown as "next day"). */
export function isNextDay(time: string, anchor: string): boolean {
  const m = shootMinutes(time, anchor)
  return m !== null && m >= 1440
}

/** Ascending by time; empty/invalid times always sort last. Pass the crew call to sort night shoots. */
export function compareTimes(a: string, b: string, anchor?: string): number {
  const ma = shootMinutes(a, anchor)
  const mb = shootMinutes(b, anchor)
  if (ma === null && mb === null) return 0
  if (ma === null) return 1
  if (mb === null) return -1
  return ma - mb
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** Chronological scene strip. Ties (and unscheduled scenes) fall back to natural scene order: 2 < 4A < 10. */
export function sortScenes<T extends Pick<Scene, 'time' | 'sceneNumber'>>(scenes: readonly T[], anchor?: string): T[] {
  return [...scenes].sort(
    (a, b) => compareTimes(a.time, b.time, anchor) || collator.compare(a.sceneNumber, b.sceneNumber),
  )
}

/** Cast by call time; ties (and missing calls) fall back to actor name. */
export function sortCast<T extends Pick<CastMember, 'callTime' | 'actorName'>>(cast: readonly T[], anchor?: string): T[] {
  return [...cast].sort(
    (a, b) => compareTimes(a.callTime, b.callTime, anchor) || collator.compare(a.actorName, b.actorName),
  )
}
