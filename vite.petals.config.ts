import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  if (command !== 'serve') throw new Error('The petals Lab is development-only; use dev:petals')
  return {
    root: fileURLToPath(new URL('.', import.meta.url)), publicDir: false,
    cacheDir: fileURLToPath(new URL('./node_modules/.vite-petals', import.meta.url)),
    server: { host: '127.0.0.1', port: 4189, strictPort: true, open: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  }
})
