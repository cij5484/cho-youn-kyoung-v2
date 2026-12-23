import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  if (command !== 'serve') throw new Error('The portrait light Lab is development-only; use dev:portrait-light')
  return {
    root: fileURLToPath(new URL('.', import.meta.url)), publicDir: false,
    cacheDir: fileURLToPath(new URL('./node_modules/.vite-portrait-light', import.meta.url)),
    server: { host: '127.0.0.1', port: 4189, strictPort: true, open: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  }
})
