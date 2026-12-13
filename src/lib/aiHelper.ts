import { MAX_INPUT_CHARS, ParsedSheetSchema, type ParsedSheet } from './aiSchema'
import { mockParseSceneList } from './mockParser'
import { normalizeTime } from './timeSort'

export const AI_ENDPOINT = '/api/parse-scenes'

export type ParseSource = 'ai' | 'mock'

export interface ParseOutcome {
  data: ParsedSheet
  source: ParseSource
  /** Human-readable reason when we fell back to the local parser */
  notice?: string
}

/** Trim, clamp and normalise times so whatever comes back is safe to drop into state. */
export function normalizeParsed(data: ParsedSheet): ParsedSheet {
  const clean = (s: string, max: number) => s.trim().slice(0, max)
  return {
    scenes: data.scenes
      .map((s) => ({
        sceneNumber: clean(s.sceneNumber, 20),
        description: clean(s.description, 300),
        time: normalizeTime(s.time),
      }))
      .filter((s) => s.sceneNumber || s.description),
    cast: data.cast
      .map((c) => ({
        actorName: clean(c.actorName, 120),
        characterName: clean(c.characterName, 120),
        callTime: normalizeTime(c.callTime),
      }))
      .filter((c) => c.actorName || c.characterName),
  }
}

function fallback(text: string, notice: string): ParseOutcome {
  // Even the mock goes through the schema so both paths share one contract.
  const data = ParsedSheetSchema.parse(mockParseSceneList(text))
  return { data: normalizeParsed(data), source: 'mock', notice }
}

/**
 * Ask the server-side Structured Outputs endpoint to extract scenes + cast.
 * The response is validated with Zod `safeParse` (no blind JSON.parse of model text).
 * Any failure (no key, static hosting, network, bad shape) degrades to the local demo parser.
 */
export async function parseSceneList(
  text: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<ParseOutcome> {
  const input = text.trim().slice(0, MAX_INPUT_CHARS)
  if (!input) throw new Error('Paste a scene list first.')

  let res: Response
  try {
    res = await globalThis.fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: input }),
      signal,
    })
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err
    return fallback(input, 'AI service unreachable, so the local demo parser was used.')
  }

  const isJson = res.headers?.get('content-type')?.includes('application/json')
  if (res.status === 501 || res.status === 404 || !isJson) {
    return fallback(input, 'No AI key configured, so the local demo parser was used.')
  }
  if (!res.ok) {
    return fallback(input, `AI request failed (${res.status}), so the local demo parser was used.`)
  }

  let body: unknown
  try {
    body = await res.json()
  } catch {
    return fallback(input, 'AI returned an unreadable response, so the local demo parser was used.')
  }

  const parsed = ParsedSheetSchema.safeParse(body)
  if (!parsed.success) {
    return fallback(input, 'AI response did not match the schema, so the local demo parser was used.')
  }
  return { data: normalizeParsed(parsed.data), source: 'ai' }
}

export const EXAMPLE_SCENE_LIST =
  'Sc 1 INT. COFFEE SHOP - 8:00 AM, Sc 2 EXT. ALLEY - 10:30 AM, Sc 5 INT. ELENA\'S APARTMENT - 2:15 PM\n' +
  'Cast: Maya Reyes as Elena at 7:30 AM, Jon Okafor as Detective Hale at 9:45 AM'
