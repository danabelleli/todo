import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Only for `npm run dev`: runs the website's email form (site/api/notify.mjs)
// on this computer, with the settings from .env.local. Vercel runs it online.
const siteApi = {
  name: 'site-api',
  apply: 'serve',
  configureServer(server) {
    const env = loadEnv('development', process.cwd(), 'RESEND_')
    Object.assign(process.env, env)
    server.middlewares.use('/site/api/notify', async (req, res) => {
      const { POST } = await import('./site/api/notify.mjs')
      let body = ''
      for await (const chunk of req) body += chunk
      const answer = await POST(new Request('http://localhost', { method: 'POST', body }))
      res.writeHead(answer.status, { 'Content-Type': 'application/json' })
      res.end(await answer.text())
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteApi],
})
