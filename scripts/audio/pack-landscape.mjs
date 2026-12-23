import { readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const analysis = new URL('../../src/audio/analysis/', import.meta.url), output = new URL('../../src/landscape/data/', import.meta.url)
const HZ = 5

/** Four 0..1000 channels of one analysed recording as 8-bit base64 at 5 Hz. */
export function packTrack(features) {
  const step = features.featureRate / HZ, count = Math.ceil(features.duration * HZ)
  const pool = (values, merge) => Buffer.from(Array.from({ length: count }, (_, i) => {
    const part = values.slice(Math.floor(i * step), Math.floor((i + 1) * step))
    return Math.round(merge(part.length ? part : [0]) * .255)
  })).toString('base64')
  const average = part => part.reduce((a, b) => a + b, 0) / part.length, loudest = part => Math.max(...part)
  const notes = features.onsets.filter(value => value > 300).length
  return { trackId: features.trackId, sourceSha256: features.sourceSha256, duration: features.duration,
    // Mean seconds from one clear note to the next. Steadier than a beat estimate: it orders jinyang to jajinmori correctly.
    pulse: Number((features.duration / Math.max(1, notes)).toFixed(3)),
    energy: pool(features.energy, average), onsets: pool(features.onsets, loudest),
    flux: pool(features.spectralFlux, average), phrase: pool(features.phraseEnvelope, average) }
}

export async function packAlbum(folder) {
  const files = (await readdir(new URL(`${folder}/`, analysis))).filter(name => name.endsWith('.features.json')).sort()
  const tracks = await Promise.all(files.map(async name => packTrack(JSON.parse(await readFile(new URL(`${folder}/${name}`, analysis), 'utf8')))))
  return { version: 'landscape/1', hz: HZ, tracks }
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  for (const folder of ['hanbeomsu', 'jiyounghee', 'pyeongjo', 'yeongsan'])
    await writeFile(new URL(`${folder}.json`, output), `${JSON.stringify(await packAlbum(folder))}\n`)
