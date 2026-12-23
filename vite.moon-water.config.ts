import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  if (command !== 'serve') throw new Error('The moon water Lab is development-only; use dev:moon-water')
  return {
    root: fileURLToPath(new URL('.', import.meta.url)), publicDir: false,
    cacheDir: fileURLToPath(new URL('./node_modules/.vite-moon-water', import.meta.url)),
    server: { host: '127.0.0.1', port: 4189, strictPort: true, open: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  }
})
