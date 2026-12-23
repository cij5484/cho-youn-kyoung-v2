import { CanvasTexture, DataTexture, BufferAttribute, BufferGeometry, FloatType, GLSL3, HalfFloatType, LinearMipmapLinearFilter, Mesh, NearestFilter, OrthographicCamera,
  PerspectiveCamera, RGBAFormat, Scene, ShaderMaterial, TextureLoader, Vector2, WebGLRenderTarget, type WebGLRenderer } from 'three'
import type { StageScene } from '../../src/gl/stage.ts'
import photoUrl from '../../src/haegeum/assets/haegeum-playing.webp'
import { loudness, type Hand } from './listen.ts'

/** ?at=4 lets it hang four seconds before the first picture, for photographs. */
const SETTLE = Number(new URLSearchParams(location.search).get('at')) || 0
/** The cloth is this much wider than what it covers; the surplus becomes folds. */
const FULL = 1.34, SKY = 1.12, mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (t: number) => t * t * (3 - 2 * t)
const clamp = (x: number) => Math.min(1, Math.max(0, x))

/** Gold leaf (red) and the woven pattern (green), as they lie on the flat cloth. */
function draw(width: number, height: number, portrait: boolean) {
  const canvas = document.createElement('canvas'), tall = portrait ? 2048 : 1536, k = tall / height
  canvas.height = tall; canvas.width = Math.min(4096, Math.round(width * k))
  const c = canvas.getContext('2d')!, w = canvas.width, unit = tall / 1000
  c.globalCompositeOperation = 'lighter'
  // woven clouds and blossoms, scattered in rows
  const blossom = (x: number, y: number, r: number, color: string, lines = false) => {
    c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = color; c.lineWidth = Math.max(1.2, r * .07)
    for (let ring = 0; ring < (lines ? 3 : 2); ring++) for (let i = 0, n = ring === 2 ? 16 : 8; i < n; i++) {
      c.save(); c.rotate((i + ring * .5) / n * Math.PI * 2); c.beginPath()
      const from = r * [.24, .5, .82][ring], to = r * [.62, .96, 1][ring], half = r * [.15, .16, .05][ring]
      c.moveTo(from, 0); c.bezierCurveTo(mix(from, to, .3), half * 1.5, to, half * 1.3, to, 0); c.bezierCurveTo(to, -half * 1.3, mix(from, to, .3), -half * 1.5, from, 0)
      if (lines && ring === 1) c.stroke(); else c.fill()
      c.restore()
    }
    c.beginPath(); c.arc(0, 0, r * .17, 0, 7); c.fill(); c.restore()
  }
  const step = 150 * unit
  for (let row = 0, y = step * .4; y < tall; row++, y += step * .8) for (let x = (row % 2 ? .5 : 0) * step; x < w + step; x += step) blossom(x, y, step * (row % 2 ? .27 : .2), '#0a0')
  // the name
  const words = portrait ? ['CHO', 'YOUN', 'KYOUNG'] : ['CHO YOUN', 'KYOUNG']
  c.fillStyle = '#f00'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  let size = 400 * unit
  c.font = `${portrait ? 600 : 500} ${size}px 'Cormorant Lab'`
  size *= Math.min(1, w * (portrait ? .57 : .7) / Math.max(...words.map(word => c.measureText(word).width))); c.font = `${portrait ? 600 : 500} ${size}px 'Cormorant Lab'`
  words.forEach((word, i) => c.fillText(word, w / 2, tall * .47 + (i - (words.length - 1) / 2 + .32) * size * .86))
  // a border of gold blossoms along the hem and up both edges, the way skirts are stamped
  const band = 74 * unit, edge = (length: number, place: (at: number) => void) => { const n = Math.round(length / (band * 1.04)); for (let i = 0; i < n; i++) place((i + .5) * length / n) }
  c.strokeStyle = '#f00'; c.lineWidth = 2.6 * unit
  for (const inset of [13, 20, 104, 111].map(v => v * unit)) c.strokeRect(inset, -99, w - inset * 2, tall + 99 - inset)
  edge(w - band * 1.6, at => blossom(at + band * .8, tall - 62 * unit, band * .46, '#f00', true))
  for (const x of [62 * unit, w - 62 * unit]) edge(tall - band * 1.6, at => blossom(x, at, band * .46, '#f00', true))
  const texture = new CanvasTexture(canvas)
  texture.minFilter = LinearMipmapLinearFilter; texture.anisotropy = 8; texture.flipY = false
  return texture
}

const vertex = /* glsl */`
precision highp float; precision highp int;
uniform sampler2D uCloth; uniform ivec2 uGrid; uniform vec2 uShift; uniform float uAspect;
out vec3 vAt, vRight, vDown; out vec2 vUv; out float vDeep;
vec4 weigh(float t) { float s = 1. - t; return vec4(s * s * s, 4. - 6. * t * t + 3. * t * t * t, 4. - 6. * s * s + 3. * s * s * s, t * t * t) / 6.; }
vec4 slope(float t) { float s = 1. - t; return vec4(-s * s, 3. * t * t - 4. * t, -3. * s * s + 4. * s, t * t) * .5; }
void main() {
  // The few threads that are worked out carry a smooth cloth between them.
  vec2 g = position.xy * vec2(uGrid - 1); ivec2 i = ivec2(min(floor(g), vec2(uGrid - 2))); vec2 f = g - vec2(i); vec4 a = weigh(f.x), b = weigh(f.y), da = slope(f.x), db = slope(f.y);
  vec3 at = vec3(0.), right = vec3(0.), down = vec3(0.); float round_ = 0.;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    ivec2 q = i + ivec2(x, y) - 1, c = clamp(q, ivec2(0), uGrid - 1), m = clamp(2 * c - q, ivec2(0), uGrid - 1);
    vec4 s = texelFetch(uCloth, c, 0); vec3 v = s.xyz; if (q != c) v += v - texelFetch(uCloth, m, 0).xyz;
    at += v * a[x] * b[y]; right += v * da[x] * b[y]; down += v * a[x] * db[y]; round_ += s.w * a[x] * b[y];
  }
  vAt = at; vRight = right; vDown = down; vUv = position.xy; vDeep = round_;
  vec4 p = projectionMatrix * viewMatrix * vec4(at, 1.); p.xy += uShift * vec2(1. / uAspect, 1.) * p.w; gl_Position = p;
}`
const silk = /* glsl */`
precision highp float;
uniform sampler2D uArt; uniform vec3 uEye; uniform float uTime, uLoud; uniform vec2 uSize;
in vec3 vAt, vRight, vDown; in vec2 vUv; in float vDeep; out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
float cloud(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/** The studio the silk hangs in: two tall windows and a pale floor. */
float studio(vec3 r) {
  float left = smoothstep(.5, .0, abs(r.x + .62)) * smoothstep(-.35, .25, r.y), right = smoothstep(.16, .0, abs(r.x - .8)) * smoothstep(-.8, .1, r.y), above = smoothstep(.45, 1., r.y);
  return (left * 1.5 + right * 1.9 + above * .8 + .10 + .16 * smoothstep(-.2, -1., r.y)) * smoothstep(-.5, .5, r.z + .35);
}
void main() {
  vec3 T = normalize(vRight), B = normalize(vDown), N = normalize(cross(vDown, vRight)), V = normalize(uEye - vAt);
  if (dot(N, V) < 0.) N = -N;
  vec4 art = texture(uArt, vUv); vec2 thread = vUv * uSize;
  // Hand-reeled silk: thicker threads run across it in uneven bands.
  float slub = cloud(vec2(thread.x * 1.3, thread.y * 92.)) * .55 + cloud(vec2(thread.x * .5 + 9., thread.y * 31.)) * .45, band = cloud(vec2(thread.x * .35, thread.y * 6.5 + 3.)), weave = art.g * 1.5;
  N = normalize(N + B * (slub - .5) * .16);
  vec3 L1 = normalize(vec3(-.62, .7, .75)), L2 = normalize(vec3(.85, .15, .5)); float d1 = max(dot(N, L1), 0.), d2 = max(dot(N, L2), 0.), nv = max(dot(N, V), 0.);
  // Satin shines along its threads: a long streak across a fold instead of a spot.
  vec3 H1 = normalize(L1 + V), H2 = normalize(L2 + V); float s1 = sqrt(max(0., 1. - pow(dot(T, H1), 2.))), n1 = max(dot(N, H1), 0.), n2 = max(dot(N, H2), 0.);
  float sheen = pow(n1, 9.) * s1 * .9 + pow(n1, 44.) * .55 + pow(n2, 14.) * .5, rim = pow(1. - nv, 3.);
  float deep = clamp(.62 + vDeep * 7., .16, 1.18), room = studio(reflect(-V, N));
  // Two colours of thread: blue shows where the cloth turns away, violet where it faces you.
  vec3 warp = mix(vec3(.070, .020, .200), vec3(.205, .050, .420), smoothstep(.15, .95, nv)), body = warp * (.75 + .55 * band);
  vec3 lit = body * (.10 + .95 * d1 + .38 * d2) + vec3(.50, .29, .88) * (sheen * (.30 + .62 * slub + .30 * band) * (1. - .45 * weave) + weave * (.05 + .22 * room)) + vec3(.34, .20, .62) * room * .30 + vec3(.40, .30, .80) * rim * .14;
  lit *= deep;
  // Gold leaf lies on top, cracked where the cloth bends.
  float crack = cloud(thread * 95.) * .6 + cloud(thread * 210.) * .4, leaf = smoothstep(.35, .62, art.r) * smoothstep(.13, .27, crack + .06), dent = cloud(thread * 26.) - .5;
  vec3 G = normalize(N + T * dent * .22 + B * (cloud(thread * 26. + 40.) - .5) * .22); float shine = studio(reflect(-V, G)), glint = pow(max(dot(G, H1), 0.), 26.);
  vec3 gold = vec3(1., .68, .30) * (.24 + .30 * max(dot(G, L1), 0.) + .74 * shine) + vec3(1., .86, .56) * glint * .85; gold *= clamp(deep + .12, .25, 1.15);
  lit = mix(lit, gold, leaf * .97); lit *= 1. + .12 * uLoud;
  lit = lit * (1. + lit * .18) / (1. + lit * .72); color = vec4(pow(lit * 1.12, vec3(1. / 2.2)), 1.);
}`
const shade = `precision highp float; out vec4 color; void main() { color = vec4(1.); }`
const whole = `out vec2 at; void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`
const behind = /* glsl */`
precision highp float; uniform sampler2D uPhoto, uShadow; uniform vec2 uFit, uMove; uniform float uOpen, uAspect; in vec2 at; out vec4 color;
void main() {
  vec2 q = (at - .5) * uFit * mix(.9, 1., uOpen) + uMove; vec3 c = texture(uPhoto, clamp(q, .002, .998)).rgb; float far = length(at - .5);
  // Left of the photograph there is only the dark behind the cloth.
  c = mix(vec3(.055, .035, .085), c, smoothstep(-.03, .05, q.x));
  // The cloth's shadow, softer the farther it falls.
  float dark = 0.; for (int i = 0; i < 20; i++) { float r = sqrt((float(i) + .5) / 20.), a = float(i) * 2.39996; dark += texture(uShadow, at + (vec2(-.026, .022) + vec2(cos(a), sin(a)) * r * .034) * vec2(1. / uAspect, 1.)).r; }
  color = vec4(c * mix(.72, 1., uOpen) * (1. - far * far * .22) * (1. - dark / 20. * .50), 1.);
}`
const copy = `precision highp float; uniform sampler2D uSheet; in vec2 at; out vec4 color; void main() { color = vec4(texture(uSheet, at).rgb, 1.); }`

export function createSilk(renderer: WebGLRenderer, hand: Hand): StageScene {
  renderer.autoClear = false
  const camera = new PerspectiveCamera(28, 1, .1, 20), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1), far = 1 / Math.tan(14 * Math.PI / 180)
  camera.position.set(0, 0, far); camera.updateMatrixWorld()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let waiting = 1
  const photo = new TextureLoader().load(photoUrl, () => { waiting = 0 }, undefined, () => { waiting = 0 })
  const target = new WebGLRenderTarget(4, 4, { samples: 4, type: HalfFloatType })
  const cloth = { uCloth: { value: null as DataTexture | null }, uGrid: { value: [2, 2] }, uAspect: { value: 1 } }
  const art = { value: null as CanvasTexture | null }, size = new Vector2(), loud = { value: 0 }, time = { value: 0 }
  const face = new ShaderMaterial({ glslVersion: GLSL3, side: 2, vertexShader: vertex, fragmentShader: silk, uniforms: { ...cloth, uShift: { value: new Vector2() }, uArt: art, uEye: { value: camera.position }, uTime: time, uLoud: loud, uSize: { value: size } } })
  const mesh = new Mesh(new BufferGeometry(), face); mesh.frustumCulled = false
  const scene = new Scene(); scene.add(mesh)
  // The same cloth in white, small: the photograph takes its shadow from it.
  const cast = new Mesh(mesh.geometry, new ShaderMaterial({ glslVersion: GLSL3, side: 2, depthTest: false, depthWrite: false, vertexShader: vertex, fragmentShader: shade, uniforms: { ...cloth, uShift: { value: new Vector2() } } })), casting = new Scene(), small = new WebGLRenderTarget(4, 4)
  cast.frustumCulled = false; casting.add(cast)
  const screen = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const page = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) => { const one = new Mesh(screen, new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, vertexShader: whole, fragmentShader, uniforms })); one.frustumCulled = false; const room = new Scene(); room.add(one); return { room, one } }
  const fit = new Vector2(1, 1), move = new Vector2(.5, .5), open = { value: 0 }
  const back = page(behind, { uPhoto: { value: photo }, uShadow: { value: small.texture }, uAspect: cloth.uAspect, uFit: { value: fit }, uMove: { value: move }, uOpen: open }), last = page(copy, { uSheet: { value: target.texture } })

  let nx = 2, ny = 2, aspect = 1, wide = 1, tall = 1, rest = 0, now = new Float32Array(12), before = now.slice(), flatNormal = now.slice(), values = new Float32Array(16), portrait = false
  let progress = 0, clock = 0, owed = 0, shape = '', px = 0, py = 0, touched = 0
  /** The rod: spread over the whole screen at first, at the end gathered beyond its left edge. */
  function rod(i: number, p: number) {
    const u = i / (nx - 1), edge = aspect * SKY, drawn = ease(clamp(p * 1.15)), left = -edge, gathered = portrait ? .02 : Math.max(.17, aspect * .69)
    const right = mix(edge, -aspect + gathered, drawn), folds = mix(portrait ? 3.4 : 6.2, portrait ? 6 : 9, drawn), deep = mix(portrait ? .06 : .075, .085, drawn)
    return [mix(left, right, u), SKY + .02, Math.sin(u * folds * Math.PI * 2 + Math.sin(u * 8.3 + .6) * 1.5) * deep * (.72 + .42 * Math.sin(u * 5.1 + 1)) + .02] as const
  }
  function weave() {
    wide = 2 * aspect * SKY * FULL; tall = SKY * 2 + .12
    const threads = portrait ? 2600 : 4600; rest = Math.sqrt(wide * tall / threads)
    nx = Math.round(wide / rest) + 1; ny = Math.round(tall / rest) + 1; wide = (nx - 1) * rest; tall = (ny - 1) * rest
    now = new Float32Array(nx * ny * 3); flatNormal = new Float32Array(nx * ny * 3); values = new Float32Array(nx * ny * 4)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y, z] = rod(i, progress); now.set([x, y - j * rest, z * (1 + j * .012)], (j * nx + i) * 3) }
    before = now.slice(); cloth.uCloth.value?.dispose()
    const texture = new DataTexture(values, nx, ny, RGBAFormat, FloatType); texture.minFilter = texture.magFilter = NearestFilter; cloth.uCloth.value = texture; cloth.uGrid.value = [nx, ny]; size.set(wide, tall)
    const fine = portrait ? 3 : 4, gx = (nx - 1) * fine + 1, gy = (ny - 1) * fine + 1, corners = new Float32Array(gx * gy * 3), index = new Uint32Array((gx - 1) * (gy - 1) * 6)
    for (let j = 0, k = 0; j < gy; j++) for (let i = 0; i < gx; i++, k += 3) { corners[k] = i / (gx - 1); corners[k + 1] = j / (gy - 1) }
    for (let j = 0, k = 0; j < gy - 1; j++) for (let i = 0; i < gx - 1; i++) { const a = j * gx + i; index.set([a, a + gx, a + 1, a + 1, a + gx, a + gx + 1], k); k += 6 }
    mesh.geometry.dispose(); mesh.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(corners, 3)).setIndex(new BufferAttribute(index, 1)); cast.geometry = mesh.geometry
    art.value?.dispose(); art.value = draw(wide, tall, portrait)
    const began = performance.now(); for (let i = 0; i < 90 + SETTLE * 60; i++) { if (SETTLE) clock += 1 / 60; step(SETTLE > 0) }
    if (SETTLE) console.warn('cloth', nx, ny, ((performance.now() - began) / (90 + SETTLE * 60)).toFixed(2), 'ms')
  }
  function hold(a: number, b: number, length: number, give: number) {
    const dx = now[b] - now[a], dy = now[b + 1] - now[a + 1], dz = now[b + 2] - now[a + 2], d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-6
    const pull = (d - length) / d * .5 * (d > length ? 1 : give)
    now[a] += dx * pull; now[a + 1] += dy * pull; now[a + 2] += dz * pull; now[b] -= dx * pull; now[b + 1] -= dy * pull; now[b + 2] -= dz * pull
  }
  /** One sixtieth of a second. */
  function step(live: boolean) {
    const t = clock, dt2 = 1 / 3600, count = nx * ny, wind = (.8 + 2.2 * loud.value) * (live ? 1 : .4)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 3, l = (j * nx + Math.max(0, i - 1)) * 3, r = (j * nx + Math.min(nx - 1, i + 1)) * 3, u = (Math.max(0, j - 1) * nx + i) * 3, d = (Math.min(ny - 1, j + 1) * nx + i) * 3
      const ax = now[r] - now[l], ay = now[r + 1] - now[l + 1], az = now[r + 2] - now[l + 2], bx = now[d] - now[u], by = now[d + 1] - now[u + 1], bz = now[d + 2] - now[u + 2]
      const x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, n = Math.hypot(x, y, z) || 1
      flatNormal[k] = x / n; flatNormal[k + 1] = y / n; flatNormal[k + 2] = z / n
    }
    const reach = portrait ? .3 : .36, hx = hand.x * aspect, hy = hand.y, vx = hx - px, vy = hy - py; px = hx; py = hy
    touched = hand.on && live ? Math.min(1, touched + .08) : Math.max(0, touched - .05)
    for (let k = 0; k < count * 3; k += 3) {
      if (k < nx * 3) continue
      const x = now[k], y = now[k + 1], z = now[k + 2], low = (SKY - y) / 2.2
      // a gust travels over the cloth and pushes along its own face
      const gust = Math.sin(x * 1.7 - t * 1.25 + y * .9) * .6 + Math.sin(x * 3.9 + t * 1.9 - y * 2.3) * .32 + Math.sin(y * 5.1 - t * 2.4 + x) * .16, force = gust * wind * (.25 + low), side = Math.sin(t * .37) * .25
      const push = flatNormal[k] * side + flatNormal[k + 2] * force
      let fx = flatNormal[k] * push, fy = flatNormal[k + 1] * push - 3.4, fz = flatNormal[k + 2] * push - z * .9
      if (touched) {
        const dx = x - hx, dy = y - hy, near = Math.exp(-(dx * dx + dy * dy) / (reach * reach)) * touched
        if (near > .01) { const speed = Math.min(1, Math.hypot(vx, vy) * 14); fx += vx * 420 * near; fy += vy * 420 * near; fz -= near * (3.2 + 10 * speed) }
      }
      const drag = .984, nxt = x + (x - before[k]) * drag + fx * dt2, nyt = y + (y - before[k + 1]) * drag + fy * dt2, nzt = z + (z - before[k + 2]) * drag + fz * dt2
      before[k] = x; before[k + 1] = y; before[k + 2] = z; now[k] = nxt; now[k + 1] = nyt; now[k + 2] = nzt
    }
    for (let i = 0; i < nx; i++) { const [x, y, z] = rod(i, progress); now[i * 3] = before[i * 3] = x; now[i * 3 + 1] = before[i * 3 + 1] = y; now[i * 3 + 2] = before[i * 3 + 2] = z }
    const across = nx * 3, slant = rest * Math.SQRT2
    for (let pass = 0; pass < 7; pass++) {
      for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = (j * nx + i) * 3
        hold(k - across, k, rest, 1); if (i) hold(k - 3, k, rest, .9)
        if (!(pass & 1)) { if (i) hold(k - across - 3, k, slant, .25); if (i < nx - 1) hold(k - across + 3, k, slant, .25) } else { if (i > 1) hold(k - 6, k, rest * 2, .32); if (j > 1) hold(k - across * 2, k, rest * 2, .2) }
      }
      for (let i = 0; i < nx * 3; i++) now[i] = before[i]
    }
    // Neither the glass in front nor the photograph behind may be passed.
    for (let k = nx * 3; k < count * 3; k += 3) { if (now[k + 2] > .42) now[k + 2] = .42; if (now[k + 2] < -.4) now[k + 2] = -.4 }
  }
  function show() {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const at = j * nx + i, k = at * 3; let sum = 0
      for (const off of [-5, -3, 3, 5]) sum += now[(j * nx + Math.min(nx - 1, Math.max(0, i + off))) * 3 + 2]
      values[at * 4] = now[k]; values[at * 4 + 1] = now[k + 1]; values[at * 4 + 2] = now[k + 2]; values[at * 4 + 3] = now[k + 2] - sum / 4
    }
    cloth.uCloth.value!.needsUpdate = true
  }
  return {
    compile() { renderer.setRenderTarget(target); renderer.compile(scene, camera); renderer.compile(back.room, flat); renderer.setRenderTarget(null); renderer.compile(last.room, flat) },
    loading: () => waiting > 0,
    resize(width, height, ratio) {
      aspect = width / height; portrait = aspect < .8; camera.aspect = aspect; camera.updateProjectionMatrix(); cloth.uAspect.value = aspect
      target.setSize(Math.round(width * ratio), Math.round(height * ratio)); small.setSize(Math.round(200 * aspect), 200)
      const picture = 2 / 3
      if (aspect > picture) { const across = portrait ? 1 : Math.max(1, Math.min(1.45, aspect * .9)); fit.set(across, across * picture / aspect); move.set(1 - across / 2, Math.max(.5, .925 - fit.y / 2)) } else { fit.set(aspect / picture, 1); move.set(.47, .5) }
      const next = `${aspect.toFixed(3)}`
      if (next !== shape) { shape = next; progress = hand.progress; weave(); show() }
    },
    frame(dt) {
      clock += dt; time.value = clock
      loud.value += (loudness(clock + 6) - loud.value) * (1 - Math.exp(-dt * 5))
      progress = still.matches ? hand.progress : progress + (hand.progress - progress) * (1 - Math.exp(-dt * 5)); open.value = ease(clamp(progress * 1.25))
      owed = Math.min(owed + dt, 1 / 24)
      for (let i = 0; owed >= 1 / 61 && i < 2; i++) { step(!still.matches); owed -= 1 / 60 }
      show()
      renderer.setRenderTarget(small); renderer.clear(); renderer.render(casting, camera)
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(back.room, flat); renderer.render(scene, camera)
      renderer.setRenderTarget(null); renderer.render(last.room, flat)
      return !still.matches || Math.abs(progress - hand.progress) > .001
    },
    dispose() {
      for (const one of [mesh, cast, back.one, last.one]) { one.geometry.dispose(); (one.material as ShaderMaterial).dispose() }
      photo.dispose(); art.value?.dispose(); cloth.uCloth.value?.dispose(); target.dispose(); small.dispose()
    },
  }
}
