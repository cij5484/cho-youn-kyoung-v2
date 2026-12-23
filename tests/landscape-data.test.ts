import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createScrub, GLIDE, pulled } from '../src/landscape/scrub.ts'
import { gzipSync } from 'node:zlib'
import recordings from '../src/audio/recordings.json' with { type: 'json' }
import type { AudioFeatureData } from '../src/audio/features.ts'
import { loadLandscape, type PackedAlbum, type PackedTrack } from '../src/landscape/data.ts'
import { compose, PHONE, SHEET, sounding, span, tangled, voice } from '../src/landscape/compose.ts'
import { scenes } from '../src/landscape/scenes.ts'
import atlases from '../src/landscape/assets/parts.json' with { type: 'json' }

const packer: string = '../scripts/audio/pack-landscape.mjs'
const { packAlbum, packTrack } = await import(packer) as {
  packAlbum(folder: string): Promise<PackedAlbum>
  packTrack(features: AudioFeatureData): PackedTrack
}
const folders = ['hanbeomsu', 'jiyounghee', 'pyeongjo', 'yeongsan']
const stored = async (folder: string) => await readFile(new URL(`../src/landscape/data/${folder}.json`, import.meta.url), 'utf8')
const all = (await Promise.all(folders.map(stored))).flatMap(text => (JSON.parse(text) as PackedAlbum).tracks)
const atlas = (track: PackedTrack) => (atlases as unknown as Record<string, { size: number[]; parts: Record<string, number[]> }>)[track.trackId.split(':')[1]]
const wide = (track: PackedTrack) => (part: string) => { const [, , w, h] = atlas(track).parts[part]; return w / h }
const scale = (track: PackedTrack) => SHEET / span(track), scroll = (track: PackedTrack) => compose(track, scenes[track.trackId], scale(track), wide(track))
// A narrow sheet holds .66 of the seconds' width, and everything on it is PHONE.size as large.
const phone = (track: PackedTrack) => scale(track) * .66 / PHONE.size, onPhone = (track: PackedTrack) => compose(track, scenes[track.trackId], phone(track), wide(track), PHONE.first)
const mean = (values: ArrayLike<number>) => Array.from(values).reduce((a, b) => a + b, 0) / values.length

test('the four stored files are exactly what the recordings give, small enough, in album order', async () => {
  let count = 0
  for (const folder of folders) {
    const text = await stored(folder), album = JSON.parse(text) as PackedAlbum
    assert.deepEqual(album, await packAlbum(folder), `run node scripts/audio/pack-landscape.mjs: ${folder}`)
    assert.equal(album.version, 'landscape/1'); assert.equal(album.hz, 5)
    assert.ok(gzipSync(text).length <= 60 * 1024, `${folder} ${gzipSync(text).length}`)
    const expected = recordings.filter(item => item.path.startsWith(`${folder}/`))
    assert.deepEqual(album.tracks.map(track => [track.trackId, track.sourceSha256]),
      expected.map(item => [`album:${item.path.replace(/\.mp3$/, '').replace('/', ':')}`, item.sha256]))
    for (const track of album.tracks) for (const channel of [track.energy, track.onsets, track.flux, track.phrase])
      assert.equal(atob(channel).length, Math.ceil(track.duration * album.hz), track.trackId)
    count += album.tracks.length
  }
  assert.equal(count, 29)
  assert.equal(await loadLandscape('constructor'), null)
})

test('packing keeps the loudest attack and the mean loudness of each fifth of a second', () => {
  const track = packTrack({ analysisVersion: 'bow-features/1', trackId: 'x', sourceSha256: 'y', sampleRate: 22050, featureRate: 25, duration: .36,
    energy: [1000, 1000, 1000, 1000, 1000, 0, 0, 500, 500], onsets: [0, 0, 700, 0, 0, 0, 0, 0, 1000],
    spectralFlux: Array(9).fill(0), phraseEnvelope: Array(9).fill(200), pitchContour: null })
  assert.deepEqual([...atob(track.energy)].map(c => c.charCodeAt(0)), [255, 64])
  assert.deepEqual([...atob(track.onsets)].map(c => c.charCodeAt(0)), [179, 255])
  assert.ok(track.pulse > 0)
})

test('every piece has a picture of its own, painted from parts that are there', () => {
  assert.deepEqual(Object.keys(scenes).sort(), all.map(track => track.trackId).sort())
  assert.equal(new Set(Object.values(scenes).map(scene => JSON.stringify(scene))).size, 29)
  for (const track of all) {
    const { size, parts } = atlas(track), { layers, rides, flies } = scenes[track.trackId]
    assert.ok(size.every(px => px <= 2048))
    for (const part of [...layers.flatMap(layer => layer.parts), ...rides ? [rides.part] : [], ...flies ? [flies.part] : []]) assert.ok(parts[part], `${track.trackId} has no ${part}`)
  }
})

test('the same recording always gives the same scroll, finite, from far to near', () => {
  for (const track of all) {
    const once = scroll(track)
    assert.deepEqual(once, scroll(track), track.trackId)
    assert.ok(once.every(one => [one.at, one.z, one.high, one.ink, one.lift, one.sway, one.seed].every(Number.isFinite) && one.high > 0), track.trackId)
    assert.ok(once.every((one, i) => !i || one.z >= once[i - 1].z), track.trackId)
  }
})

test('no opening looks empty, and after the last sound the land runs out into open paper', () => {
  for (const track of all) {
    const { start, end } = sounding(voice(track)[1]), sheet = span(track), land = scroll(track).filter(one => one.kind === 0)
    assert.ok(start < 5, track.trackId)
    assert.ok(land.some(one => one.z > -150 && one.high >= 5 && one.at > start + .25 * sheet && one.at < start + .95 * sheet), track.trackId)
    assert.ok(land.some(one => one.at > end) && land.every(one => one.at < end + 1.2 * sheet), track.trackId)
  }
})

test('no mountain lies over another: each keeps its own outline', () => {
  for (const track of all) for (const [stands, perSecond] of [[scroll(track), scale(track)], [onPhone(track), phone(track)]] as const) {
    const land = stands.filter(one => one.kind === 0 && one.z > -150)
    land.forEach((a, i) => land.slice(i + 1).forEach(b => assert.ok(tangled(a, b, perSecond, wide(track)) < .2, `${track.trackId}: ${a.part} at ${a.at}, ${b.part} at ${b.at}`)))
  }
})

test('court music stays lower and longer than sanjo', () => {
  const height = (track: PackedTrack) => mean(scroll(track).filter(one => one.kind === 0 && one.z > -150).map(one => one.high))
  const court = all.filter(track => /:(pyeongjo|yeongsan):/.test(track.trackId)), sanjo = all.filter(track => !court.includes(track))
  assert.equal(court.length, 17); assert.equal(sanjo.length, 12)
  assert.ok(mean(court.map(height)) < mean(sanjo.map(height)))
  assert.ok(mean(court.map(span)) > mean(sanjo.map(span)))
})

test('pulling right goes back in time, stays inside the track, and glides on at the speed of the hand', () => {
  const from = { seconds: 60, duration: 200, perPixel: .05 }
  assert.equal(pulled(from, 0), 60)
  assert.equal(pulled(from, 200), 50); assert.equal(pulled(from, -200), 70)
  assert.equal(pulled(from, 9999), 0); assert.equal(pulled(from, -9999), 200)
  // Let go at 100 pixels' worth of glide, it must leave exactly those 100 pixels to go.
  assert.ok(Math.abs(pulled(from, 0, -100 * GLIDE) - 65) < 1e-9)
})

test('a pull needs a held button, starts sideways only, and forgets what it left', () => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false }) })
  const host = Object.assign(new EventTarget(), { dataset: {} as DOMStringMap, setPointerCapture() {} }), log: string[] = []
  const scrub = createScrub(host as unknown as HTMLElement, {
    grab: () => ({ seconds: 60, duration: 200, perPixel: .1 }), move: to => log.push(`move ${to.toFixed(1)}`),
    drop: to => log.push(`drop ${to.toFixed(1)}`), cancel: () => log.push('cancel'),
  })
  const send = (type: string, clientX: number, clientY: number, buttons = 1) => host.dispatchEvent(Object.assign(new Event(type), { pointerId: 1, isPrimary: true, button: 0, buttons, clientX, clientY }))
  const said = () => log.splice(0).join(', ')
  // pressed, taken out downwards, let go elsewhere, back without a button
  send('pointerdown', 0, 0); send('pointermove', 2, 40); send('pointermove', 90, 10, 0); send('pointermove', 160, 10, 0); send('pointerdown', 160, 10); send('pointerup', 160, 10, 0)
  assert.equal(said(), '')
  send('pointerdown', 0, 0); send('pointermove', 10, 1); send('pointermove', 60, 1)
  assert.equal(said(), 'move 60.0, move 55.0'); assert.equal(host.dataset.pulling, '')
  // another track took over
  scrub.release(); send('pointermove', 80, 1); send('pointerup', 80, 1, 0)
  assert.equal(said(), ''); assert.equal(host.dataset.pulling, undefined)
  send('pointerdown', 0, 0); send('pointermove', 10, 1); send('pointercancel', 10, 1, 0)
  assert.equal(said(), 'move 60.0, cancel')
  scrub.destroy()
})
