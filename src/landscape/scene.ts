import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, DataTexture, FloatType, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, RepeatWrapping, RGBAFormat, Scene,
  ShaderMaterial, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture, type WebGLRenderer } from 'three'
import type { StageScene } from '../gl/stage.ts'
import paperUrl from './assets/hanji.webp'
import atlases from './assets/parts.json' with { type: 'json' }
import { character, compose, LEAD, PHONE, RATE, sounding, SHEET, span, voice } from './compose.ts'
import type { PackedAlbum } from './data.ts'
import { scenes, type Scene as Recipe } from './scenes.ts'
import { GLIDE } from './scrub.ts'
import { lineFragment, lineVertex, paperFragment, paperVertex, partFragment, partVertex } from './shaders.ts'

export interface LandscapeScene extends StageScene {
  /** Put a moment of a track under the bow. A new track soaks in over the old one within two seconds; immediate is for a finger holding the land. */
  show(track: number, seconds: number, immediate?: boolean): void
  /** While a clock is given, the land passes under the bow with it. Read once per picture; call show for a new track or a jump. */
  follow(clock: (() => number) | null): void
  /** Seconds of music in one CSS pixel at the ink line. */
  secondsPerPixel(): number
  /** The moment under the bow in the picture now; after a jump it is still on its way to the player's. A pull starts here. */
  moment(): number
}

const inks = import.meta.glob<string>('./assets/ink-*.webp', { eager: true, query: '?url', import: 'default' })
/** The strip left white in the painted cliff `falls`, in shares of its width and height from the lower left. */
const FALL = [.333, .04, .383, .82] as const
const MORPH = 2, TOP = .9 // of half the sheet's height
const mix = (a: number, b: number, t: number) => a + (b - a) * t
type Form = { recipe: Recipe; pace: number; court: number; start: number; duration: number; units: number; curves: readonly Float32Array[] }

export function createLandscapeScene(renderer: WebGLRenderer, album: PackedAlbum): LandscapeScene {
  renderer.autoClear = false
  const folder = album.tracks[0].trackId.split(':')[1], atlas = (atlases as unknown as Record<string, Atlas>)[folder]
  // Worked out when a track is first shown: an album at once would hold a phone still for a second.
  const forms: Form[] = []
  function study(track: number) {
    if (forms[track]) return forms[track]
    const source = album.tracks[track], { court, pace } = character(source), curves = voice(source)
    return forms[track] = { recipe: scenes[source.trackId], pace, court: Number(court), start: sounding(curves[1]).start, duration: source.duration, units: SHEET / span(source), curves }
  }
  const rows = Math.ceil((Math.max(...album.tracks.map(track => track.duration)) + 2 * LEAD) * RATE / 1024 + .01)
  const data = new DataTexture(new Float32Array(1024 * rows * 2 * 4), 1024, rows * 2, RGBAFormat, FloatType)
  const pair = <T,>(make: () => T) => [make(), make()]
  const at = [0, 0], begin = [0, 0], units = [1, 1], lines = [0, 0], sky = [0, 0], water = [0, 0], rain = [0, 0], moon = pair(() => new Vector4()), flakes = pair(() => new Vector3())
  const back = new Matrix4()
  const shared: Record<string, IUniform> = {
    uData: { value: data }, uInk: { value: null }, uPaper: { value: null }, uFrom: { value: 0 }, uTo: { value: 0 }, uRows: { value: rows }, uMorph: { value: 0 }, uFade: { value: 0 }, uClock: { value: 0 }, uGust: { value: 0 },
    uAt: { value: at }, uBegin: { value: begin }, uUnits: { value: units }, uLines: { value: lines }, uLead: { value: LEAD }, uSkew: { value: 0 }, uHigh: { value: 1 }, uFocal: { value: 1 }, uRes: { value: new Vector2() },
    uCalm: { value: new Vector3() }, uFoot: { value: new Vector2() }, uHaze: { value: new Vector2() }, uGap: { value: new Vector4(...FALL) },
  }
  let loading = 2, disposed = false
  // `blank` means nothing: no ink that covers anything, no fibre in the paper. A missing image leaves plain paper and the line.
  const loader = new TextureLoader(), images: Texture[] = [], pictures = [['uInk', inks[`./assets/ink-${folder}.webp`], [255, 0]], ['uPaper', paperUrl, [128, 255]]] as const
  for (const [name, url, [grey, alpha]] of pictures) {
    const image = loader.load(url, () => { loading-- }, undefined, () => {
      loading--
      if (disposed) return
      const plain = new DataTexture(new Uint8Array([grey, grey, grey, alpha]), 1, 1)
      plain.needsUpdate = true; shared[name].value = plain; images.push(plain)
    })
    if (name === 'uPaper') image.wrapS = image.wrapT = RepeatWrapping
    image.flipY = false; image.magFilter = LinearFilter; image.minFilter = LinearMipmapLinearFilter; image.anisotropy = 4
    shared[name].value = image; images.push(image)
  }

  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 4, 900)
  const wet = { glslVersion: GLSL3, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, transparent: true, depthTest: false, depthWrite: false } as const
  const corners = new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3)
  const parts = [0, 1].map(slot => {
    const geometry = new InstancedBufferGeometry().setAttribute('position', corners).setIndex([0, 1, 2, 2, 1, 3]) as InstancedBufferGeometry
    geometry.instanceCount = 0
    const mesh = new Mesh(geometry, new ShaderMaterial({ ...wet, vertexShader: partVertex, fragmentShader: partFragment, uniforms: { ...shared, uSlot: { value: slot }, uLine: { value: 0 } } }))
    mesh.frustumCulled = false; mesh.renderOrder = slot; scene.add(mesh)
    return mesh
  })
  const ribbon: number[] = [], faces: number[] = []
  for (let i = 0; i <= 480; i++) { ribbon.push(i / 480, -1, 0, i / 480, 1, 0); if (i < 480) faces.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3) }
  const line = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(ribbon), 3)).setIndex(faces), new ShaderMaterial({ ...wet, vertexShader: lineVertex, fragmentShader: lineFragment, uniforms: shared }))
  line.frustumCulled = false; line.renderOrder = 9; scene.add(line)

  const sheet = new WebGLRenderTarget(4, 4, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })
  const page = new Scene(), whole = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const dpr = { value: 1 }, paper = new Mesh(whole, new ShaderMaterial({ glslVersion: GLSL3, blending: NoBlending, depthTest: false, depthWrite: false, vertexShader: paperVertex, fragmentShader: paperFragment,
    uniforms: { ...shared, uSheet: { value: sheet.texture }, uDpr: dpr, uSky: { value: sky }, uWater: { value: water }, uRain: { value: rain }, uMoon: { value: moon }, uFlakes: { value: flakes }, uBack: { value: back }, uEye: { value: camera.position } } }))
  paper.frustumCulled = false; page.add(paper)

  // what is painted (one or two tracks) and what was asked for
  const painted = [-1, -1], goal = { track: -1, seconds: 0 }
  let morph = 0, left = 0, portrait = false, soaked = 0, wide = 1, tall = 1, alive = 0, clock: (() => number) | null = null
  /** The moment under the bow, for each painted track. */
  const moments = [0, 0]
  const quiet = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => quiet.matches
  // World units per second. A narrow sheet holds more time per unit so that it still shows a landscape, not one rock.
  const scale = (track: number) => forms[track].units * (portrait ? .66 : 1)
  const place = (track: number, seconds: number) => Math.max(seconds, forms[track].start) * scale(track)
  const within = (track: number, seconds: number) => track < 0 || !Number.isFinite(seconds) ? 0 : Math.min(Math.max(seconds, 0), album.tracks[track].duration)
  function paint(slot: number, track: number) {
    const values = data.image.data as Float32Array, { recipe, curves } = study(track), offset = slot * rows * 4096
    values.fill(0, offset, offset + rows * 4096)
    curves.forEach((curve, c) => curve.forEach((v, i) => { values[offset + i * 4 + c] = v }))
    data.needsUpdate = true; painted[slot] = track
    lines[slot] = recipe.line ?? 5; sky[slot] = recipe.sky ?? 0; water[slot] = recipe.water ?? 0; rain[slot] = recipe.rain ?? 0; flakes[slot].set(...recipe.flakes ?? [0, 0, 0]); (parts[slot].material as ShaderMaterial).uniforms.uLine.value = lines[slot]
    settle(slot)
  }
  /** Lays one painted track out on the sheet as it is now. */
  function settle(slot: number) {
    const track = painted[slot], { pace, court, start, recipe } = forms[track], size = shared.uHigh.value as number, stands = compose(album.tracks[track], recipe, scale(track) / size, part => { const [, , w, h] = atlas.parts[part] ?? [0, 0, 1, 1]; return w / h }, portrait ? PHONE.first : 1)
    units[slot] = scale(track); at[slot] = place(track, moments[slot]); begin[slot] = start * units[slot]
    look(pace, court)
    const m = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements, high = shared.uHigh.value as number, rooms = new Map<number, number>()
    // Paper stays free above the tallest peak wherever it passes: it is drawn smaller, never cut.
    const room = (z: number) => {
      const key = Math.round(z / 6)
      if (!rooms.has(key)) {
        let most = Infinity
        for (let l = -30; l < 190; l += 6) {
          const x = l - (z + 20) * shared.uSkew.value, w = m[3] * x + m[11] * z + m[15], side = (m[0] * x + m[8] * z + m[12]) / w, foot = (m[1] * x + m[9] * z + m[13]) / w
          if (side > shared.uCalm.value.x * 2 - 1.1 && side < 1.05) most = Math.min(most, (TOP - foot) / 2 * tall * w / (shared.uFocal.value / dpr.value * high))
        }
        rooms.set(key, most)
      }
      return rooms.get(key)!
    }
    // A flock keeps its shape: on a phone it is drawn smaller as a whole and hangs below the edge of the sheet.
    const flock = stands.filter(one => one.kind === 4), small = portrait ? .72 : 1, peak = Math.max(0, ...flock.map(one => one.lift + one.high)), top = Math.min(peak, portrait && recipe.flies?.low || peak, ...flock.map(one => room(one.z)))
    const spot = new Float32Array(stands.length * 4), cell = spot.slice(), way = spot.slice(), more = new Float32Array(stands.length * 3)
    stands.forEach((one, i) => {
      const [x, y, w, h] = atlas.parts[one.part] ?? [0, 0, 1, 1], frames = one.kind === 4 ? 3 : 1, width = w / frames, across = one.kind === 1 ? one.sway : width / h, inset = .5
      spot.set([one.kind > 2 ? one.at * size * (one.kind === 4 ? small : 1) : one.at * units[slot], one.z, one.kind === 4 ? one.high * small : Math.min(one.high, room(one.z) - one.lift), one.kind === 4 ? top - (peak - one.lift) * small : one.lift], i * 4)
      const from = (x + inset) / atlas.size[0], to = (x + width - inset) / atlas.size[0]
      cell.set([one.flip ? to : from, (y + inset) / atlas.size[1], one.flip ? from : to, (y + h - inset) / atlas.size[1]], i * 4)
      way.set([one.kind, one.ink, one.seed + (one.part === 'falls' ? 1.01 : 0), one.kind === 1 ? 0 : one.sway], i * 4)
      more.set([across, frames, 1], i * 3)
    })
    const { geometry } = parts[slot]
    geometry.dispose()
    for (const [name, values, size] of [['aSpot', spot, 4], ['aCell', cell, 4], ['aWay', way, 4], ['aMore', more, 3]] as const) geometry.setAttribute(name, new InstancedBufferAttribute(values, size))
    ;(geometry as InstancedBufferGeometry).instanceCount = stands.length
  }

  /** Slow music is seen from far and low, fast music closer and from a higher path. */
  function look(pace: number, court: number) {
    const fast = pace * (1 - .25 * court)
    const dist = portrait ? mix(205, 180, fast) + court * 8 : mix(178, 152, fast) + court * 6, up = portrait ? .15 : mix(.15, .18, fast) - court * .01, yaw = portrait ? mix(.44, .4, fast) : mix(.4, .3, fast)
    const x = portrait ? 30 : 42, y = 8, z = -55
    camera.position.set(x - Math.sin(yaw) * Math.cos(up) * dist, y + Math.sin(up) * dist, z + Math.cos(yaw) * Math.cos(up) * dist)
    camera.lookAt(x, y, z); camera.updateMatrixWorld(); shared.uSkew.value = Math.tan(yaw)
    // Shift the picture, not the camera: the bow always stands at the same place of the sheet, whatever its size.
    camera.updateProjectionMatrix()
    const now = new Vector3(0, 0, -14).project(camera), spot = portrait ? [.13, .43] : [.36, .8]
    camera.projectionMatrix.elements[8] += now.x - (spot[0] * 2 - 1); camera.projectionMatrix.elements[9] += now.y - (1 - spot[1] * 2)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); back.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
  }
  /** The moon crosses the sheet once in the whole piece, from the right edge over the middle. */
  function hang(slot: number) {
    const track = painted[slot], form = forms[track]
    if (!form?.recipe.moon) { moon[slot].set(0, 0, 0, 0); return }
    const { size, phase = 0 } = form.recipe.moon, way = moments[slot] / form.duration, x = portrait ? mix(.84, .2, way) : mix(.9, .54, way), y = (portrait ? .1 : .2) + (portrait ? .05 : .1) * (2 * way - 1) ** 2
    moon[slot].set(x * wide, tall * (1 - y), size * (portrait ? .62 : 1) * Math.min(1.15, tall / 860), phase)
  }

  return {
    show(track, seconds, immediate = false) {
      if (!album.tracks[track]) return
      if (goal.track !== track) left = calm() ? .6 : MORPH
      goal.track = track; goal.seconds = within(track, seconds)
      if (!immediate && painted[0] >= 0) return
      if (painted[shared.uTo.value] !== track) { morph = 0; shared.uFrom.value = shared.uTo.value = 0; if (painted[0] !== track) { moments[0] = goal.seconds; paint(0, track) } }
      const slot = shared.uTo.value
      moments[slot] = goal.seconds; at[slot] = place(track, goal.seconds)
    },
    compile() { renderer.setRenderTarget(sheet); renderer.compile(scene, camera); renderer.setRenderTarget(null); renderer.compile(page, camera) },
    follow(next) { clock = next },
    wake() { this.show(goal.track, clock ? clock() : goal.seconds, true) },
    moment: () => goal.track === painted[shared.uTo.value] ? moments[shared.uTo.value] : goal.seconds,
    secondsPerPixel() {
      if (goal.track < 0) return 0
      const from = new Vector3(0, 0, -14).project(camera).x, to = new Vector3(1, 0, -14).project(camera).x
      return 2 / ((to - from) * wide * scale(goal.track))
    },
    frame(dt) {
      const still = calm(), playing = clock !== null && !still, { uFrom, uTo, uMorph, uFade, uClock, uGust } = shared
      if (playing) goal.seconds = within(goal.track, clock!())
      if (painted[0] >= 0) {
        if (!morph && goal.track !== painted[uFrom.value]) { uTo.value = 1 - uFrom.value; moments[uTo.value] = goal.seconds; paint(uTo.value, goal.track); morph = 1e-4 }
        // Whatever was under way, the last choice stands before its time is up.
        if (morph) { morph += dt * (1 - morph + Number(goal.track !== painted[uTo.value])) / Math.max(left, dt, .001); left -= dt; if (morph >= 1) { uFrom.value = uTo.value; morph = 0 } }
        const active = uTo.value, track = painted[active]
        if (goal.track === track) {
          // It moves on by itself and is only corrected by the player, whose clock may tick in steps.
          const next = moments[active] + (playing ? dt : 0), gap = goal.seconds - next
          moments[active] = still || !playing && Math.abs(gap) * scale(track) < .004 ? goal.seconds : next + gap * (1 - Math.exp(-dt * GLIDE))
          at[active] = place(track, moments[active])
        }
        // Boat, birds, branches and rain live while the music plays, and come to rest with it.
        alive = still ? 0 : playing ? Math.min(1, alive + dt / 1.2) : Math.max(0, alive - dt / .9)
        const form = forms[painted[active]], loud = form.curves[1][Math.round((moments[active] + LEAD) * RATE)] ?? 0, wind = form.recipe.wind ?? .5
        uClock.value += dt * alive * alive * (3 - 2 * alive)
        uGust.value = alive ? mix(uGust.value, wind * (.35 + .75 * loud), 1 - Math.exp(-dt * 1.6)) : uGust.value || wind * .4
      }
      hang(0); hang(1)
      soaked = loading ? 0 : still ? 1 : Math.min(1, soaked + dt / .7)
      // Reduced motion: nothing soaks or travels, one picture only fades into the other.
      uMorph.value = still ? Number(morph > .5) : morph; uFade.value = soaked * (still && morph ? Math.abs(1 - 2 * morph) : 1)
      const ease = morph * morph * (3 - 2 * morph), a = forms[painted[uFrom.value]], b = forms[painted[uTo.value]]
      renderer.setRenderTarget(sheet); renderer.setClearColor(0, 0); renderer.clear()
      if (a && b && !loading) {
        look(mix(a.pace, b.pace, still ? uMorph.value : ease), mix(a.court, b.court, still ? uMorph.value : ease))
        parts.forEach((mesh, slot) => { mesh.visible = slot === uFrom.value || morph > 0 && slot === uTo.value })
        renderer.render(scene, camera)
      }
      renderer.setRenderTarget(null); renderer.render(page, camera)
      const settled = goal.track < 0 || goal.track === painted[uFrom.value] && !morph && !playing && !alive && moments[uFrom.value] === goal.seconds
      return !disposed && (loading > 0 || soaked < 1 || !settled)
    },
    resize(width, height, ratio) {
      const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio)), before = `${wide} ${tall}`
      portrait = width / height < .8; wide = width; tall = height
      sheet.setSize(w, h); dpr.value = ratio
      camera.aspect = width / height; shared.uRes.value.set(w, h); shared.uFocal.value = h / (2 * Math.tan(camera.fov * Math.PI / 360))
      shared.uHigh.value = portrait ? PHONE.size : 1
      // Clean paper for the words: the left third, or on a phone everything under the picture.
      // On a low screen (a phone held sideways, a small laptop) a long list reaches down to the line, which then stays off that third.
      shared.uCalm.value.set(portrait ? -.4 : .36, portrait ? -.3 : .47, portrait || Math.min(150, Math.max(96, height * .15)) + 60 + album.tracks.length * 44 < height * .74 ? -1 : .3); shared.uFoot.value.set(portrait ? .53 : -.2, portrait ? .58 : -.1); shared.uHaze.value.set(portrait ? .6 : .2, portrait ? .98 : .62)
      if (before !== `${wide} ${tall}`) painted.forEach((track, slot) => { if (track >= 0) settle(slot) })
    },
    loading: () => loading > 0,
    dispose() {
      disposed = true
      for (const mesh of [...parts, line, paper]) { mesh.geometry.dispose(); (mesh.material as ShaderMaterial).dispose() }
      for (const texture of [data, ...images]) texture.dispose()
      sheet.dispose()
    },
  }
}
interface Atlas { size: [number, number]; parts: Record<string, [number, number, number, number]> }
