import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, relative, resolve, sep } from 'node:path'
import { getBuildTarget } from '../config/build.ts'
import { productionSite } from '../config/public-site.ts'

// Test server, not production routing: directory indexes + redirects, NO SPA fallback.
const production = process.argv[2] === 'production'
const target = production ? { ...productionSite, previewPort: productionSite.port } : getBuildTarget(process.argv[2])
const root = production ? resolve(target.directory) : resolve(target.directory, 'static')
await stat(resolve(root, 'index.html'))
const mimeTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.avif': 'image/avif',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.pdf': 'application/pdf', '.xml': 'application/xml',
  '.data': 'text/x-script', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
}
const server = createServer(async (request, response) => {
  const fail = (status) => {
    response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end(`${status} ${status === 404 ? 'Not Found' : 'Bad Request'}`)
  }
  try {
    const url = new URL(request.url ?? '/', 'http://localhost')
    const pathname = decodeURIComponent(url.pathname)
    if (target.base !== '/' && pathname === target.base.slice(0, -1)) {
      response.writeHead(301, { Location: `${target.base}${url.search}` })
      response.end()
      return
    }
    if (!pathname.startsWith(target.base)) return fail(404)
    let file = resolve(root, pathname.slice(target.base.length))
    const within = relative(root, file)
    if (within === '..' || within.startsWith(`..${sep}`) || within.includes(':')) return fail(400)
    const info = await stat(file)
    if (info.isDirectory()) {
      if (!pathname.endsWith('/')) {
        response.writeHead(301, { Location: `${url.pathname}/${url.search}` })
        response.end()
        return
      }
      file = resolve(file, 'index.html')
    }
    const content = await readFile(file)
    const headers = { 'Content-Type': mimeTypes[extname(file)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes' }
    // Without this a recording can only be played from its start: the browser asks for the part it was moved to.
    const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '') ?? []
    if (first || last) {
      const from = first ? Number(first) : Math.max(0, content.length - Number(last)), to = first && last ? Math.min(Number(last), content.length - 1) : content.length - 1
      if (from > to) { response.writeHead(416, { 'Content-Range': `bytes */${content.length}` }); response.end(); return }
      response.writeHead(206, { ...headers, 'Content-Range': `bytes ${from}-${to}/${content.length}`, 'Content-Length': to - from + 1 })
      response.end(request.method === 'HEAD' ? undefined : content.subarray(from, to + 1))
      return
    }
    response.writeHead(200, headers)
    response.end(request.method === 'HEAD' ? undefined : content)
  } catch (error) {
    fail(error instanceof URIError ? 400 : 404)
  }
})
const port = Number(process.argv[3] ?? target.previewPort)
server.listen(port, '127.0.0.1', () => {
  console.log(`Strict static spike: http://127.0.0.1:${port}${target.base}`)
})
