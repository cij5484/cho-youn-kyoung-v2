import { BufferAttribute, BufferGeometry, CanvasTexture, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three'
import { breath } from '../gl/breath.ts'
import type { Hand } from '../gl/hand.ts'
import type { StageScene } from '../gl/stage.ts'
import shapesUrl from '../ink/assets/shapes.webp'
import paperUrl from '../landscape/assets/hanji.webp'
import { picture, step, vertex } from './shaders.ts'

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
/** The stirred water: distances in heights of the eye above it. */
const NEAR = 2, FAR = 10.5, CELL = .032, TICK = 1 / 60

export function createMoonWater(renderer: WebGLRenderer, hand: Hand, host: HTMLElement, address: HTMLElement): StageScene {
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) throw new Error('No surface to stir')
  let waiting = 2, gone = false, width = 1, height = 1, time = 0, owed = 0, wet = false, next = 1.6, unstirred = 0
  const loader = new TextureLoader(), textures: Texture[] = []
  const load = (from: string) => {
    const texture = loader.load(from, () => { waiting--; if (!gone) renderer.initTexture(texture) })
    texture.flipY = false; texture.generateMipmaps = true; texture.minFilter = LinearMipmapLinearFilter; textures.push(texture); return texture
  }
  const paper = load(paperUrl); paper.wrapS = paper.wrapT = RepeatWrapping
  const canvas = document.createElement('canvas'), letters = new CanvasTexture(canvas); letters.flipY = false; letters.generateMipmaps = true; letters.minFilter = LinearMipmapLinearFilter; textures.push(letters)
  const cells = new Vector2(1, 1), reach = new Vector2(1, FAR), box = new Vector2(1, 1), moon = new Vector3(), boat = new Vector4(), crane = new Vector4(), stroke = new Vector4(), press = new Vector2(0, 3.6)
  const surface = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })
  let now = surface(), later = surface()
  const u = { ratio: { value: 1 }, shore: { value: 1 }, focus: { value: 1 }, time: { value: 0 }, loud: { value: 0 }, rise: { value: 0 }, surface: { value: now.texture } }
  const view = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vertex, fragmentShader: picture, depthTest: false, depthWrite: false, uniforms: { ...u, shapes: { value: load(shapesUrl) }, paper: { value: paper }, letters: { value: letters }, box: { value: box }, reach: { value: reach }, cells: { value: cells }, moon: { value: moon }, boat: { value: boat }, crane: { value: crane } } })
  const wave = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vertex, fragmentShader: step, depthTest: false, depthWrite: false, uniforms: { before: { value: now.texture }, cells: { value: cells }, stroke: { value: stroke }, press: { value: press } } })
  const sheet = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const scene = new Scene(), pool = new Scene(), front = new Mesh(sheet, view), below = new Mesh(sheet, wave); front.frustumCulled = below.frustumCulled = false; scene.add(front); pool.add(below)
  let left = 0, top = 0, head = 0, held = false, x0 = 0, y0 = 0

  /** Reads where the page has put the address, and paints it from there. */
  function write() {
    if (gone) return
    const c = canvas.getContext('2d')!, k = Math.min(2, Math.max(1, devicePixelRatio)), frame = host.getBoundingClientRect(), css = getComputedStyle(address), size = parseFloat(css.fontSize)
    canvas.width = Math.round(width * k); canvas.height = Math.round(height * k)
    c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height); c.scale(k, k); c.fillStyle = '#fff'; c.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; c.letterSpacing = css.letterSpacing
    const range = document.createRange(); let foot = 0; head = height
    for (const node of address.childNodes) if (node.nodeType === Node.TEXT_NODE && node.textContent) {
      range.selectNodeContents(node); const rect = range.getBoundingClientRect(), { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText(node.textContent)
      const line = rect.top - frame.top + (rect.height - up - down) / 2 + up; c.fillText(node.textContent, rect.left - frame.left, line); foot = Math.max(foot, line); head = Math.min(head, line - size * .74)
    }
    letters.dispose(); letters.needsUpdate = true
    // The water begins just under the tails of the y and the g.
    u.shore.value = Math.min(height * .72, foot + size * .30)
    arrange()
  }
  function arrange() {
    const upright = width < height * .82
    moon.z = upright ? width * .165 : Math.min(height * .135, width * .1); left = width * (upright ? .66 : .70); top = Math.max(moon.z * .8, head - Math.max(moon.z * 1.12, height * (upright ? .25 : .2)))
    boat.z = upright ? width * .24 : Math.min(height * .19, width * .13); boat.w = boat.z * 346 / 360
    crane.z = upright ? width * .17 : height * .125; crane.w = crane.z * 302 / 420
  }
  const face = getComputedStyle(address); void document.fonts.load(`${face.fontWeight} ${face.fontSize} ${face.fontFamily}`, address.textContent!).then(() => requestAnimationFrame(write), write)

  /** A place on the screen as a place on the stirred water, 0 to 1. Above the shore it is the reflection that is meant. */
  function place(px: number, py: number) {
    const depth = Math.max(Math.abs(py - u.shore.value), u.focus.value / (FAR * .9)) / u.focus.value
    return [((px - width / 2) / u.focus.value / depth) / (2 * reach.x) + .5, (1 / depth - NEAR) / (FAR - NEAR)] as const
  }
  function stir() {
    wave.uniforms.before.value = now.texture; renderer.setRenderTarget(later); renderer.render(pool, camera); renderer.setRenderTarget(null);
    [now, later] = [later, now]; u.surface.value = now.texture; wet = true
  }
  return {
    compile() { renderer.compile(scene, camera); renderer.compile(pool, camera) },
    loading: () => waiting > 0,
    resize(w, h, ratio) {
      const fresh = w !== width || h !== height; width = w; height = h; box.set(w, h); u.ratio.value = ratio; u.focus.value = h * 1.1
      if (!fresh) return
      reach.x = w / 2 / u.focus.value * FAR * 1.03; cells.set(Math.min(640, Math.round(2 * reach.x / CELL)), Math.round((FAR - NEAR) / CELL))
      for (const one of [now, later]) { one.setSize(cells.x, cells.y); renderer.setRenderTarget(one); renderer.clear() } renderer.setRenderTarget(null); wet = false
      write()
    },
    frame(dt) {
      if (waiting > 0) return !hand.covered()
      time += dt; u.time.value = time; u.loud.value += (breath(time) - u.loud.value) * (1 - Math.exp(-dt * 3))
      const up = ease(time / 3.4); u.rise.value = ease(time / 2.2)
      moon.x = left; moon.y = (u.shore.value - top) * (.80 + .20 * up)
      boat.x = width * (width < height * .82 ? .60 : .76) + Math.sin(time * .07) * width * .03; boat.y = -height * .085 + Math.sin(time * .9) * 1.2
      const flight = (time * .022 + .36) % 1.5; crane.x = width * (flight - .2); crane.y = u.shore.value - top + moon.z * .5 + Math.sin(time * .5) * 7 + flight * height * .03
      const frame = host.getBoundingClientRect(), px = (hand.x + 1) / 2 * innerWidth - frame.left, py = (1 - hand.y) / 2 * innerHeight - frame.top, moved = hand.on ? Math.hypot(px - x0, py - y0) : 0, [ax, ay] = place(held ? x0 : px, held ? y0 : py), [bx, by] = place(px, py)
      const touched = hand.on && (moved > .5 || !held)
      if (touched) { stroke.set(ax, ay, bx, by); press.set(held ? Math.min(.026, .006 + moved * .0008) : .07, 3.6); unstirred = 0 } else { press.x = 0; unstirred += dt }
      held = hand.on; x0 = px; y0 = py
      // Left alone, the water answers the stored playing with a drop now and then.
      if (!touched && unstirred > 1.2 && time > next) {
        next = time + 1.5 + Math.random() * 2.6; const [sx, sy] = place(width * (.2 + Math.random() * .65), u.shore.value + height * (.12 + Math.random() * .2)); stroke.set(sx, sy, sx, sy); press.set(.04 + .06 * breath(time), 3.6)
      }
      owed = Math.min(owed + dt, TICK * 3)
      while (owed >= TICK || !wet) { stir(); press.x = 0; owed = Math.max(0, owed - TICK) }
      renderer.render(scene, camera)
      return !hand.covered()
    },
    dispose() { gone = true; textures.forEach(texture => texture.dispose()); now.dispose(); later.dispose(); view.dispose(); wave.dispose(); sheet.dispose() },
  }
}
