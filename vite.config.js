import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { cabeceras } from './build/headers.js'
import { mcp } from './build/mcp.js'
import { paginas } from './build/paginas.js'
import { prerender } from './build/prerender.js'
import { seo } from './build/seo.js'

// Each plugin lives in build/ (SEO files, pre-rendering, per-page HTML, headers/.htaccess, MCP). Order matters.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = env.VITE_SITE_URL ?? ''
  return { plugins: [react(), prerender(), seo(siteUrl), cabeceras(), paginas(), mcp(siteUrl)] }
})
