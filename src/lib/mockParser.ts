import type { ParsedSheet } from './aiSchema'

/**
 * Offline demo parser used when no AI key is configured (or the AI call fails).
 * It handles the common "Sc 1 INT. CAFE - 8:00 AM, Cast: Maya as Elena at 7:30 AM" shape.
 * It only ever parses the user's own pasted text, never model output, and its
 * result goes through the same Zod schema + normaliser as the AI path.
 */
const TIME_RE = /(\d{1,2}:\d{2}\s*(?:[ap]\.?\s?m\.?)?|\d{1,2}\s*[ap]\.?\s?m\.?|\bnoon\b)/i
const SCENE_RE = /^(?:sc(?:ene)?\.?|#)\s*([0-9]+[a-z]{0,2})\b[\s.:-]*/i
const CAST_PREFIX_RE = /^cast\s*[:-]\s*/i
const TRIM_RE = /^[\s,;:@–—-]+|[\s,;:@–—-]+$|\s+(?:at|@)$/gi

function cleanup(s: string): string {
  let out = s
  for (let i = 0; i < 3; i++) out = out.replace(TRIM_RE, '').replace(/\s+(?:at|@)$/i, '')
  return out.replace(/\s{2,}/g, ' ').trim()
}

function takeTime(segment: string): { rest: string; time: string } {
  const m = TIME_RE.exec(segment)
  if (!m) return { rest: segment, time: '' }
  return { rest: segment.slice(0, m.index) + segment.slice(m.index + m[0].length), time: m[0] }
}

export function mockParseSceneList(text: string): ParsedSheet {
  const result: ParsedSheet = { scenes: [], cast: [] }
  let inCast = false
  const segments = text
    .split(/[\n;,]+/)
    .map((s) => s.trim())
    .filter(Boolean)

  for (let segment of segments) {
    if (CAST_PREFIX_RE.test(segment)) {
      inCast = true
      segment = segment.replace(CAST_PREFIX_RE, '')
      if (!segment) continue
    }

    const sceneMatch = SCENE_RE.exec(segment)
    if (sceneMatch) {
      inCast = false
      const { rest, time } = takeTime(segment.slice(sceneMatch[0].length))
      result.scenes.push({ sceneNumber: sceneMatch[1].toUpperCase(), description: cleanup(rest), time })
      continue
    }

    const asMatch = /\s+as\s+/i.exec(segment)
    if (asMatch || inCast) {
      const { rest, time } = takeTime(segment)
      const [actor, character = ''] = asMatch ? rest.split(/\s+as\s+/i) : [rest]
      const actorName = cleanup(actor)
      if (actorName) result.cast.push({ actorName, characterName: cleanup(character), callTime: time })
    }
  }
  return result
}
