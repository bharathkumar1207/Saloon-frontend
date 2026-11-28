import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  return {
    // The path the site is served under. "/" for the dev server and for
    // Cloudflare Pages; the GitHub Pages workflow builds with
    // VITE_BASE_PATH=/Saloon-frontend/ since that site lives in a subfolder.
    base: env.VITE_BASE_PATH || '/',
    plugins: [react(), tailwindcss()],
  }
})
