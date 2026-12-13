import { z } from 'zod'
import { makeId } from './id'
import type { CallSheet } from './types'

// too long is trimmed, never wiped: a long phone number or address must not vanish on reload
const str = (max: number) => z.string().catch('').transform((s) => s.slice(0, max))
const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$|^$/)
  .catch('')

/** Lenient schema for data coming back from localStorage: bad fields degrade to defaults instead of crashing. */
export const StoredSheetSchema = z.object({
  version: z.literal(1).catch(1),
  productionTitle: str(120),
  shootDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$|^$/)
    .catch(''),
  locationName: str(200),
  locationAddress: str(300),
  crewCall: time,
  lunchBreak: z.boolean().catch(true),
  // added later: older saved sheets and links simply have none
  notes: str(300),
  contactName: str(80),
  contactPhone: str(40),
  hospital: str(200),
  scenes: z
    .array(
      z.object({
        id: z.string().min(1).catch(() => makeId()),
        sceneNumber: str(20),
        description: str(300),
        time,
      }),
    )
    .max(200)
    .catch([]),
  cast: z
    .array(
      z.object({
        id: z.string().min(1).catch(() => makeId()),
        actorName: str(120),
        characterName: str(120),
        callTime: time,
      }),
    )
    .max(200)
    .catch([]),
}) satisfies z.ZodType<CallSheet>

export function parseStoredSheet(raw: unknown): CallSheet | null {
  const result = StoredSheetSchema.safeParse(raw)
  return result.success ? result.data : null
}
