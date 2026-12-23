import { BufferAttribute, BufferGeometry, CustomBlending, DataTexture, GLSL3, HalfFloatType, DataUtils, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PerspectiveCamera, Points, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Texture, TextureLoader, Vector2, type WebGLRenderer } from 'three'
import type { StageScene } from '../gl/stage.ts'
import paperUrl from '../landscape/assets/hanji.webp'
import shapesUrl from './assets/shapes.webp'
import { breath } from '../gl/breath.ts'
import type { Hand } from '../gl/hand.ts'
import { carve, drink, grain, lacquer, print, sheet, vertex } from './shaders.ts'
import { body, shape, type Shapes } from './shapes.ts'

const clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (t: number) => t * t * (3 - 2 * t)
/** Seconds from the falling drop to the instrument. */
const GATHER = 4.8
const WX = 28, WY = 20

export function createInk(renderer: WebGLRenderer, hand: Hand): StageScene {
  renderer.autoClear = false
  const camera = new PerspectiveCamera(28, 1, .1, 30), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1), far = 1 / Math.tan(14 * Math.PI / 180)
  camera.position.z = far
  const paper = new TextureLoader().load(paperUrl); paper.wrapS = paper.wrapT = RepeatWrapping
  const wakeData = new Uint16Array(WX * WY * 4), wake = new DataTexture(wakeData, WX, WY, RGBAFormat, HalfFloatType); wake.minFilter = wake.magFilter = LinearFilter
  const flow = new Float32Array(WX * WY * 2), next = new Float32Array(WX * WY * 2)
  const u = { uWeight: { value: new Vector2(1, 0) }, uTime: { value: 0 }, uIntro: { value: 0 }, uStage: { value: 0 }, uDepth: { value: 0 }, uLoud: { value: 0 }, uScale: { value: 1 }, uAspect: { value: 1 }, uFar: { value: far }, uThin: { value: 1 }, uFit: { value: 1 }, uTurn: { value: new Vector2() }, uSoak: { value: new Vector2() }, uWake: { value: wake } }
  const material = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: vertex, fragmentShader: grain, uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor })
  const points = new Points(new BufferGeometry(), material); points.frustumCulled = false
  const scene = new Scene(); scene.add(points)
  const pixels = new Vector2(1, 1), blend = { transparent: true, depthTest: false, depthWrite: false, side: 2 as const, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const
  const sheetMap = new Texture()
  const soak = { value: 0 }, prints = new Mesh(new BufferGeometry(), new ShaderMaterial({ glslVersion: GLSL3, ...blend, vertexShader: print, fragmentShader: drink, uniforms: { uSheet: { value: sheetMap }, uPaper: { value: paper }, uWake: u.uWake, uTime: u.uTime, uDepth: u.uDepth, uSoak: soak, uPixels: { value: pixels } } }))
  prints.frustumCulled = false; prints.renderOrder = -1; scene.add(prints)
  const solid = body(), carved = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(solid.at, 4)).setAttribute('aHaegeum', new BufferAttribute(solid.at, 4)).setAttribute('aFace', new BufferAttribute(solid.face, 3)).setIndex(new BufferAttribute(solid.index, 1)),
    new ShaderMaterial({ glslVersion: GLSL3, ...blend, depthTest: true, depthWrite: true, vertexShader: carve, fragmentShader: lacquer, uniforms: { uTime: u.uTime, uFit: u.uFit, uAspect: u.uAspect, uTurn: u.uTurn, uWake: u.uWake, uPaper: { value: paper }, uPixels: { value: pixels }, uSoak: { value: 0 } } }))
  carved.frustumCulled = false; carved.renderOrder = -2; scene.add(carved)
  const size = new Vector2(1, 1), back = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, vertexShader: 'out vec2 at; void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: sheet, uniforms: { uPaper: { value: paper }, uSize: { value: size } } }))
  back.frustumCulled = false; const room = new Scene(); room.add(back)
  const picture = new Image(); let ready = false, gone = false, aspect = 1, made = '', work: ReturnType<typeof shape> | null = null, placed = false, clock = 0, progress = hand.progress(), lx = 0, ly = 0, px = 0, py = 0, was = false
  picture.src = shapesUrl; picture.decode().then(() => { if (gone) return; sheetMap.image = picture; sheetMap.flipY = false; sheetMap.minFilter = LinearMipmapLinearFilter; sheetMap.needsUpdate = true; ready = true; make() }, () => { /* the paper stays empty */ })
  /** The grains find their places a little in each frame. */
  function carry() {
    const until = performance.now() + 9
    while (work && performance.now() < until) { const { done, value } = work.next(); if (done) { work = null; placed = true; place(value) } }
  }
  function make() {
    const name = aspect.toFixed(2); if (!ready || name === made || aspect <= 0) return
    made = name; work = shape(aspect < .8 ? 66000 : 120000, picture, aspect, far)
  }
  function place(all: Shapes) {
    const geometry = new BufferGeometry()
    for (const [key, data, items] of [['position', all.haegeum, 4], ['aHaegeum', all.haegeum, 4], ['aFace', all.faces, 3], ['aLand', all.land, 4], ['aKind', all.kind, 1], ['aSeed', all.seed, 4]] as const) geometry.setAttribute(key, new BufferAttribute(data, items))
    points.geometry.dispose(); points.geometry = geometry
    const painting = new BufferGeometry()
    for (const [key, data, items] of [['position', all.prints.at, 4], ['aAt', all.prints.at, 4], ['aUv', all.prints.uv, 2], ['aKind', all.prints.kind, 1]] as const) painting.setAttribute(key, new BufferAttribute(data, items))
    prints.geometry.dispose(); prints.geometry = painting
  }
  /** Water remembers the hand for a moment. */
  function stir(dt: number) {
    const vx = (hand.x - px) * aspect, vy = hand.y - py; px = hand.x; py = hand.y
    const push = hand.on && was && dt > 0; was = hand.on
    const keep = Math.exp(-dt * 1.5)
    for (let y = 0; y < WY; y++) for (let x = 0; x < WX; x++) {
      const i = (y * WX + x) * 2, l = (y * WX + Math.max(0, x - 1)) * 2, r = (y * WX + Math.min(WX - 1, x + 1)) * 2, d = (Math.max(0, y - 1) * WX + x) * 2, t = (Math.min(WY - 1, y + 1) * WX + x) * 2
      for (let k = 0; k < 2; k++) next[i + k] = (flow[i + k] * .8 + (flow[l + k] + flow[r + k] + flow[d + k] + flow[t + k]) * .05) * keep
      if (push) {
        const dx = ((x + .5) / WX * 2 - 1 - hand.x) * aspect, dy = (y + .5) / WY * 2 - 1 - hand.y, near = Math.exp(-(dx * dx + dy * dy) / .045)
        next[i] += (vx - dy * Math.abs(vx) * .6) * near * 1.5; next[i + 1] += (vy + dx * Math.abs(vy) * .6) * near * 1.5
        const n = Math.hypot(next[i], next[i + 1]); if (n > .5) { next[i] *= .5 / n; next[i + 1] *= .5 / n }
      }
    }
    flow.set(next); for (let i = 0; i < WX * WY; i++) { wakeData[i * 4] = DataUtils.toHalfFloat(flow[i * 2]); wakeData[i * 4 + 1] = DataUtils.toHalfFloat(flow[i * 2 + 1]) }
    wake.needsUpdate = true
  }
  return {
    compile() { renderer.compile(scene, camera); renderer.compile(room, flat) },
    loading: () => !placed,
    resize(width, height, ratio) {
      aspect = width / height; camera.aspect = aspect; camera.updateProjectionMatrix(); size.set(width, height); pixels.set(width * ratio, height * ratio); u.uAspect.value = aspect
      // Fewer real pixels under a grain: it may not get thinner than one, so it gets paler.
      const scale = height * ratio / 900; u.uScale.value = scale; u.uThin.value = aspect < .8 ? 1 : .95; u.uFit.value = aspect < .8 ? .74 : 1.06
      make()
    },
    frame(dt) {
      carry()
      if (placed) { clock += dt; u.uIntro.value = Math.min(1, u.uIntro.value + dt / GATHER) }
      u.uTime.value = clock
      u.uLoud.value += (breath(clock) - u.uLoud.value) * (1 - Math.exp(-dt * 5))
      progress += (hand.progress() - progress) * (1 - Math.exp(-dt * 4))
      const stage = clamp((progress - .1) / .55); u.uStage.value = stage; u.uDepth.value = (progress - .75) * .9
      // Scrolling before the drop has opened must not wait for it.
      if (stage > .02) u.uIntro.value = Math.max(u.uIntro.value, clamp(stage * 3))
      const whole = clamp((u.uIntro.value - .84) / .14) * (1 - clamp((stage - .015) / .09)); carved.material.uniforms.uSoak.value = whole; carved.visible = whole > 0
      soak.value = clamp((stage - .9) / .1); prints.visible = soak.value > 0; u.uSoak.value.set(soak.value, whole)
      const s1 = ease(stage); u.uWeight.value.set(1 - s1, s1)
      lx += ((hand.on ? hand.x : 0) - lx) * (1 - Math.exp(-dt * 2.5)); ly += ((hand.on ? hand.y : 0) - ly) * (1 - Math.exp(-dt * 2.5))
      u.uTurn.value.set((aspect < .8 ? .42 : .62) + Math.sin(u.uTime.value * .23) * (aspect < .8 ? .2 : .4) + lx * (aspect < .8 ? .15 : .5), .10 - ly * .16)
      camera.position.set(lx * .16 * s1, ly * .08 * s1, far); camera.lookAt(0, 0, -.6); camera.updateMatrixWorld()
      stir(dt)
      renderer.setRenderTarget(null); renderer.clear(); renderer.render(room, flat); if (placed) renderer.render(scene, camera)
      return !hand.covered()
    },
    dispose() { gone = true; points.geometry.dispose(); material.dispose(); back.geometry.dispose(); back.material.dispose(); paper.dispose(); wake.dispose(); for (const one of [prints, carved]) { one.geometry.dispose(); one.material.dispose() } sheetMap.dispose() },
  }
}
