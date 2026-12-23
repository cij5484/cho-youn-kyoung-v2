import type { PackedTrack } from './data.ts'
import type { Scene } from './scenes.ts'

export const RATE = 5
/** Seconds of empty paper kept before and after the recording. */
export const LEAD = 16
/** World units one sheet of paper shows from side to side: a slow piece needs more seconds to cross it. */
export const SHEET = 118
/** On a phone the picture is this much smaller, distances included, and its first sheet ends sooner. */
export const PHONE = { size: .64, first: .66 }
const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const seedOf = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 997 }
export const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }

const decode = (channel: string) => {
  const bytes = atob(channel), out = new Float32Array(bytes.length + 2 * LEAD * RATE)
  for (let i = 0; i < bytes.length; i++) out[i + LEAD * RATE] = bytes.charCodeAt(i) / 255
  return out
}
/** Three running means stand in for a bell curve: thirteen minutes must not cost a phone a visible pause. */
function blur(x: Float32Array, seconds: number) {
  const reach = Math.round((Math.sqrt(4 * (seconds * RATE) ** 2 + 1) - 1) / 2), size = 2 * reach + 1
  let from = x
  for (let pass = 0; pass < 3; pass++) {
    const to = new Float32Array(x.length)
    let sum = 0
    for (let i = -reach; i < x.length; i++) { sum += (from[i + reach] ?? 0) - (from[i - reach - 1] ?? 0); if (i >= 0) to[i] = Math.max(0, sum / size) }
    from = to
  }
  return from
}
/** Quiet and loud are measured inside the recording, mostly against the minute around, so a soft opening has its own peaks. */
function rank(x: Float32Array) {
  const sorted = x.slice(LEAD * RATE, x.length - LEAD * RATE).sort(), at = (p: number) => sorted[Math.floor(p * (sorted.length - 1))]
  const low = at(.1), high = at(.98), block = 10 * RATE
  const tops = Array.from({ length: Math.ceil(x.length / block) }, (_, i) => x.subarray(i * block, (i + 1) * block).reduce((a, b) => Math.max(a, b), 0))
  const around = tops.map((_, c) => Math.max(...tops.slice(Math.max(0, c - 3), c + 4))), near = blur(x.map((_, i) => around[Math.floor(i / block)]), 8)
  // Beside silence the measure can fall below the floor itself; nothing quieter than the floor may count as sound.
  return x.map((v, i) => v <= low ? 0 : clamp((v - low) / Math.max(.02, mix(high, near[i], .68) - low), 0, 1.2))
}

/** court: 영산회상 and 평조회상. pace: 0 for the slowest recording of the four albums, 1 for the fastest. */
export function character(track: PackedTrack) {
  return { court: /^album:(pyeongjo|yeongsan):/.test(track.trackId), pace: clamp((1 / track.pulse - 2.1) / 1.7) }
}
/** Seconds one sheet holds. */
export const span = (track: PackedTrack) => { const { court, pace } = character(track); return mix(court ? 96 : 74, court ? 72 : 46, pace) }

/** What the line and the wind follow: calm loudness, quick loudness and attacks, 0..1.2, five a second, LEAD seconds of silence on both sides. */
export function voice(track: PackedTrack) {
  const energy = decode(track.energy)
  return [rank(blur(energy, 1.2)), rank(blur(energy, .3)), decode(track.onsets)] as const
}
/** The first and the last moment that sound. */
export function sounding(quick: Float32Array) {
  const last = quick.length - 1 - [...quick].reverse().findIndex(v => v > .05)
  return { start: Math.max(0, quick.findIndex(v => v > .05) / RATE - LEAD), end: last / RATE - LEAD }
}

/**
 * One painted thing. kind 0 stands in the land and 2 is a wave there: `at` is a moment of the recording. 1 is a bank of mist, `sway` its width over its height.
 * 3 rides with the music and 4 flies: `at` is their distance from the bow.
 */
export interface Stand { kind: 0 | 1 | 2 | 3 | 4; part: string; at: number; z: number; high: number; flip: boolean; ink: number; lift: number; sway: number; seed: number }

/** The swells of a curve, loudest first, none closer to another than `gap` samples. */
function swells(curve: Float32Array, gap: number, least: number, seed: number) {
  const tops: number[] = []
  for (let i = 1; i < curve.length - 1; i++) if (curve[i] >= least && curve[i - 1] < curve[i] && curve[i + 1] <= curve[i]) tops.push(i)
  const kept: number[] = []
  for (const i of tops.sort((a, b) => curve[b] - curve[a])) if (kept.every(j => Math.abs(i - j) > gap * mix(.75, 1.3, noise(j + seed)))) kept.push(i)
  return kept.sort((a, b) => a - b)
}

/** Eye height and px per world unit on a sheet 900 px high, close enough to the camera's to judge what hides what. */
const EYE = 34.6, unit = (z: number) => 1949 / (125 - 1.087 * z)
/** How much of the smaller of two things lies over or under the other, seen while they pass the middle of the sheet. */
export function tangled(a: Stand, b: Stand, perSecond: number, wide: (part: string) => number) {
  const middle = (a.at + b.at) / 2, box = (one: Stand, l: number) => {
    const u = unit(one.z), x = ((one.at - middle) * perSecond + l - 38) * u, half = one.high * wide(one.part) * u / 2, foot = (EYE - one.lift) * u
    return [x - half, x + half, foot - one.high * u, foot]
  }
  let sum = 0
  for (const l of [66, 40, 14]) {
    const [a0, a1, a2, a3] = box(a, l), [b0, b1, b2, b3] = box(b, l)
    sum += Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)) * Math.max(0, Math.min(a3, b3) - Math.max(a2, b2)) / Math.min((a1 - a0) * (a3 - a2), (b1 - b0) * (b3 - b2))
  }
  return sum / 3
}

/**
 * Where everything in one piece's scroll stands. Loud swells raise tall things, silence leaves the paper empty.
 * perSecond: world units one second takes, at full size; wide: width over height of a part; first: how much of the first sheet is in view. Far to near, ready to be drawn in that order.
 */
export function compose(track: PackedTrack, scene: Scene, perSecond: number, wide: (part: string) => number, first = 1): Stand[] {
  const seed = seedOf(track.trackId), quick = voice(track)[1], { start, end } = sounding(quick), sheet = SHEET / perSecond
  const source = { phrase: decode(track.phrase), energy: decode(track.energy), onsets: decode(track.onsets) }
  const stands: Stand[] = []
  // Every shape keeps its own outline: what would lie over another moves aside, grows smaller, or stays away.
  const settle = (one: Stand, room: number) => {
    for (const size of [1, .8, .64]) for (const step of [0, .2, -.2, .4, -.4, .65, -.65, .9, -.9]) {
      const moved = { ...one, high: one.high * size, at: one.at + step * room / perSecond }
      if (stands.every(other => other.kind !== 0 || Math.abs(other.at - moved.at) * perSecond > 170 || (other.z < -150) !== (moved.z < -150) || tangled(other, moved, perSecond, wide) < (moved.z < -150 ? .4 : .2))) return stands.push(moved)
    }
    return 0
  }
  // The largest take their places first; the small ones find theirs around them.
  const order = scene.layers.map((layer, k) => ({ layer, k })).sort((a, b) => b.layer.high[1] * unit(b.layer.z) - a.layer.high[1] * unit(a.layer.z))
  for (const { layer, k } of order) {
    const own = seed + k * 71, curve = rank(blur(source[layer.hears ?? 'energy'], layer.slow)), gap = layer.gap / perSecond * RATE
    const spots = swells(curve, gap, layer.least ?? .3, own).map(i => ({ at: i / RATE - LEAD, loud: curve[i] })).filter(spot => spot.at > start && spot.at <= end)
    // The first sheet always has something to look at, where the eye lands; the loudest moment there decides the place.
    if (layer.opens) {
      const [from, to] = layer.opens.map(share => Math.round((LEAD + start + share * first * sheet) * RATE))
      let best = from
      for (let i = from; i <= to; i++) if (curve[i] > curve[best]) best = i
      const at = best / RATE - LEAD
      if (!spots.some(spot => spot.at >= from / RATE - LEAD && spot.at <= to / RATE - LEAD)) {
        for (let i = spots.length - 1; i >= 0; i--) if (Math.abs(spots[i].at - at) * perSecond < layer.gap * .8) spots.splice(i, 1)
        spots.push({ at, loud: Math.max(.6, curve[best]) })
      }
      // After the last sound one more, lower: then open paper.
      spots.push({ at: end + (.3 + .2 * noise(own + 5)) * sheet, loud: .15 })
    }
    // Waves and long shores lie end to end instead of standing where it is loud.
    if (layer.row) {
      spots.length = 0
      for (let at = start - .25 * sheet, i = 0; at < end + .9 * sheet; i++) {
        const loud = curve[Math.max(0, Math.min(curve.length - 1, Math.round((at + LEAD) * RATE)))], high = mix(...layer.high, clamp(loud))
        spots.push({ at, loud }); at += high * wide(layer.parts[i % layer.parts.length]) * layer.row / perSecond
      }
    }
    spots.sort((a, b) => a.at - b.at)
    let previous = -1
    spots.forEach(({ at, loud }, i) => {
      const h = (n: number) => noise(own + Math.round(at * RATE) * 3.7 + n * 17.3), count = layer.parts.length
      let pick = Math.floor(h(1) * count)
      if (pick === previous) pick = (pick + 1 + Math.floor(h(2) * (count - 1))) % count
      if (layer.row) pick = i % count
      previous = pick
      const high = mix(...layer.high, clamp(loud)), one: Stand = { kind: layer.wave ? 2 : 0, part: layer.parts[pick], at, z: layer.z + (h(3) - .5) * (layer.deep ?? 4), high, flip: !layer.faces && h(4) > .5, ink: (layer.ink ?? 1) * mix(.82, 1, clamp(loud)), lift: layer.lift ?? 0, sway: layer.sway ?? 0, seed: h(5) }
      if (layer.row) { stands.push(one); return }
      if (!settle(one, layer.gap * .5)) return
      // Mountains stand in company: a lower, paler one beside the main one, a little farther away.
      if (layer.crowd && count > 1 && h(6) < layer.crowd) {
        const main = stands[stands.length - 1], side = h(7) > .5 ? 1 : -1, other = layer.parts[(pick + 1 + (i % (count - 1))) % count], lower = main.high * mix(.42, .68, h(9))
        settle({ ...main, part: other, at: main.at + side * (main.high * wide(main.part) + lower * wide(other)) * .46 / perSecond, z: main.z - 7, high: lower, flip: !layer.faces && h(10) > .5, ink: main.ink * .8, seed: h(11) }, layer.gap * .3)
      }
    })
  }
  // The view is never without a mountain or a tree for long: the widest gaps get a low one.
  const layer = scene.layers.find(({ z, row }) => z > -150 && !row)!, most = 92 * first / perSecond
  for (let tries = 0, i = 1; tries < 60; tries++) {
    const at = stands.filter(one => one.kind === 0 && one.z > -150 && one.high >= 5).map(one => one.at).sort((a, b) => a - b)
    while (i < at.length && (at[i] - at[i - 1] <= most || at[i] > end)) i++
    if (i >= at.length) break
    const n = noise(seed + at[i]), middle = mix(at[i - 1], at[i], .5), part = layer.parts[Math.floor(n * layer.parts.length)]
    if (!settle({ kind: 0, part, at: middle, z: layer.z, high: mix(...layer.high, .2), flip: !layer.faces && n > .5, ink: (layer.ink ?? 1) * .85, lift: 0, sway: 0, seed: n * .99 }, (at[i] - at[i - 1]) * perSecond * .3)) i++
  }
  const from = start - .3 * sheet, to = end + sheet
  scene.mist?.forEach(({ z, high, gap, ink = .9, lift = 0 }, k) => {
    for (let at = from, i = 0; at < to; i++, at += gap * mix(.7, 1.3, noise(seed + i * 5.1 + k)) / perSecond) {
      const h = (n: number) => noise(seed + i * 9.7 + k * 31 + n)
      stands.push({ kind: 1, part: '', at, z, high: high * mix(.7, 1.25, h(1)), flip: false, ink, lift: lift + (h(2) - .5) * 3, sway: mix(4.5, 7.5, h(3)), seed: h(4) })
    }
  })
  if (scene.rides) stands.push({ kind: 3, part: scene.rides.part, at: 0, z: -13, high: scene.rides.high, flip: false, ink: 1, lift: 0, sway: 0, seed: 0 })
  if (scene.flies) for (let i = 0; i < scene.flies.count; i++) { // a loose wedge, wings clear of each other; the part holds three pictures of the bird
    const { part, high, z, lift } = scene.flies, row = Math.ceil(i / 2), h = (n: number) => noise(seed + i * 13.3 + n)
    stands.push({ kind: 4, part, at: 46 - row * high * wide(part) / 3 * 1.1 - h(1) * high * .4, z: z - i * .5, high: high * mix(.86, 1.08, h(2)), flip: false, ink: mix(.75, 1, h(3)), lift: lift + (i % 2 ? 1 : -1) * row * high * mix(.3, .55, h(4)), sway: 0, seed: h(5) })
  }
  return stands.sort((a, b) => a.z - b.z)
}
