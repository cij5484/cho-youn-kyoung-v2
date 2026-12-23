import {
  CustomBlending, DoubleSide, Float32BufferAttribute, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils,
  Mesh, NearestFilter, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2,
  Vector3, Vector4, WebGLRenderTarget, type BufferGeometry, type IUniform, type WebGLRenderer,
} from 'three'
import type { StageScene } from '../gl/stage.ts'
import { envelopeWidth } from './response.ts'
import {
  dustFragment, dustVertex, fuzzFragment, fuzzVertex, hairFragment, hairVertex, screenFragment, screenVertex, stringFragment, stringVertex, wallFragment, wallVertex,
} from './shaders.ts'

export interface StringsState {
  /** 0 rest, 1 playing. The scene takes 1.2 seconds to get there. */
  light: number
  energy: number
  /** Distance the bow hair has slid, in scene units (the inner string is .6 wide). */
  bowTravel: number
  played: 'inner' | 'outer' | null
  /** The way the bow is going; it drags the string along. */
  pull: 1 | -1
  /** Slow swell of the music, 0 to 1: the picture leans in with it. */
  phrase: number
  /** LISTEN: the photograph the camera starts from, and how far it has come from there to the shot below. */
  seam: Seam | null
  approach: number
  /** LISTEN: the strings leave and the hair thins into two level lines: left, right, upper and lower, as fractions of the picture. */
  exit: number
  lines: number[]
  /** Entry: the camera passes between the strings. */
  enter: number
}
/** Two hairlines already on the screen, in fractions of it: their x at the height of the bow, and how far x moves over the full height. */
export interface Seam { x: number[]; slope: number[]; bow: number; top: number; bottom: number; width: number }
export interface StringsScene extends StageScene {
  set(state: Partial<StringsState>): void
  /** A pointer moved between two points (fractions of the picture) in some seconds. True when it caught a string. */
  pluck(fromX: number, fromY: number, toX: number, toY: number, seconds: number): boolean
}

/**
 * A picture is described by where things land on the screen; the camera is solved from that, so HTML text can rely on it.
 * near/far: screen x of the inner and outer string. bow: screen y where the hair's lower edge meets the inner string.
 * width: the inner string, at rest and while playing. All are fractions of the screen.
 * yaw: how far round the camera stands. below: how far it sits beneath the bow. hank: half the hair's width.
 * nodes: the string's fixed ends, in visible screen heights.
 */
interface Shot { near: number; far: number; width: [number, number]; bow: number; fov: number; yaw: number; below: number; hank: number; nodes: number }
const shots: Record<'entry' | 'listen', { wide: Shot; tall: Shot }> = {
  entry: {
    wide: { near: .2, far: .8, width: [.024, .026], bow: .285, fov: 28, yaw: .78, below: 2.6, hank: 1, nodes: 1.04 },
    tall: { near: .14, far: .86, width: [.052, .056], bow: .2, fov: 34, yaw: .7, below: 3, hank: 1, nodes: 1.04 },
  },
  listen: {
    wide: { near: .15, far: .82, width: [.05, .056], bow: .41, fov: 30, yaw: .8, below: 1.2, hank: .9, nodes: 1.7 },
    tall: { near: .13, far: .86, width: [.088, .094], bow: .23, fov: 34, yaw: .7, below: 1.4, hank: .9, nodes: 1.4 },
  },
}
const radius = { inner: .3, outer: .23 }, names = ['inner', 'outer'] as const
const MOTES = 72
/** Seconds until a plucked string is quiet again. */
const RING = 1.8

/** dark: called when the ground passes mid tone, so that text on it can change its colour. */
export function createStringsScene(renderer: WebGLRenderer, framing: 'entry' | 'listen', dark?: (on: boolean) => void): StringsScene {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const goal: StringsState = { light: 0, energy: 0, bowTravel: 0, played: null, pull: 1, phrase: 0, seam: null, approach: 1, exit: 0, lines: [0, 1, .5, .5], enter: 0 }
  const camera = new PerspectiveCamera(), scene = new Scene(), screen = new Scene()
  const image = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter })
  const widths = new Float32Array(66), sway = [new Vector4(0, 0, 0, 1), new Vector4(0, 0, 0, 1)], bow = new Vector4(), lens = new Vector2(), face = new Vector3()
  const uniforms = {
    uCam: { value: camera.position }, uKey0: { value: new Vector3() }, uKey1: { value: new Vector3() }, uFace: { value: face },
    uRad: { value: new Vector2(radius.inner, radius.outer) }, uLens: { value: lens }, uBow: { value: bow }, uWidth: { value: widths }, uSway: { value: sway },
    uPx: { value: 0 }, uGap: { value: 1 }, uLen: { value: 1 }, uMid: { value: 0 }, uDark: { value: 0 }, uReach: { value: 1 },
    uShow: { value: new Vector4(1, 1, 1, 0) }, uLines: { value: new Vector4() }, uCut: { value: new Vector2(-1e4, 1e4) }, uTilt: { value: new Vector3() }, uInk: { value: 0 },
    uImage: { value: image.texture },
  }
  const meshes: Mesh<BufferGeometry, ShaderMaterial>[] = []
  function add(target: Scene, geometry: BufferGeometry, vertexShader: string, fragmentShader: string, own: Record<string, IUniform> = {}) {
    const opaque = target === screen
    const mesh = new Mesh(geometry, new ShaderMaterial({
      glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...uniforms, ...own }, side: DoubleSide, depthTest: false, depthWrite: false,
      transparent: true, blending: opaque ? NoBlending : CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    }))
    mesh.frustumCulled = false; mesh.renderOrder = meshes.length; meshes.push(mesh); target.add(mesh)
  }
  /** A ribbon: x from `from` to `to`, y -1 and 1. */
  function ribbon(from: number, to: number, segments: number) {
    const geometry = new InstancedBufferGeometry(), points: number[] = [], index: number[] = []
    for (let i = 0; i <= segments; i++) {
      const x = from + (to - from) * i / segments, a = i * 2
      points.push(x, -1, 0, x, 1, 0)
      if (i < segments) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3)); geometry.setIndex(index)
    return geometry
  }

  // Painted back to front: wall, outer string, bow hair, inner string.
  const cord = ribbon(-1, 33, 34); cord.instanceCount = 1
  const hairs = ribbon(-1, 1, 56), fuzz = ribbon(0, 1, 3)
  add(scene, new PlaneGeometry(1, 1), wallVertex, wallFragment)
  add(scene, cord, stringVertex, stringFragment, { uId: { value: 1 } })
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const instances = (geometry: InstancedBufferGeometry, name: string, rows: number[][]) => {
    geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(rows.flat()), 4)); geometry.instanceCount = rows.length
  }
  // place across the hank (denser in the middle), depth, seed, radius; the far side is painted first. A seed over .99 leaves the bundle.
  instances(hairs, 'hair', Array.from({ length: 680 }, (_, i) => [i < 3 ? 1 - i % 2 * 2 : (random() + random() - 1) * .55 + (random() * 2 - 1) * .45, (random() - .5) * .3, i < 3 ? .992 + i * .003 : random() * .99, .0075 + .005 * random()]).sort((a, b) => a[1] - b[1]))
  // broken filaments where the bow has worked, in small tufts: height, angle, length in string radii, seed
  const tufts = Array.from({ length: 80 }, () => [random() * 2 - 1, random() * 6.283])
  instances(fuzz, 'fuzz', Array.from({ length: 560 }, () => { const [height, angle] = tufts[Math.floor(random() * 80)]; return [height + (random() - .5) * .1, angle + (random() - .5) * .5, .2 + .6 * random() ** 2.5, random()] }))
  add(scene, fuzz, fuzzVertex, fuzzFragment, { uId: { value: 1 } })
  add(scene, hairs, hairVertex, hairFragment)
  add(scene, cord, stringVertex, stringFragment, { uId: { value: 0 } })
  add(scene, fuzz, fuzzVertex, fuzzFragment, { uId: { value: 0 } })
  const dust = ribbon(-1, 1, 1), motes = new InstancedBufferAttribute(new Float32Array(MOTES * 4).fill(-9), 4), now = { value: 0 }
  dust.setAttribute('mote', motes); dust.instanceCount = MOTES
  add(scene, dust, dustVertex, dustFragment, { uNow: now })
  add(screen, new PlaneGeometry(2, 2), screenVertex, screenFragment)

  let shot = shots[framing].wide, wide = 1, aspect = 1, pixels = 1, gap = 1
  const solve = (high: number, reached: (value: number) => boolean) => { let low = 0; for (let i = 0; i < 24; i++) { const middle = (low + high) / 2; if (reached(middle)) high = middle; else low = middle } return high }
  /** Distance between the two strings on the screen, for a half gap in the scene and a camera angle. */
  const apart = (half: number, yaw: number, near: number, tanH: number) => half * Math.sin(yaw) / tanH * (1 / near + 1 / (near + 2 * half * Math.cos(yaw))) / 2
  let started = false, night = false, light = 0, lean = 0, travel = 0, inner = 0, outer = 0, swell = 0
  let turned = '', due = 0, next = 0, falling = 0
  /** What a finger set going, per string: how far aside, and for how long already. */
  const plucks = names.map(() => ({ far: 0, age: RING }))
  /** How far the bow holds each string aside. */
  const drags = [0, 0], spot = new Vector3()
  function shed(count: number, id: number) {
    for (; count > 0; count--) { motes.setXYZW(next, (random() - .5) * 1.6, (random() - .6) * shot.hank * 1.6, id + random() * .999, now.value - random() * .1); next = (next + 1) % MOTES }
    motes.needsUpdate = true; falling = 2.3
  }

  const { lerp, smoothstep } = MathUtils
  /** rest: the shot itself, at rest and without the way in or out. Its strings set the scene's measures. */
  function place(playing: number, rest = false) {
    const { seam, approach, enter } = goal, start = rest || approach >= 1 ? null : seam, away = start ? 1 - approach : 0, passing = rest ? 0 : enter
    const tanV = Math.tan(MathUtils.degToRad(shot.fov / 2)), tanH = tanV * aspect, settle = smoothstep(1 - away, 0, 1)
    let left = shot.near - .5 * passing, right = shot.far + .5 * passing, bowY = shot.bow
    let width = lerp(shot.width[0], shot.width[1], playing) * (1 + .05 * swell * playing) * (1 + 2.2 * passing)
    if (start) {
      // A hundredfold zoom only looks even when it multiplies.
      const span = (right - left) * ((start.x[1] - start.x[0]) / (right - left)) ** away, middle = lerp((start.x[0] + start.x[1]) / 2, (left + right) / 2, settle)
      left = middle - span / 2; right = middle + span / 2
      width *= (start.width / width) ** away; bowY = lerp(start.bow, bowY, settle)
      const tall = 2 * radius.inner * tanV / (start.width * tanH)
      uniforms.uCut.value.set((start.bow - start.bottom) * tall, (start.bow - start.top) * tall)
      uniforms.uTilt.value.set(-start.slope[0] * (1 - settle), -start.slope[1] * (1 - settle), 1 - 2 * bowY)
    } else { uniforms.uCut.value.set(-1e4, 1e4); uniforms.uTilt.value.set(0, 0, 0) }
    const near = radius.inner / (width * tanH), span = right - left
    // Two solves: the gap belongs to the picture at rest; the angle then holds both strings where they belong as the camera moves.
    if (rest) gap = solve(60, half => apart(half, shot.yaw, near, tanH) > span)
    const yaw = rest ? shot.yaw : solve(1.45, angle => apart(gap, angle, near, tanH) > span)
    const sin = Math.sin(yaw), cos = Math.cos(yaw), distance = near + gap * cos
    camera.position.set(sin * distance, -shot.below, cos * distance); camera.rotation.set(0, yaw, 0)
    camera.fov = shot.fov; camera.aspect = aspect; camera.near = .1; camera.far = 9000; camera.updateProjectionMatrix()
    // Shift the lens instead of tilting the camera: the strings stay upright and land where the text expects them.
    const shiftX = 2 * left - 1 + gap * sin / (near * tanH), shiftY = 1 - 2 * bowY - (shot.below - shot.hank) / (near * tanV)
    camera.projectionMatrix.elements[8] = -shiftX; camera.projectionMatrix.elements[9] = -shiftY
    face.set(sin, 0, cos)
    const key = (target: Vector3, x: number, y: number, z: number) => target.set(cos * x + sin * z, y, cos * z - sin * x).normalize()
    key(uniforms.uKey0.value, -.78, .5, .62); key(uniforms.uKey1.value, .88, .34, .10)
    uniforms.uPx.value = 2 * tanV / pixels; uniforms.uGap.value = gap
    // Far away the hair has to be longer to cross the picture; near by it must not reach the camera.
    uniforms.uReach.value = Math.min(start ? Math.max(26, 2.4 * near * tanH) : 26, (distance - 1.5) / Math.max(.2, sin))
    // The inner string is in focus at rest; while playing the lens follows the string that sounds.
    lens.set(distance - gap * cos * lerp(.8, lean * .5, playing), radius.inner * .062 / (gap * cos))
    return { bottom: (-1 - shiftY) * near * tanV - shot.below, height: 2 * near * tanV }
  }

  return {
    compile() { renderer.setRenderTarget(image); renderer.compile(scene, camera); renderer.setRenderTarget(null); renderer.compile(screen, camera) },
    set(state) { Object.assign(goal, state) },
    pluck(fromX, fromY, toX, toY, seconds) {
      let caught = false
      if (reduced.matches || !started) return caught
      for (const id of [0, 1]) {
        const base = spot.set(0, 0, id ? -gap : gap).project(camera), x = (base.x + 1) / 2, low = base.y, tall = spot.set(0, 1, id ? -gap : gap).project(camera).y - low
        // A tap counts on the string and a finger's width around it; a moving pointer has to cross.
        const tap = fromX === toX && fromY === toY, across = tap ? Math.abs(toX - x) < 22 / wide : (fromX < x) !== (toX < x)
        if (!across || plucks[id].age < .09) continue
        const height = 1 - 2 * (tap ? toY : fromY + (toY - fromY) * (x - fromX) / (toX - fromX)), speed = tap ? 0 : (toX - fromX) / Math.max(.004, seconds)
        const length = uniforms.uLen.value, foot = uniforms.uMid.value - length / 2
        plucks[id] = { far: (speed < 0 ? -1 : 1) * MathUtils.clamp(Math.abs(speed) * .35, .28, .8), age: 0 }
        sway[id].z = MathUtils.clamp((height - low) / tall, foot + length * .08, foot + length * .92)
        caught = true
      }
      return caught
    },
    frame(dt) {
      // Reduced motion keeps the picture still; only the light changes.
      const still = reduced.matches, jump = !started
      const ease = (from: number, to: number, rate: number) => { const next = from + (to - from) * (1 - Math.exp(-dt * rate)); return jump || Math.abs(to - next) < .002 ? to : next }
      const loud = (name: 'inner' | 'outer') => still || !goal.played ? 0 : goal.energy * (goal.played === name ? 1 : .06)
      const side = still || !goal.played ? 0 : goal.played === 'inner' ? 1 : -1, slid = still ? 0 : goal.bowTravel, moved = slid !== travel
      light = jump || Math.abs(goal.light - light) <= dt / 1.2 ? goal.light : light + Math.sign(goal.light - light) * dt / 1.2
      lean = ease(lean, side, 5); travel = slid
      // without light the lean cannot be seen, so there is nothing left to wait for
      const lift = still || !goal.played ? 0 : goal.phrase; swell = light ? ease(swell, lift, .7) : lift
      inner = ease(inner, loud('inner'), loud('inner') > inner ? 14 : 5); outer = ease(outer, loud('outer'), loud('outer') > outer ? 14 : 5); started = true
      now.value += dt; falling = Math.max(0, falling - dt)
      let ringing = false
      const rings = plucks.map((pluck, id) => {
        const hold = still || goal.played !== names[id] ? 0 : goal.pull * goal.energy * .09
        drags[id] = ease(drags[id], hold, 16); pluck.age = still ? RING : Math.min(RING, pluck.age + dt)
        const left = pluck.age < RING ? 1 - pluck.age / RING : 0
        // The eye sees two things: a slow swing that dies at once, and the blur of the note, which stays longer.
        sway[id].x = drags[id]; sway[id].y = pluck.far * Math.exp(-pluck.age * 6) * Math.cos(pluck.age * 46) * left; sway[id].w = Math.exp(-pluck.age * 22)
        if (left || drags[id] !== hold) ringing = true
        return Math.abs(pluck.far) * .85 * left * left * (1 - Math.exp(-pluck.age * 26))
      })
      const stroke = goal.played && !still ? goal.played + goal.pull : ''
      if (stroke) {
        const id = goal.played === 'inner' ? 0 : 1
        due += dt * 7 * goal.energy ** 3 + (stroke === turned ? 0 : 2 + 7 * goal.energy)
        if (due >= 1) { shed(Math.floor(due), id); due %= 1 }
      }
      turned = stroke

      // The night belongs to the shot: it is over before the camera or the strings are gone.
      const { approach, exit, lines } = goal, playing = smoothstep(light, 0, 1) * smoothstep(approach, .7, .95) * (1 - smoothstep(exit, 0, .4))
      uniforms.uDark.value = playing; place(still ? 0 : playing)
      uniforms.uShow.value.set(1 - smoothstep(exit, .05, .6), smoothstep(approach, .5, .85), smoothstep(approach, .72, .95) * (1 - smoothstep(exit, .4, .9)), exit)
      uniforms.uInk.value = smoothstep(approach, .02, .16) * (1 - smoothstep(approach, .35, .8))
      uniforms.uLines.value.set(lines[0] * 2 - 1, lines[1] * 2 - 1, 1 - lines[2] * 2, 1 - lines[3] * 2)
      if (night !== playing > .38) { night = !night; dark?.(night) }
      // louder is pressed harder
      bow.set(0, lean > 0 ? lean * (gap - radius.inner - .14 + .05 * inner) : lean * (gap - radius.outer - .14 + .05 * outer), shot.hank, travel)
      // both strings swing about as far, so the thicker one spreads less in its own diameters
      for (let i = 0; i <= 32; i++) { widths[i] = envelopeWidth(i / 32, inner + rings[0]) * radius.outer / radius.inner; widths[i + 33] = envelopeWidth(i / 32, outer + rings[1]) }
      renderer.setRenderTarget(image); renderer.render(scene, camera)
      renderer.setRenderTarget(null); renderer.render(screen, camera)
      return moved || ringing || falling > 0 || swell !== lift || light !== goal.light || lean !== side || inner !== loud('inner') || outer !== loud('outer')
    },
    resize(width, height, ratio) {
      wide = width; aspect = width / height; pixels = height * ratio; shot = shots[framing][aspect < .8 ? 'tall' : 'wide']
      image.setSize(Math.floor(width * ratio), Math.floor(height * ratio))
      const view = place(0, true)
      uniforms.uLen.value = view.height * shot.nodes; uniforms.uMid.value = view.bottom + view.height / 2
    },
    dispose() {
      // The still that takes over is light.
      if (night) dark?.(false)
      for (const mesh of meshes) { mesh.geometry.dispose(); mesh.material.dispose() }
      image.dispose()
    },
  }
}
