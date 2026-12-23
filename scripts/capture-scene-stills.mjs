// Photographs the album landscapes and the silk of the first screen at rest, for the moment before they are drawn and for devices that cannot draw them.
// Run it again when a scene looks different: node scripts/capture-scene-stills.mjs <address of a running site> [part of a file name]
/* global HTMLCanvasElement, document, scrollBy, WebGL2RenderingContext, createImageBitmap, OffscreenCanvas */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { chromium } from '@playwright/test'
import { atmosphericCatalog } from '../src/works/candidates/atmospheric-catalog.ts'

const [site, only = ''] = process.argv.slice(2), LIMIT = 90_000
if (!site) throw new Error('Usage: node scripts/capture-scene-stills.mjs <address of a running site> [part of a file name]')
const scenes = atmosphericCatalog.filter(record => record.type === 'album').map(({ id }) => ({ file: `src/album-detail/assets/land-${id.slice(6)}`, path: `/immersive/album/${id.slice(6)}/`, host: '.album-land', motion: 'reduce' }))
scenes.push({ file: 'src/silk/assets/silk', path: '/immersive/', host: '.silk-opening', motion: 'no-preference' })
const shapes = [{ name: 'wide', width: 1600, height: 1000, deviceScaleFactor: 1 }, { name: 'tall', width: 390, height: 844, deviceScaleFactor: 1.5 }]
// SOFT=1: no graphics card. The stage turns software drawing away, so the page is told not to ask.
const soft = process.env.SOFT === '1', gpu = soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11'] : ['--enable-gpu']
const browser = await chromium.launch({ args: ['--mute-audio', '--ignore-gpu-blocklist', ...gpu] })
try {
  for (const { name, width, height, deviceScaleFactor } of shapes) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor })
    // The words over the silk belong to the live poster, so the still is cloth alone.
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const style = document.createElement('style'); style.textContent = '.poster-type-back .word { font-size:0 !important; }'; document.head.append(style) }))
    if (soft) await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, options) { return get.call(this, kind, { ...options, failIfMajorPerformanceCaveat: false }) }
      const extension = WebGL2RenderingContext.prototype.getExtension
      WebGL2RenderingContext.prototype.getExtension = function (name) { return name === 'WEBGL_debug_renderer_info' ? null : extension.call(this, name) }
    })
    for (const { file, path, host, motion } of scenes.filter(scene => `${scene.file}-${name}`.includes(only))) {
      await page.emulateMedia({ reducedMotion: motion })
      await page.goto(new URL(path, site).href)
      const picture = page.locator(host)
      // A long page settles while its images arrive, so bring the scene back until it stays.
      for (let i = 0; i < 4; i++) { await picture.evaluate(element => scrollBy({ top: element.getBoundingClientRect().top, behavior: 'instant' })); await page.waitForTimeout(300) }
      await page.waitForFunction(selector => document.querySelector(selector).dataset.state === 'ready', host)
      await page.waitForTimeout(1200)
      // Only the scene's own canvas: no words, no fades, no still.
      const png = await picture.locator('canvas').evaluateHandle(canvas => {
        for (let element = canvas; element.parentElement; element = element.parentElement) for (const other of element.parentElement.children) if (other !== element) other.style.setProperty('visibility', 'hidden', 'important')
        return canvas
      }).then(canvas => canvas.asElement().screenshot({ style: '*::before, *::after { content:none !important; }' }))
      const { data, quality } = await page.evaluate(async ({ png, limit }) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
        canvas.getContext('2d').drawImage(bitmap, 0, 0)
        for (let quality = .9; ; quality -= .05) {
          const blob = await canvas.convertToBlob({ type: 'image/webp', quality })
          if (blob.size <= limit || quality < .45) return { quality, data: [...new Uint8Array(await blob.arrayBuffer())] }
        }
      }, { png: png.toString('base64'), limit: LIMIT })
      const box = await picture.boundingBox()
      if (Math.abs(box.y) > 1) throw new Error(`${file}-${name}: the scene stands ${box.y} px off the screen`)
      if (data.length > LIMIT) throw new Error(`${file}-${name}: ${data.length} bytes`)
      await mkdir(dirname(file), { recursive: true }); await writeFile(`${file}-${name}.webp`, Buffer.from(data))
      console.log(`${file}-${name}.webp`, data.length, `quality ${quality.toFixed(2)}`)
    }
    await page.close()
  }
} finally { await browser.close() }
