import type { Plugin } from 'vite'
import { handleParseScenes, type AiEnv } from './parseScenes.js'

/** Dev-only: serves POST /api/parse-scenes from the Vite dev server so the key stays server-side. */
export function aiDevApi(env: AiEnv): Plugin {
  return {
    name: 'tiny-call-sheet-ai-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/parse-scenes', async (req, res) => {
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const request = new Request('http://localhost/api/parse-scenes', {
            method: req.method,
            headers: { 'Content-Type': 'application/json' },
            body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
          })
          const response = await handleParseScenes(request, env)
          res.statusCode = response.status
          res.setHeader('Content-Type', 'application/json')
          res.end(await response.text())
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Internal error' }))
        }
      })
    },
  }
}
