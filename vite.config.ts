import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { aiDevApi } from './server/viteAiPlugin.ts'

export default defineConfig(({ mode }) => {
  // Load ALL env vars (not just VITE_*) for the dev-only API middleware.
  // OPENAI_API_KEY stays on the server and is never bundled into the client.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // For GitHub Pages project sites: BASE_PATH=/repo-name/ npm run build
    base: env.BASE_PATH || '/',
    plugins: [react(), tailwindcss(), aiDevApi(env)],
  }
})
