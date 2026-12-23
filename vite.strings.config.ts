import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  if (command !== 'serve') throw new Error('The strings Lab is development-only; use dev:strings')
  return {
    root: fileURLToPath(new URL('./labs/strings', import.meta.url)), publicDir: false,
    cacheDir: fileURLToPath(new URL('./node_modules/.vite-strings', import.meta.url)),
    server: { host: '127.0.0.1', port: 4187, strictPort: true,
      fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] },
      headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  }
})
