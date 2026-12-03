import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The Django project lives in ./backend: its sqlite file / venv must not trigger page reloads.
    watch: { ignored: ['**/backend/**'] },
    // In dev the API runs on :8000; the browser still only talks to its own origin (/api), like in production.
    proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false } },
  },
})
