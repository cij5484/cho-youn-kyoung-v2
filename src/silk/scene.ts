import { DataTexture, BufferAttribute, BufferGeometry, FloatType, GLSL3, HalfFloatType, Mesh, NearestFilter, NoBlending, OrthographicCamera,
  PerspectiveCamera, RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type WebGLRenderer } from 'three'
import type { StageScene } from '../gl/stage.ts'
import { breath } from '../gl/breath.ts'
import type { Hand } from '../gl/hand.ts'
import { createLetters } from './letters.ts'
import { behind, copy, shade, silk, vertex, whole } from './shaders.ts'

/** The cloth is this much wider than what it covers; the surplus becomes folds. */
const FULL = 1.34, SKY = 1.12, mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (t: number) => t * t * (3 - 2 * t)
const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function createSilk(renderer: WebGLRenderer, hand: Hand, poster: HTMLElement): StageScene {
  renderer.autoClear = false
  const camera = new PerspectiveCamera(28, 1, .1, 20), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1), far = 1 / Math.tan(14 * Math.PI / 180)
  camera.position.set(0, 0, far); camera.updateMatrixWorld()
  const target = new WebGLRenderTarget(4, 4, { samples: 4, type: HalfFloatType })
  const cloth = { uCloth: { value: null as DataTexture | null }, uGrid: { value: [2, 2] }, uAspect: { value: 1 } }
  const letters = createLetters(poster), size = new Vector2(), pixels = new Vector2(), loud = { value: 0 }, high = { value: .1 }
  const face = new ShaderMaterial({ glslVersion: GLSL3, side: 2, vertexShader: vertex, fragmentShader: silk, uniforms: { ...cloth, uShift: { value: new Vector2() }, uWords: { value: letters.texture }, uShift3: { value: letters.shift }, uPixels: { value: pixels }, uEye: { value: camera.position }, uLoud: loud, uHigh: high, uSize: { value: size } } })
  const mesh = new Mesh(new BufferGeometry(), face); mesh.frustumCulled = false
  const scene = new Scene(); scene.add(mesh)
  // The same cloth in white, small: the page takes its shadow from it.
  const cast = new Mesh(mesh.geometry, new ShaderMaterial({ glslVersion: GLSL3, side: 2, depthTest: false, depthWrite: false, vertexShader: vertex, fragmentShader: shade, uniforms: { ...cloth, uShift: { value: new Vector2() } } })), casting = new Scene(), small = new WebGLRenderTarget(4, 4)
  cast.frustumCulled = false; casting.add(cast)
  const screen = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const page = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) => { const one = new Mesh(screen, new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: NoBlending, vertexShader: whole, fragmentShader, uniforms })); one.frustumCulled = false; const room = new Scene(); room.add(one); return { room, one } }
  const back = page(behind, { uShadow: { value: small.texture }, uAspect: cloth.uAspect }), last = page(copy, { uSheet: { value: target.texture } })

  let nx = 2, ny = 2, aspect = 1, wide = 1, tall = 1, rest = 0, now = new Float32Array(12), before = now.slice(), flatNormal = now.slice(), values = new Float32Array(16), portrait = false
  let progress = 0, clock = 0, owed = 0, shape = '', px = 0, py = 0, touched = 0, settling = 0
  /** The rod: spread over the whole screen at first, at the end drawn off beyond its left edge. */
  function rod(i: number, p: number) {
    const u = i / (nx - 1), edge = aspect * SKY, drawn = ease(clamp(p * 1.15)), off = portrait ? .75 : .95, left = -edge - off * drawn * drawn
    const right = mix(edge, -aspect - .16, drawn), folds = mix(portrait ? 3.4 : 6.2, portrait ? 6 : 9, drawn), deep = mix(portrait ? .06 : .075, .085, drawn)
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
    settling = 90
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
    // Neither the glass in front nor the page behind may be passed.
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
    loading: () => settling > 0,
    compile() { renderer.setRenderTarget(target); renderer.compile(scene, camera); renderer.compile(back.room, flat); renderer.setRenderTarget(null); renderer.compile(last.room, flat) },
    resize(width, height, ratio) {
      aspect = width / height; portrait = aspect < .8; high.value = portrait ? .086 : .136; camera.aspect = aspect; camera.updateProjectionMatrix(); cloth.uAspect.value = aspect
      target.setSize(Math.round(width * ratio), Math.round(height * ratio)); small.setSize(Math.round(360 * aspect), 360); pixels.set(target.width, target.height); letters.draw()
      const next = `${aspect.toFixed(3)}`
      if (next !== shape) { shape = next; progress = hand.progress(); weave(); show() }
    },
    frame(dt) {
      clock += dt;
      loud.value += (breath(clock) - loud.value) * (1 - Math.exp(-dt * 5))
      const goal = hand.progress(); progress += (goal - progress) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - progress) < .0005) progress = goal
      // Drawn off the screen it needs no work at all.
      const gone = progress === 1; renderer.domElement.style.visibility = gone ? 'hidden' : ''; if (gone) return false
      // The cloth falls into its folds behind the still picture, a little in each frame.
      if (settling) { const until = performance.now() + 9; do step(false); while (--settling && performance.now() < until); show(); if (settling) return true }
      owed = Math.min(owed + dt, 1 / 24)
      for (let i = 0; owed >= 1 / 61 && i < 2; i++) { step(true); owed -= 1 / 60 }
      show(); letters.follow()
      renderer.setRenderTarget(small); renderer.clear(); renderer.render(casting, camera)
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(back.room, flat); renderer.render(scene, camera)
      renderer.setRenderTarget(null); renderer.render(last.room, flat)
      return !hand.covered()
    },
    dispose() {
      for (const one of [mesh, cast, back.one, last.one]) { one.geometry.dispose(); (one.material as ShaderMaterial).dispose() }
      letters.texture.dispose(); cloth.uCloth.value?.dispose(); target.dispose(); small.dispose()
    },
  }
}
