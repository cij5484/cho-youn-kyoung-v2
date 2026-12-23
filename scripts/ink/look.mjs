/* global document, HTMLCanvasElement */
// Photographs scrolls on the practice page (npm run dev:landscape):
// node scripts/ink/look.mjs <j|h|y|p> <track,track> <second,second> [d|m] [seconds of playing first] -> .cache/ink-look/
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'
const [album, tracks, moments = '40', size = 'd', play = '0'] = process.argv.slice(2), [width, height] = { d: [1440, 900], m: [390, 844] }[size]
const slug = { j: 'ji-young-hee-ryu-haegeum-sanjo-2026', h: 'han-beom-su-haegeum-sanjo-2020', y: 'yeongsan-hoesang-2026', p: 'pyeongjo-hoesang-2026' }[album]
const folder = new URL('../../.cache/ink-look/', import.meta.url)
mkdirSync(folder, { recursive: true })
// Without a graphics card (SOFT=1) the page draws in software: the pictures are right, the speed means nothing.
const browser = await chromium.launch({ args: ['--mute-audio', '--ignore-gpu-blocklist', ...process.env.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu']] })
const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage()
await page.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) { return get.call(this, kind, { ...options, failIfMajorPerformanceCaveat: false }) }
})
page.on('pageerror', error => console.log('page error', error.message))
page.on('console', message => { if (['error', 'warning'].includes(message.type())) console.log(message.type(), message.text().slice(0, 900)) })
for (const track of tracks.split(',')) for (const t of moments.split(',')) {
  await page.goto(`http://127.0.0.1:4188/?album=${slug}&track=${track - 1}&t=${t}&bare=1`)
  await page.waitForFunction(() => document.body.dataset.moving === 'false' || document.querySelector('[data-state=fallback]'), null, { timeout: 12000 }).catch(() => console.log('never came to rest'))
  if (await page.locator('[data-state=fallback]').count()) console.log('the stage gave up')
  if (Number(play)) { await page.locator('#tracks button').nth(track - 1).click(); await page.waitForTimeout(play * 1000) }
  const name = `${album}${track}-${t}${size === 'd' ? '' : size}.png`
  await page.screenshot({ path: new URL(name, folder).pathname.replace(/^\/(\w:)/, '$1') })
  console.log(name, JSON.stringify(await page.evaluate(() => ({ ...document.body.dataset }))))
}
await browser.close()
