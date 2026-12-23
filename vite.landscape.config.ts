import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  if (command !== 'serve') throw new Error('The landscape Lab is development-only; use dev:landscape')
  return {
    root: fileURLToPath(new URL('./labs/landscape', import.meta.url)), publicDir: false,
    cacheDir: fileURLToPath(new URL('./node_modules/.vite-landscape', import.meta.url)),
    server: { host: '127.0.0.1', port: 4188, strictPort: true,
      fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] },
      headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  }
})
