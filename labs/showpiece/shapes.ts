/** Where every grain of ink sits in each picture. Four numbers a grain: x, y, z and how dark (below zero: the moving bow). Half the screen's height is 1. */
export interface Shapes { haegeum: Float32Array; faces: Float32Array; land: Float32Array; kind: Float32Array; name: Float32Array; seed: Float32Array
  /** The finished paintings, as corners: x, y, z, how dark, and where on the sheet. */
  prints: { at: Float32Array; uv: Float32Array; kind: Float32Array }; lettering: HTMLCanvasElement; board: readonly [number, number] }
type Point = readonly [x: number, y: number, z: number, nx: number, ny: number, nz: number, tone: number]

const TAU = Math.PI * 2
/** Repeatable, so a resize gives the same picture. */
function dice(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const along = (list: readonly (readonly [number, number])[], at: number) => {
  let i = 0; while (i < list.length - 2 && list[i + 1][0] < at) i++
  const [a, x] = list[i], [b, y] = list[i + 1], t = Math.min(1, Math.max(0, (at - a) / (b - a))); return x + (y - x) * t * t * (3 - 2 * t)
}

/** The instrument, measured from its photograph (1536 high), pegs and soundboard to the left. */
const NECK = [[128, 15], [150, 21], [175, 20], [215, 13], [300, 11.5], [700, 11], [1100, 12.5], [1196, 14]] as const
const BEND = [[128, 520], [175, 524], [260, 540], [360, 546], [700, 541], [1196, 530]] as const
const PEG = [[366, 14], [376, 25], [392, 29], [408, 27], [414, 19], [420, 27], [438, 30], [454, 25], [462, 13], [474, 10], [600, 9], [606, 14], [616, 12], [622, 4]] as const
const BOX = [[443, 90], [456, 97], [540, 103], [620, 98], [660, 88]] as const

function haegeum(random: () => number): Point {
  const pick = random(), angle = random() * TAU, u = random(), c = Math.cos(angle), s = Math.sin(angle)
  if (pick < .19) { const y = 128 + u * 1068, r = along(NECK, y), ring = Math.abs(y - 372) < 9 || Math.abs(y - 572) < 9 || (y > 1168 && y < 1186); return [along(BEND, y) + c * r, y, s * r, c, 0, s, ring ? .3 : 1] }
  if (pick < .37) { const x = 366 + u * 256, r = along(PEG, x), y = pick < .28 ? 395 : 545, slope = (along(PEG, x + 4) - along(PEG, x - 4)) / 8, n = Math.hypot(1, slope); return [x, y + c * r, s * r, -slope / n, c / n, s / n, (x > 409 && x < 419) || x > 602 ? .35 : 1] }
  if (pick < .62) { const x = 443 + u * 217, r = along(BOX, x); return [x, 1295 + c * r, s * r, 0, c, s, x < 452 || x > 650 ? .55 : 1] }
  if (pick < .73) { const r = Math.sqrt(u) * 90; return [443, 1295 + c * r, s * r, -1, 0, 0, r > 80 ? 1 : .26 + .14 * Math.sin(r * .5 + c * 3)] }
  if (pick < .75) { const r = Math.sqrt(u) * 86; return [658, 1295 + c * r, s * r, 1, 0, 0, 1] }
  if (pick < .765) return [427 + u * 16, 1290 + c * 13, s * 5, -.6, 0, .8, .8]
  if (pick < .835) { const near = pick < .8, top = near ? 545 : 395, z = near ? 7 : -7, y = top + u * (1385 - top), x = y < 1290 ? 448 + (428 - 448) * (y - top) / (1290 - top) : 428 + (y - 1290) * .16; return [x + c * 1.4, y, z + s * 1.4, 0, 0, 0, 1] }
  // bow: the hair passes between the two strings, the stick arches below it
  const z = u * 2 - 1, arch = 58 * (1 - z * z) + 6
  if (pick < .91) return [434 + c * 2.5, 1112 + s * 7, z * 640, 0, 0, 0, -.34]
  const r = 7 - 2 * z; return [434 + c * r, 1112 + arch + s * r, z * 700, c, s, 0, -.95]
}

/** The same instrument as a solid body: x, y, z and tone (below zero: the bow), then normals. */
export function body() {
  const at: number[] = [], face: number[] = [], index: number[] = []
  const skin = (rows: number, ring: (row: number) => { c: readonly [number, number, number]; r: number; axis: 'x' | 'y' | 'z'; slope: number; tone: number }) => {
    const around = 36, first = at.length / 4
    for (let i = 0; i < rows; i++) { const { c, r, axis, slope, tone } = ring(i), n = Math.hypot(1, slope); for (let j = 0; j <= around; j++) {
      const a = j / around * TAU, p = Math.cos(a), q = Math.sin(a), d = axis === 'x' ? [0, p, q] : axis === 'y' ? [p, 0, q] : [p, q, 0], l = axis === 'x' ? [1, 0, 0] : axis === 'y' ? [0, 1, 0] : [0, 0, 1]
      at.push((c[0] + d[0] * r - 520) / 843, (765 - c[1] - d[1] * r) / 843, (c[2] + d[2] * r) / 843, tone); face.push((d[0] - l[0] * slope) / n, -(d[1] - l[1] * slope) / n, (d[2] - l[2] * slope) / n)
    } }
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < around; j++) { const a = first + i * (around + 1) + j, b = a + around + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
  }
  const turned = (list: readonly (readonly [number, number])[], v: number) => (along(list, v + 2) - along(list, v - 2)) / 4
  skin(120, i => { const y = 128 + i / 119 * 1068; return { c: [along(BEND, y), y, 0], r: i ? along(NECK, y) : .1, axis: 'y', slope: turned(NECK, y), tone: Math.abs(y - 372) < 9 || Math.abs(y - 572) < 9 || (y > 1160 && y < 1186) ? .42 : 1 } })
  for (const y of [395, 545]) skin(110, i => { const x = 366 + i / 109 * 256; return { c: [x, y, 0], r: i && i < 109 ? along(PEG, x) : .1, axis: 'x', slope: turned(PEG, x), tone: (x > 409 && x < 419) || x > 602 ? .4 : 1 } })
  skin(40, i => { const x = 443 + i / 39 * 217; return { c: [x, 1295, 0], r: along(BOX, x), axis: 'x', slope: turned(BOX, x), tone: 1 } })
  // the paulownia board, pale, set into a dark rim; the open back is black
  for (const [x, r0, r1, tone, side] of [[443, 80, 90, 1, -1], [445, .1, 80, .34, -1], [658, .1, 88, 1, 1]] as const) skin(2, i => ({ c: [x, 1295, 0], r: i ? r1 : r0, axis: 'x', slope: side * -99, tone }))
  skin(5, i => ({ c: [424 + i * 5, 1290, 0], r: [.1, 7, 9, 11, 12][i], axis: 'x', slope: 0, tone: 1 }))
  skin(60, i => { const z = i / 59 * 2 - 1; return { c: [434, 1112 + 58 * (1 - z * z) + 6, z * 700], r: 7 - 2 * z, axis: 'z', slope: 0, tone: -.95 } })
  return { at: new Float32Array(at), face: new Float32Array(face), index: new Uint16Array(index) }
}

const SHEET = [1408, 1984], RECT = { dome: [0, 0, 1400, 702], far: [0, 708, 900, 128], crane: [906, 708, 420, 302], hills: [0, 1016, 1100, 151], boat: [0, 1173, 360, 346], pine: [366, 1173, 720, 811] } as Record<string, readonly number[]>
/** kind: 0 stands still, 1 the boat, 2 and up a crane. x and width in half-heights on the screen; the foot stands at y. */
interface Part { of: string; x: number; y: number; width: number; z: number; share: number; kind: number; tone: number; flip?: boolean }
const WATER = -.34
function parts(aspect: number): Part[] {
  const a = aspect, wide = a > .8
  return wide ? [
    { of: 'far', x: -.25 * a, y: WATER + .1, width: 2.5 * a, z: -4.2, share: .13, kind: 0, tone: .5 },
    { of: 'hills', x: -.62 * a, y: WATER + .02, width: 1.3 * a, z: -2.4, share: .10, kind: 0, tone: .75 },
    { of: 'dome', x: .52 * a, y: WATER - .06, width: 1.32 * a, z: -1.5, share: .42, kind: 0, tone: 1 },
    { of: 'pine', x: -.72 * a, y: -.78, width: 1.12, z: .45, share: .17, kind: 0, tone: 1 },
    { of: 'boat', x: -.10 * a, y: WATER - .13, width: .3, z: .1, share: .055, kind: 1, tone: 1 },
    { of: 'crane', x: -.16 * a, y: .5, width: .36, z: .2, share: .045, kind: 2, tone: 1 },
    { of: 'crane', x: .06 * a, y: .7, width: .24, z: -.5, share: .025, kind: 3, tone: .85 },
    { of: 'crane', x: -.36 * a, y: .72, width: .19, z: -.8, share: .02, kind: 4, tone: .75 },
  ] : [
    { of: 'far', x: -.1 * a, y: WATER + .14, width: 3.4 * a, z: -4.2, share: .13, kind: 0, tone: .5 },
    { of: 'hills', x: -.6 * a, y: WATER + .03, width: 2.4 * a, z: -2.4, share: .09, kind: 0, tone: .75 },
    { of: 'dome', x: .52 * a, y: WATER - .03, width: 2.7 * a, z: -1.5, share: .42, kind: 0, tone: 1 },
    { of: 'pine', x: -.52 * a, y: -.86, width: 1.35 * a, z: .4, share: .18, kind: 0, tone: 1 },
    { of: 'boat', x: .52 * a, y: WATER - .15, width: .42 * a, z: .1, share: .06, kind: 1, tone: 1 },
    { of: 'crane', x: .1 * a, y: .42, width: .6 * a, z: .2, share: .05, kind: 2, tone: 1 },
    { of: 'crane', x: -.45 * a, y: .6, width: .42 * a, z: -.5, share: .03, kind: 3, tone: .85 },
  ]
}

/** Picks places on a picture, darker places more often. */
function sampler(data: Uint8ClampedArray, stride: number, [x0, y0, w, h]: readonly number[]) {
  const sums = new Float32Array(w * h); let sum = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { sum += (data[((y0 + y) * stride + x0 + x) * 4] / 255) ** 1.35; sums[y * w + x] = sum }
  return (random: () => number) => {
    const want = random() * sum; let low = 0, high = w * h - 1
    while (low < high) { const mid = (low + high) >> 1; if (sums[mid] < want) low = mid + 1; else high = mid }
    const x = low % w, y = (low - x) / w
    return [(x + random()) / w, (y + random()) / h, data[((y0 + y) * stride + x0 + x) * 4] / 255] as const
  }
}

export function shape(count: number, picture: HTMLImageElement, aspect: number, distance: number): Shapes {
  const random = dice(11), portrait = aspect < .8, out: Shapes = { haegeum: new Float32Array(count * 4), faces: new Float32Array(count * 3), land: new Float32Array(count * 4), kind: new Float32Array(count), name: new Float32Array(count * 4), seed: Float32Array.from({ length: count * 4 }, random), prints: { at: new Float32Array(0), uv: new Float32Array(0), kind: new Float32Array(0) }, lettering: document.createElement('canvas'), board: [1, 1] }
  for (let i = 0; i < count; i++) { const [x, y, z, nx, ny, nz, tone] = haegeum(random); out.haegeum.set([(x - 520) / 843, (765 - y) / 843, z / 843, tone], i * 4); out.faces.set([nx, -ny, nz], i * 3) }

  const canvas = document.createElement('canvas'), c = canvas.getContext('2d', { willReadFrequently: true })!
  canvas.width = picture.naturalWidth; canvas.height = picture.naturalHeight; c.drawImage(picture, 0, 0)
  let data = c.getImageData(0, 0, canvas.width, canvas.height).data, stride = canvas.width, first = 0
  const corners: number[] = [], places: number[] = [], kinds: number[] = []
  for (const part of parts(aspect)) {
    const at = sampler(data, stride, RECT[part.of]), [, , w, h] = RECT[part.of], far = (distance - part.z) / distance, last = Math.min(count, first + Math.round(part.share * count)), height = part.width * h / w
    for (let i = first; i < last; i++) {
      const [u, v, dark] = at(random), mirrored = part.kind < 2 && random() < .24, up = (1 - v) * height
      const y = mirrored ? part.y - up * .62 - .012 : part.y + up
      out.land.set([(part.x + (u - .5) * part.width) * far, y * far, part.z, dark * part.tone * (mirrored ? .36 : 1)], i * 4)
      out.kind[i] = part.kind + (mirrored ? .5 : 0)
    }
    first = last
    if (part.kind > 1) continue
    // The painting itself, and under it the water's copy, wider than it is dark.
    const [rx, ry] = RECT[part.of], l = part.x - part.width / 2, right = l + part.width
    for (const copy of [0, 1]) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) {
      corners.push((u ? right : l) * far, (copy ? part.y - v * height * .62 - .012 : part.y + v * height) * far, part.z, part.tone * (copy ? .30 : 1))
      places.push((rx + u * w) / SHEET[0], (ry + (1 - v) * h) / SHEET[1]); kinds.push(part.kind + copy * .5)
    }
  }
  for (let i = first; i < count; i++) { out.land.set([(random() * 2 - 1) * aspect * 1.2, WATER - random() * .5, random() * .8 - .6, .16], i * 4); out.kind[i] = .5 }

  out.prints = { at: new Float32Array(corners), uv: new Float32Array(places), kind: new Float32Array(kinds) }
  const words = portrait ? ['CHO', 'YOUN', 'KYOUNG'] : ['CHO YOUN', 'KYOUNG'], W = 1400, H = Math.round(W / (portrait ? 1.05 : 2.1))
  const pad = out.lettering, c2 = pad.getContext('2d', { willReadFrequently: true })!; c2.canvas.width = W; c2.canvas.height = H; c2.fillStyle = '#000'; c2.fillRect(0, 0, W, H); c2.fillStyle = '#fff'; c2.textAlign = 'center'; c2.font = "500 300px 'Cormorant Lab'"
  const size = 300 * Math.min(W * .97 / Math.max(...words.map(word => c2.measureText(word).width)), H * .98 / words.length / 230); c2.font = `500 ${size}px 'Cormorant Lab'`
  words.forEach((word, i) => c2.fillText(word, W / 2, H / 2 + (i - (words.length - 1) / 2) * size * .84 + size * .31))
  data = c2.getImageData(0, 0, W, H).data; stride = W
  const letters = sampler(data, stride, [0, 0, W, H]), width = Math.min(aspect * 1.72, 2.5), height = width * H / W; out.board = [width, height]
  for (let i = 0; i < count; i++) {
    const [u, v] = letters(random), stray = i % 16 === 0, far = random() ** 2
    out.name.set([(u - .5) * width + (stray ? (random() - .5) * .5 * far : 0), (.5 - v) * height + (stray ? -random() * .5 * far : 0), (random() - .5) * .09, stray ? .3 : 1], i * 4)
  }
  return out
}
