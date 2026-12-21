import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // GitHub Pages serves this project from /<repository-name>/.
  // Local development continues to use the root path.
  base: process.env.GITHUB_ACTIONS ? '/secret-santa/' : '/',
})
