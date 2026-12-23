import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => {
  if (command !== 'serve') throw new Error('The showpiece Lab is development-only; use dev:showpiece')
  return {
    root: fileURLToPath(new URL('./labs/showpiece', import.meta.url)), publicDir: false,
    cacheDir: fileURLToPath(new URL('./node_modules/.vite-showpiece', import.meta.url)),
    server: { host: '127.0.0.1', port: 4189, strictPort: true,
      fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] },
      headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  }
})
