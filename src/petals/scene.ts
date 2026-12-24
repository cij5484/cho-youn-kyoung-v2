import { BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, DataTexture, FloatType, GLSL3, HalfFloatType, InstancedBufferGeometry, LinearFilter, Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RGBAFormat, Scene, Vector2, Vector4, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { breath } from '../gl/breath.ts'
import type { Hand } from '../gl/hand.ts'
import type { StageScene } from '../gl/stage.ts'
import { fly, ink, lettering, paint, petal, trace, vertex } from './shaders.ts'

/** How far the eye is from the paper, and the paper round the lettering that takes part, in sizes of the lettering. */
const EYE = 4.6, MARGIN = .12
const blend = { transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const
/** The same garden every time. */
function random(seed: number) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

export function createPetals(renderer: WebGLRenderer, hand: Hand, host: HTMLElement, heading: HTMLElement): StageScene {
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) throw new Error('No place to keep the petals')
  renderer.autoClear = false
  let width = 1, height = 1, em = 1, time = 0, rest = 1.5, front = 99, gusts = 0, blow = 0, written = false, gone = false, held = false, x0 = 0, y0 = 0, seenFor = 0
  const canvas = document.createElement('canvas'), letters = new CanvasTexture(canvas); letters.generateMipmaps = false; letters.minFilter = LinearFilter
  const name = new Vector4(0, 0, 1, 1), view = new Vector4(1, 1, EYE, 1), middle = new Vector2(), box = new Vector2(1, 1), shown = new Vector2(0, 1), stroke = new Vector4(9, 9, 9, 9), push = new Vector2()
  const field = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })
  const flock = () => new WebGLRenderTarget(1, 1, { count: 2, type: HalfFloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false })
  let bare = field(), bareNext = field(), air = flock(), airNext = flock(), homes = new DataTexture(new Float32Array(4), 1, 1, RGBAFormat, FloatType)
  const u = { name: { value: name }, view: { value: view }, middle: { value: middle }, box: { value: box }, shown: { value: shown }, em: { value: 1 }, time: { value: 0 }, dt: { value: 0 }, stroke: { value: stroke }, push: { value: push }, gust: { value: 0 }, bare: { value: bare.texture }, places: { value: air.textures[0] }, speeds: { value: air.textures[1] }, homes: { value: homes }, across: { value: 1 }, letters: { value: letters } }
  const raw = (vertexShader: string, fragmentShader: string, more: object = {}, look: object = { depthTest: false, depthWrite: false }) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...u, ...more }, ...look })
  const sheet = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), square = new PlaneGeometry(2, 2)
  const tracing = raw(vertex, trace, { before: { value: bare.texture }, front: { value: 99 }, part: { value: 0 }, force: { value: 0 } }), flying = raw(vertex, fly)
  const written_ = raw(lettering, ink, {}, blend), shadow = raw(petal, paint, { shade: { value: 1 } }, { ...blend, side: 2 }), colour = raw(petal, paint, { shade: { value: 0 } }, { ...blend, side: 2 })
  // A small petal needs few corners, and its soft shadow only four.
  const bunch = (shape: PlaneGeometry) => { const many = new InstancedBufferGeometry(); many.setIndex(shape.index); many.setAttribute('position', shape.getAttribute('position')); many.instanceCount = 0; return many }
  const bend = new PlaneGeometry(2, 2, 2, 3), many = bunch(bend), shades = bunch(square)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new Scene(), one = new Scene(), two = new Scene()
  const add = (to: Scene, geometry: BufferGeometry, material: RawShaderMaterial, order = 0) => { const mesh = new Mesh(geometry, material); mesh.frustumCulled = false; mesh.renderOrder = order; to.add(mesh) }
  add(one, sheet, tracing); add(two, sheet, flying); add(scene, square, written_, 0); add(scene, shades, shadow, 1); add(scene, many, colour, 2)

  function empty(...targets: WebGLRenderTarget[]) { for (const target of targets) { renderer.setRenderTarget(target); renderer.clear() } renderer.setRenderTarget(null) }
  /** Reads the lettering where the page has set it, and gives every petal a place in it. */
  function write() {
    if (gone || width < 2) return
    const frame = host.getBoundingClientRect(), css = getComputedStyle(heading), glyphs = [...heading.querySelectorAll<HTMLElement>('[data-outro-glyph]')], c = canvas.getContext('2d', { willReadFrequently: true })!
    em = parseFloat(css.fontSize)
    const set = glyphs.map(glyph => {
      const at = glyph.getBoundingClientRect(), own = getComputedStyle(glyph), font = `${own.fontWeight} ${own.fontSize} ${own.fontFamily}`; c.font = font
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText(glyph.textContent!)
      return { text: glyph.textContent!, font, x: at.left - frame.left, y: at.top - frame.top + (at.height - up - down) / 2 + up, right: at.right - frame.left, size: parseFloat(own.fontSize) }
    })
    const left = Math.floor(Math.min(...set.map(g => g.x)) - em * MARGIN), right = Math.max(...set.map(g => g.right)) + em * MARGIN, top = Math.floor(Math.min(...set.map(g => g.y - g.size * .70)) - em * MARGIN), foot = Math.max(...set.map(g => g.y)) + em * (MARGIN + .04)
    const w = Math.ceil((right - left) / 2) * 2, h = Math.ceil((foot - top) / 2) * 2, k = Math.min(1.5, Math.max(1, devicePixelRatio)); middle.set(width / 2, top + h / 2)
    name.set((left - middle.x) / em, -h / 2 / em, w / em, h / em); view.set(width / 2 / em, (height - middle.y) / em, EYE, middle.y / em)
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height); c.setTransform(k, 0, 0, k, -left * k, -top * k); c.fillStyle = '#fff'
    for (const glyph of set) { c.font = glyph.font; c.fillText(glyph.text, glyph.x, glyph.y) }
    letters.dispose(); letters.needsUpdate = true
    // Two and a half thousand on a phone, up to five on a wide screen; one in sixty never settles.
    const small = width < 700, across = small ? 52 : 74, count = across * across, data = new Float32Array(count * 4), next = random(7), pixels = c.getImageData(0, 0, canvas.width, canvas.height).data, W = canvas.width, H = canvas.height
    const inked = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && pixels[(Math.round(y) * W + Math.round(x)) * 4] > 120, step = em * k * .008
    for (let i = 0; i < count; i++) {
      if (i % 60 === 0) { data.set([(next() - .5) * 2 * view.x, view.w - next() * (view.w + view.y), -.03, next()], i * 4); continue }
      let x = 0, y = 0, tries = 0
      do { x = next() * W; y = next() * H } while (!inked(x, y) && ++tries < 400)
      let room = 1; while (room < 8 && [0, 1, 2, 3, 4, 5, 6, 7].every(a => inked(x + Math.cos(a * Math.PI / 4) * room * step, y + Math.sin(a * Math.PI / 4) * room * step))) room++
      data.set([name.x + x / W * name.z, name.y + (1 - y / H) * name.w, .013 + Math.min(room, 6) * .0042, next()], i * 4)
    }
    homes.dispose(); homes = new DataTexture(data, across, across, RGBAFormat, FloatType); homes.needsUpdate = true; u.homes.value = homes; u.across.value = across; many.instanceCount = shades.instanceCount = count
    for (const target of [air, airNext]) target.setSize(across, across)
    for (const target of [bare, bareNext]) target.setSize(Math.round(name.z / .04), Math.round(name.w / .04))
    empty(air, airNext, bare, bareNext); u.em.value = em; written = true; front = 99; rest = Math.max(rest, 1.2)
  }
  const face = getComputedStyle(heading); let waiting = 0
  const set = document.fonts.load(`${face.fontWeight} 80px ${face.fontFamily}`, 'CHOYUNKG').catch(() => undefined)

  /** A place in the window as a place on the paper. */
  const point = (frame: DOMRect) => [((hand.x + 1) / 2 * innerWidth - frame.left - middle.x) / em, (middle.y - (1 - hand.y) / 2 * innerHeight + frame.top) / em] as const
  return {
    compile() { for (const each of [one, two, scene]) renderer.compile(each, camera) },
    loading: () => !written,
    resize(w, h) {
      if (w === width && h === height) return
      width = w; height = h; box.set(w, h); clearTimeout(waiting); void set.then(() => { waiting = window.setTimeout(write, written ? 160 : 0) })
    },
    frame(dt) {
      renderer.setRenderTarget(null); renderer.clear()
      if (!written) return true
      const frame = host.getBoundingClientRect(), centre = frame.top + middle.y, seen = centre > innerHeight * .12 && centre < innerHeight * .88
      time += dt; seenFor = seen ? seenFor + dt : 0
      // The wind waits until the name has been read.
      if (front > 9) { if (seen && seenFor > 1) rest -= dt; if (rest <= 0) { front = name.x - .6; gusts++; rest = 19 } }
      else { front += dt * 2.6; if (front > name.x + name.z + 2.6) front = 99 }
      blow += ((front < 9 ? 1 : 0) - blow) * (1 - Math.exp(-dt * (front < 9 ? 3 : .7)))
      const [x, y] = point(frame), on = hand.on && !hand.covered(), moved = on && held ? Math.hypot(x - x0, y - y0) : 0
      if (moved > 0 && moved < 1.5 && dt > 0) { stroke.set(x0, y0, x, y); push.set((x - x0) / dt, (y - y0) / dt).clampLength(0, 5); tracing.uniforms.force.value = Math.min(1, moved * 9) } else { stroke.set(99, 99, 99, 99); push.set(0, 0); tracing.uniforms.force.value = 0 }
      push.multiplyScalar(Math.min(1, dt * 12)); held = on; x0 = x; y0 = y
      u.dt.value = dt; u.time.value = time; u.gust.value = Math.min(1.2, blow + .22 * breath(time))
      tracing.uniforms.front.value = front; tracing.uniforms.part.value = gusts % 2 ? 0 : .5; tracing.uniforms.before.value = bare.texture
      renderer.setRenderTarget(bareNext); renderer.render(one, camera); [bare, bareNext] = [bareNext, bare]; u.bare.value = bare.texture
      u.places.value = air.textures[0]; u.speeds.value = air.textures[1]
      renderer.setRenderTarget(airNext); renderer.render(two, camera); [air, airNext] = [airNext, air]; u.places.value = air.textures[0]; u.speeds.value = air.textures[1]
      // The end of the page is taller than the window; what lies well outside it is not drawn.
      const spare = innerHeight * .3, top = Math.max(0, -frame.top - spare), foot = Math.min(height, innerHeight - frame.top + spare); shown.set(top, foot)
      renderer.setRenderTarget(null)
      if (foot > top) { renderer.setScissorTest(true); renderer.setScissor(0, height - foot, width, foot - top); renderer.render(scene, camera); renderer.setScissorTest(false) }
      return !hand.covered()
    },
    dispose() { gone = true; clearTimeout(waiting); for (const each of [bare, bareNext, air, airNext, homes, letters, sheet, square, bend, many, shades, tracing, flying, written_, shadow, colour]) each.dispose() },
  }
}
