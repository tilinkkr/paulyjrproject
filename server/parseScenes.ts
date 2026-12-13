import { generateText, Output, type LanguageModel } from 'ai'
import { createOpenAI } from '@ai-sdk/openai'
import { createGroq } from '@ai-sdk/groq'
import { z } from 'zod'
import { AI_SYSTEM_PROMPT, MAX_INPUT_CHARS, ParsedSheetSchema } from '../src/lib/aiSchema.js'

export interface AiEnv {
  GROQ_API_KEY?: string
  GROQ_MODEL?: string
  OPENAI_API_KEY?: string
  OPENAI_MODEL?: string
}

/** Groq wins if both keys are set. Both providers support strict JSON-schema Structured Outputs. */
function pickModel(env: AiEnv): { model: LanguageModel; providerOptions: Record<string, Record<string, boolean>> } | null {
  const groqKey = env.GROQ_API_KEY?.trim()
  if (groqKey) {
    return {
      model: createGroq({ apiKey: groqKey })(env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b'),
      providerOptions: { groq: { structuredOutputs: true, strictJsonSchema: true } },
    }
  }
  const openaiKey = env.OPENAI_API_KEY?.trim()
  if (openaiKey) {
    return { model: createOpenAI({ apiKey: openaiKey })(env.OPENAI_MODEL?.trim() || 'gpt-4o-mini'), providerOptions: {} }
  }
  return null
}

const RequestSchema = z.object({ text: z.string().trim().min(1).max(MAX_INPUT_CHARS) })

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/**
 * POST { text } -> { scenes, cast }
 * Uses AI SDK Structured Outputs: the Zod schema is sent to the model as a strict
 * JSON schema and the SDK validates the result, so we never regex or JSON.parse free text.
 * Works as a Web-standard handler (Vercel function) and via the Vite dev middleware.
 */
export async function handleParseScenes(request: Request, env: AiEnv): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const picked = pickModel(env)
  if (!picked) return json({ error: 'AI helper is not configured (set GROQ_API_KEY or OPENAI_API_KEY).' }, 501)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Request body must be JSON.' }, 400)
  }
  const input = RequestSchema.safeParse(body)
  if (!input.success) return json({ error: `"text" must be 1-${MAX_INPUT_CHARS} characters.` }, 400)

  try {
    const result = await generateText({
      model: picked.model,
      providerOptions: picked.providerOptions,
      system: AI_SYSTEM_PROMPT,
      prompt: input.data.text,
      output: Output.object({
        schema: ParsedSheetSchema,
        name: 'call_sheet_extract',
        description: 'Scenes and cast extracted from a pasted call sheet',
      }),
      temperature: 0,
    })
    const output = await result.output
    return json(ParsedSheetSchema.parse(output))
  } catch (err) {
    console.error('[parse-scenes] AI request failed:', err instanceof Error ? err.message : err)
    return json({ error: 'AI request failed.' }, 502)
  }
}
