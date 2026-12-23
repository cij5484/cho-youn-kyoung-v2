import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Points, RawShaderMaterial, Scene, TextureLoader, Vector2, Vector3, type Texture, type WebGLRenderer } from 'three'
import type { Hand } from '../../src/gl/hand.ts'
import type { StageScene } from '../../src/gl/stage.ts'
import portrait from '../../src/about/assets/portrait-35.webp'
import figureMap from './assets/figure.webp'
import layersMap from './assets/layers.webp'
import reliefMap from './assets/relief.webp'
import { dustFragment, dustVertex, fragment, HALL, TALL, vertex } from './shaders.ts'

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

export function createPortraitLight(renderer: WebGLRenderer, hand: Hand, host: HTMLElement): StageScene {
  let waiting = 4, gone = false, width = 1, height = 1, shown = 0, time = 0, idle = 9
  const loader = new TextureLoader(), textures: Texture[] = []
  const load = (address: string) => {
    const texture = loader.load(address, () => { waiting--; if (!gone) renderer.initTexture(texture) })
    texture.flipY = false; texture.generateMipmaps = true; texture.minFilter = LinearMipmapLinearFilter; texture.magFilter = LinearFilter; textures.push(texture)
    return texture
  }
  const canvas = document.createElement('canvas'), letters = new CanvasTexture(canvas)
  letters.flipY = false; letters.generateMipmaps = false; letters.minFilter = LinearFilter; textures.push(letters)
  const shared = { origin: { value: new Vector2() }, box: { value: new Vector2(1, 1) }, lamp: { value: new Vector3(-200, 900, 620) }, scale: { value: 1 }, ratio: { value: 1 }, power: { value: 0 }, open: { value: 0 }, time: { value: 0 } }
  const picture = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vertex, fragmentShader: fragment, depthTest: false, depthWrite: false,
    uniforms: { ...shared, photo: { value: load(portrait) }, relief: { value: load(reliefMap) }, figure: { value: load(figureMap) }, layers: { value: load(layersMap) }, letters: { value: letters }, lean: { value: new Vector2() } } })
  const dust = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: dustVertex, fragmentShader: dustFragment, uniforms: { ...shared, figure: picture.uniforms.figure }, transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false })
  const count = 220, places = new Float32Array(count * 3), seeds = new Float32Array(count)
  for (let i = 0; i < count; i++) { places.set([Math.random() * 3000, Math.random() * 3000, 200 + Math.random() * 300], i * 3); seeds[i] = Math.random() }
  const motes = new BufferGeometry(); motes.setAttribute('position', new BufferAttribute(places, 3)); motes.setAttribute('seed', new BufferAttribute(seeds, 1))
  const scene = new Scene(), camera = new OrthographicCamera(), plane = new PlaneGeometry(2, 2), wall = new Mesh(plane, picture), air = new Points(motes, dust)
  wall.frustumCulled = air.frustumCulled = false; air.renderOrder = 1; scene.add(wall, air)
  const lamp = shared.lamp.value, goal = new Vector3(), speed = new Vector3(), lean = picture.uniforms.lean.value as Vector2

  function write() {
    if (gone) return
    const c = canvas.getContext('2d')!, k = Math.min(2, Math.max(1, devicePixelRatio)), box = host.getBoundingClientRect()
    canvas.width = Math.round(width * k); canvas.height = Math.round(height * k)
    c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height); c.scale(k, k); c.fillStyle = '#fff'
    for (const word of host.querySelectorAll<HTMLElement>('.light-name span')) {
      const rect = word.getBoundingClientRect(), css = getComputedStyle(word)
      c.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; c.letterSpacing = css.letterSpacing
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText(word.textContent)
      c.fillText(word.textContent, rect.left - box.left, rect.top - box.top + (rect.height - up - down) / 2 + up)
    }
    letters.dispose(); letters.needsUpdate = true
  }
  const name = getComputedStyle(host.querySelector('.light-name')!)
  void document.fonts.load(`${name.fontWeight} ${name.fontSize} ${name.fontFamily}`, 'Cho Youn Kyoung').then(write, write)
  /** Where the lamp rests or wanders with nobody's hand on it. */
  const wander = (at: Vector3) => at.set(500 + Math.sin(time * .42 - 1.9) * 620, 300 + Math.sin(time * .31) * 210, 640)

  return {
    compile() { renderer.compile(scene, camera) },
    loading: () => waiting > 0,
    resize(w, h, ratio) {
      const fresh = w !== width || h !== height; width = w; height = h
      const upright = w < h * .82, scale = upright ? Math.min(h * .80 / 1407, w * 1.04 / 860) : Math.min(h * .93 / 1407, w * .5 / 860)
      shared.scale.value = scale; shared.ratio.value = ratio; shared.box.value.set(w, h)
      shared.origin.value.set((upright ? w * .5 : w * .7) - 515 * scale, h - TALL * scale + 2)
      if (fresh) write()
    },
    frame(dt, now) {
      if (waiting > 0) { renderer.render(scene, camera); return !hand.covered() }
      time += dt; shown += dt; shared.time.value = time
      const { x: left, y: top } = shared.origin.value, scale = shared.scale.value, open = ease((hand.progress() - .28) / .62)
      idle = hand.on ? 0 : idle + dt
      if (idle < 1.6 && shown > 1.2) goal.set(((hand.x + 1) / 2 * width - left) / scale, ((1 - hand.y) / 2 * height - top) / scale, 600)
      else wander(goal)
      // A lamp on a long arm: it follows late and settles softly.
      const pull = idle < 1.6 ? 38 : 5, drag = 2 * Math.sqrt(pull) * .92
      for (const axis of ['x', 'y', 'z'] as const) { speed[axis] += ((goal[axis] - lamp[axis]) * pull - speed[axis] * drag) * dt; lamp[axis] += speed[axis] * dt }
      lean.set((lamp.x / HALL - .5) * 16, (lamp.y / TALL - .5) * 8).clampScalar(-16, 16)
      shared.power.value = ease((shown - .2) / 1.8) * (1 - open * .5) * (1 + Math.sin(now * .0021) * .012); shared.open.value = open
      renderer.render(scene, camera)
      return !hand.covered() && open < 1
    },
    dispose() { gone = true; textures.forEach(texture => texture.dispose()); picture.dispose(); dust.dispose(); plane.dispose(); motes.dispose() },
  }
}
