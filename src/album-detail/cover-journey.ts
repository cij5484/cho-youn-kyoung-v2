export type Point = { x: number; y: number }
/** Corners in reading order: top left, top right, bottom left, bottom right. */
export type Quad = [Point, Point, Point, Point]
type Box = { x: number; y: number; width: number; height: number }

export const quadOfBox = ({ x, y, width, height }: Box): Quad => [{ x, y }, { x: x + width, y }, { x, y: y + height }, { x: x + width, y: y + height }]

/** Where the four corners of an image really are on screen, however its parents turn it in space. */
export function quadOf(image: HTMLElement): Quad {
  const box = image.getBoundingClientRect(), parent = image.parentElement
  if (!parent || image.offsetParent !== parent) return quadOfBox(box)
  const marks = quadOfBox({ x: image.offsetLeft, y: image.offsetTop, width: image.offsetWidth, height: image.offsetHeight }).map(point => {
    const mark = document.createElement('i')
    mark.style.cssText = `position:absolute;left:${point.x}px;top:${point.y}px;width:0;height:0;margin:0;padding:0;border:0`
    parent.append(mark); return mark
  })
  const quad = marks.map(mark => { const at = mark.getBoundingClientRect(); return { x: at.x, y: at.y } }) as Quad
  marks.forEach(mark => mark.remove())
  // An image that is itself turned does not lie where its parent says.
  const left = Math.min(...quad.map(point => point.x)), top = Math.min(...quad.map(point => point.y))
  return Math.abs(left - box.x) < 3 && Math.abs(top - box.y) < 3 ? quad : quadOfBox(box)
}

/** The CSS matrix that lays a width by height box, origin at its top left, on the four corners. */
export function quadMatrix([a, b, c, d]: Quad, width: number, height: number) {
  const x1 = b.x - d.x, x2 = c.x - d.x, x3 = a.x - b.x + d.x - c.x, y1 = b.y - d.y, y2 = c.y - d.y, y3 = a.y - b.y + d.y - c.y
  const det = x1 * y2 - x2 * y1, g = (x3 * y2 - x2 * y3) / det, h = (x1 * y3 - x3 * y1) / det
  const row = [(b.x - a.x + g * b.x) / width, (b.y - a.y + g * b.y) / width, 0, g / width, (c.x - a.x + h * c.x) / height, (c.y - a.y + h * c.y) / height, 0, h / height, 0, 0, 1, 0, a.x, a.y, 0, 1]
  return `matrix3d(${row.map(value => +value.toFixed(8)).join(',')})`
}

export const mixQuad = (from: Quad, to: Quad, t: number) => from.map((point, i) => ({ x: point.x + (to[i].x - point.x) * t, y: point.y + (to[i].y - point.y) * t })) as Quad
const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2

export function flight(from: Quad, to: Quad, width: number, height: number): Keyframe[] {
  return Array.from({ length: 25 }, (_, i) => ({ transform: quadMatrix(mixQuad(from, to, ease(i / 24)), width, height) }))
}

function grain(x: number, y: number) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j))
  return (grain(i, j) * (1 - u) + grain(i + 1, j) * u) * (1 - v) + (grain(i, j + 1) * (1 - u) + grain(i + 1, j + 1) * u) * v
}

/** Wet ink runs out from the edges of the cover and leaves fresh paper behind it. */
export function createInkSheet(cover: Box, paper: [number, number, number]) {
  const canvas = document.createElement('canvas'), k = Math.min(1, Math.sqrt(150_000 / (innerWidth * innerHeight)))
  const width = canvas.width = Math.ceil(innerWidth * k), height = canvas.height = Math.ceil(innerHeight * k)
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:899;pointer-events:auto'
  const context = canvas.getContext('2d')!, image = context.createImageData(width, height), pixels = new Uint32Array(image.data.buffer)
  const arrival = new Float32Array(width * height), depth = new Float32Array(width * height)
  const cx = cover.x + cover.width / 2, cy = cover.y + cover.height / 2, reach = Math.hypot(innerWidth, innerHeight) * .5
  let last = 0
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = i / k, y = j / k, out = Math.hypot(Math.max(0, Math.abs(x - cx) - cover.width / 2), Math.max(0, Math.abs(y - cy) - cover.height / 2)) / reach, at = j * width + i
    const run = (noise(x / 150, y / 150) - .5) * .62 + (noise(x / 46 + 9, y / 46) - .5) * .26 + (noise(x / 13, y / 17 + 5) - .5) * .09
    arrival[at] = out + run * Math.min(1, .12 + out * 1.7); depth[at] = .55 + .75 * noise(x / 60 + 3, y / 60 + 7) + .2 * (grain(i, j) - .5)
    if (arrival[at] > last) last = arrival[at]
  }
  const [r, g, b] = paper, WET = .105
  return {
    canvas,
    draw(progress: number) {
      const front = progress * (last + WET * 2)
      for (let at = 0; at < arrival.length; at++) {
        const past = front - arrival[at]
        if (past <= 0) { pixels[at] = 0; continue }
        // The very edge carries most pigment; behind it the ink sinks away.
        const wet = past / WET, edge = Math.min(1, wet * 5), ink = wet >= 2 ? 0 : Math.min(.9, depth[at] * (.34 * Math.max(0, 1 - wet / 2) ** 1.4 + .62 * Math.exp(-((wet - .16) ** 2) / .014)))
        const lay = Math.min(1, wet * 1.1), a = Math.max(edge * ink, lay), of = a ? Math.min(1, edge * ink / a) : 0
        pixels[at] = (a * 255 | 0) << 24 | (b + (38 - b) * of | 0) << 16 | (g + (30 - g) * of | 0) << 8 | (r + (32 - r) * of | 0)
      }
      context.putImageData(image, 0, 0)
    },
  }
}
