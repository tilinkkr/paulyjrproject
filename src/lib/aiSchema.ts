import { z } from 'zod'

/**
 * Wire schema for the AI scene-list helper.
 * Shared by the server (passed to the model as a Structured Output / JSON schema,
 * so the model is constrained to this shape) and by the client (re-validated
 * with safeParse before anything touches app state).
 * Every field is required and string-typed to stay compatible with OpenAI strict mode.
 */
export const AiSceneSchema = z.object({
  sceneNumber: z.string().describe('Scene number exactly as written, e.g. "1", "4A", "12"'),
  description: z
    .string()
    .describe('Short slugline or description, e.g. "INT. COFFEE SHOP". No times.'),
  time: z
    .string()
    .describe('Scheduled time in 24-hour "HH:MM" format, or "" if not given'),
})

export const AiCastSchema = z.object({
  actorName: z.string().describe('Performer / actor name'),
  characterName: z.string().describe('Character name, or "" if not given'),
  callTime: z.string().describe('Individual call time in 24-hour "HH:MM" format, or "" if not given'),
})

export const ParsedSheetSchema = z.object({
  scenes: z.array(AiSceneSchema),
  cast: z.array(AiCastSchema),
})

export type ParsedSheet = z.infer<typeof ParsedSheetSchema>
export type ParsedScene = z.infer<typeof AiSceneSchema>
export type ParsedCast = z.infer<typeof AiCastSchema>

export const AI_SYSTEM_PROMPT = [
  'You extract film/TV call sheet data from messy pasted text.',
  'Return every scene (number, short description/slugline, scheduled time) and every cast member',
  '(actor name, character name, individual call time) you can find.',
  'Convert all times to 24-hour "HH:MM" (e.g. "8:00 AM" -> "08:00", "2:30 PM" -> "14:30").',
  'Use "" for anything missing. Never invent scenes, people or times that are not in the text.',
].join(' ')

export const MAX_INPUT_CHARS = 8000
