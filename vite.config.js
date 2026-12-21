import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages can't send security headers, so the production build carries a
// Content-Security-Policy in a <meta> tag. It only allows this site's own files and the
// Supabase project, which blocks injected scripts and data being sent anywhere else.
// (Not used in development: Vite's dev server needs inline scripts.)
function contentSecurityPolicy(env) {
  let supabase = ''
  try { supabase = new URL(env.VITE_SUPABASE_URL).host } catch { /* preview build without Supabase */ }
  const connect = ["'self'", supabase && `https://${supabase}`, supabase && `wss://${supabase}`].filter(Boolean).join(' ')
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src ${connect}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
    ],
  }
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  return {
    plugins: [react(), tailwindcss(), contentSecurityPolicy(env)],
    // GitHub Pages serves this project from /<repository-name>/.
    // Local development continues to use the root path.
    base: process.env.GITHUB_ACTIONS ? '/secret-santa/' : '/',
  }
})
