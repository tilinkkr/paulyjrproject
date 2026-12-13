// Vercel Function (Web handler signature). Set OPENAI_API_KEY in the Vercel project settings.
import { handleParseScenes } from '../server/parseScenes.js'

export async function POST(request: Request): Promise<Response> {
  return handleParseScenes(request, process.env)
}
