import { BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, DataTexture, GLSL3, HalfFloatType, DataUtils, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PerspectiveCamera, Points, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Texture, TextureLoader, Vector2, Vector3, Vector4, type WebGLRenderer } from 'three'
import type { StageScene } from '../../src/gl/stage.ts'
import paperUrl from '../../src/landscape/assets/hanji.webp'
import shapesUrl from './assets/shapes.webp'
import { loudness, type Hand } from './listen.ts'
import { body, shape } from './shapes.ts'

const clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (t: number) => t * t * (3 - 2 * t)
/** ?at=3 opens the ink three seconds in, for photographs. */
const START = Number(new URLSearchParams(location.search).get('at')) || 0
const WX = 28, WY = 20

const vertex = /* glsl */`
precision highp float;
in vec4 aHaegeum, aLand, aName, aSeed; in vec3 aFace; in float aKind;
uniform vec4 uWeight; uniform float uTime, uIntro, uStage, uLoud, uScale, uAspect, uFar, uThin, uFit; uniform vec2 uTurn; uniform vec3 uSoak; uniform sampler2D uWake;
out float vInk; out float vTint; out float vWash;
/** Slow eddies: each turn bends the last, which draws the grains out into threads as ink does in water. */
vec3 eddy(vec3 p, float t) {
  vec3 q = p; float f = 1.35, k = .42;
  for (int i = 0; i < 5; i++) { q += vec3(sin(q.z * f + t) + cos(q.y * f * 1.1 - t * .7), sin(q.x * f + t * .8) + cos(q.z * f * .9 + 1.3), sin(q.y * f - t * .6) + cos(q.x * f * 1.2 + 2.1)) * k; f *= 1.9; k *= .47; }
  return q - p;
}
float bell(float t) { return sin(t * 3.14159); }
void main() {
  float a = aSeed.x, b = aSeed.y, c = aSeed.z, edge = mix(.955, .80, uWeight.y), wash = smoothstep(edge - .008, edge + .008, aSeed.w * (1. - .5 * uWeight.y * step(2., aKind)));
  // the drop: a small ball of ink
  float th = a * 6.2832, cz = b * 2. - 1., bloom = smoothstep(.02, .62, uIntro);
  // A thin skin, not a filled ball: folded over and over it shows edges, as ink in water does.
  vec3 skin = vec3(cos(th) * sqrt(1. - cz * cz), cz, sin(th) * sqrt(1. - cz * cz)) * (1. - .05 * c);
  vec3 drop = skin * mix(.045, .34, bloom); drop.y += mix(1.05, .12, 1. - pow(1. - clamp(uIntro * 2.6, 0., 1.), 2.)); vec3 veil = skin * vec3(max(.42, uAspect * .52), .5, .5);
  // the instrument turns slowly
  vec3 h = aHaegeum.xyz; float bow = step(aHaegeum.w, 0.);
  h.z += bow * sin(uTime * .9) * .17; h *= uFit;
  float cy = cos(uTurn.x), sy = sin(uTurn.x), cx = cos(uTurn.y), sx = sin(uTurn.y); mat3 turn = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy); mat3 nod = mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx);
  h = nod * turn * h; vec3 n = nod * turn * aFace; float solid = dot(aFace, aFace);
  // Lacquer: dark at the edge, a wet light down one side, nothing on the far side.
  float light = pow(max(dot(n, normalize(vec3(-.45, .5, .8))), 0.), 5.), hTone = abs(aHaegeum.w) * mix(1., (.78 + .4 * pow(1. - max(n.z, 0.), 1.4)) * (1. - .80 * light) * smoothstep(-.12, .12, n.z), solid);
  // the land
  vec3 l = aLand.xyz; float kind = floor(aKind), mirrored = step(.25, fract(aKind)), lTone = aLand.w;
  if (kind == 1.) { l.x += sin(uTime * .23) * .10; l.y += sin(uTime * .8) * .006; }
  if (kind >= 2.) {
    float k = kind - 2., beat = sin(uTime * (1.7 + k * .2) + k * 2.) * .5 + .5, middle = (uAspect > .8 ? vec3(.565, .74, .77)[int(k)] : vec3(.49, .65, .7)[int(k)]) * (uFar - aLand.z) / uFar;
    l.y = middle + (l.y - middle) * mix(1., .72, beat) + beat * .03; l.x += sin(uTime * .16 + k) * .16; l.y += sin(uTime * .31 + k * 1.7) * .035;
  }
  float ripple = sin(l.y * 95. + uTime * 1.6) * .012 + sin(l.y * 41. - uTime * 1.1) * .016; l.x += mirrored * ripple * (1.3 + (a - .5) * 3.);
  // the name
  vec3 m = aName.xyz; float mTone = aName.w;

  float late = .34, wait = mix(b, a, .16);
  float t0 = smoothstep(0., 1., clamp((uIntro - .30 - wait * .22) / .48, 0., 1.));
  float s1 = clamp(uStage, 0., 1.), s2 = clamp(uStage - 1., 0., 1.);
  float t1 = smoothstep(0., 1., clamp((s1 - wait * late) / (1. - late), 0., 1.)), t2 = smoothstep(0., 1., clamp((s2 - wait * late) / (1. - late), 0., 1.));
  vec3 p = mix(mix(mix(drop, h, t0), l, t1), m, t2); p = mix(p, veil, smoothstep(.05, .75, max(bell(t1), bell(t2))));
  float tone = mix(mix(mix(.8, hTone, t0), lTone, t1), mTone, t2), loose = max(bloom * (1. - t0), max(bell(t1), bell(t2)));
  p += eddy(p * 1.3 + vec3(uTime * .04), uTime * .16) * loose * mix(.30, .62, max(t0, bloom)) * vec3(min(1., uAspect + .15), 1., 1.);
  // Even at rest a little of it smokes away, more when the music swells.
  float smoke = step(.93, c) * (1. - loose), life = fract(uTime * (.05 + .04 * b) + a);
  p += (eddy(p * 2.2 + a * .2, uTime * .3) * .55 + vec3(0., .16, 0.)) * smoke * life * (.16 + .75 * uLoud) * (1. - .6 * s1 * (1. - s2));
  tone *= mix(1., (1. - life) * .8 * (1. - wash), smoke);
  // Name and land part in depth as the page moves on.
  p.z += t1 * (1. - t2) * (uStage - 1.) * .9;
  vec4 seen = viewMatrix * vec4(p, 1.), at = projectionMatrix * seen; vec2 where = at.xy / at.w;
  vec4 wake = texture(uWake, where * .5 + .5); float stir = min(1., length(wake.xy) * 4.5);
  vec3 swirl = eddy(vec3(where * 2.6, a * .5), uTime * .5);
  at.xy += (wake.xy * vec2(1. / uAspect, 1.) * (.75 + .7 * b) + swirl.xy * stir * .30) * at.w;
  // Strings and bow hair stay thin.
  float thin = (1. - step(.5, dot(aFace, aFace))) * uWeight.x * (1. - loose); wash *= 1. - thin;
  float free = clamp(max(loose, stir), 0., 1.), depth = uFar / -seen.z;
  float fine = dot(uWeight.xyz, vec3(1.7, 2., 1.45)) * mix(.75, 1.5, b * b), size = mix(fine, fine * 1.7, free) * (1. - .25 * thin);
  // Few grains are wide and faint: the wet edge that the paper drinks.
  size = mix(size, mix(18., 10., uWeight.y) + 14. * b + 14. * free, wash);
  gl_PointSize = max(1., size * uScale * depth); gl_Position = at;
  vInk = tone * mix(dot(uWeight.xyz, vec3(.95, .8, .9)) * uThin * mix(1., .42, free), mix(.035, .15, uWeight.y * (1. - free)), wash); vTint = free * (.35 + .65 * b); vWash = wash;
  // Where the ink has settled the paper has drunk it, and the painting is there.
  vInk *= 1. - uSoak.x * step(aKind, 1.9) * .82 * (1. - stir); vInk *= 1. - uSoak.y * .6 * step(.9, aName.w) * (1. - stir);
  vInk *= 1. - uSoak.z * solid * .93 * (1. - stir) * (1. - smoke);
  if (tone < .012) gl_Position = vec4(2., 2., 2., 1.);
}`
const grain = /* glsl */`
precision highp float; in float vInk, vTint, vWash; out vec4 color;
void main() {
  float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
  float a = vInk * mix(1. - smoothstep(.55, 1., d), (1. - d) * (1. - d) * 1.6, vWash);
  vec3 ink = mix(vec3(.075, .068, .066), vec3(.205, .115, .37), vTint * .75); color = vec4(ink * a, a);
}`
const carve = /* glsl */`
precision highp float; in vec4 aHaegeum; in vec3 aFace; uniform float uTime, uFit, uAspect; uniform vec2 uTurn; uniform sampler2D uWake; out vec3 vN, vH; out float vTone;
void main() {
  vec3 h = aHaegeum.xyz; vH = h; h.z += step(aHaegeum.w, 0.) * sin(uTime * .9) * .17; h *= uFit;
  float cy = cos(uTurn.x), sy = sin(uTurn.x), cx = cos(uTurn.y), sx = sin(uTurn.y); mat3 turn = mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx) * mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy);
  vN = turn * aFace; vTone = abs(aHaegeum.w); vec4 at = projectionMatrix * viewMatrix * vec4(turn * h, 1.);
  at.xy += texture(uWake, at.xy / at.w * .5 + .5).xy * vec2(1. / uAspect, 1.) * at.w; gl_Position = at;
}`
const lacquer = /* glsl */`
precision highp float; in vec3 vN, vH; in float vTone; uniform sampler2D uPaper, uWake; uniform vec2 uPixels; uniform float uSoak; out vec4 color;
void main() {
  vec3 n = normalize(vN); vec2 screen = gl_FragCoord.xy / uPixels; float fibre = texture(uPaper, screen * uPixels / 720.).r, streak = texture(uPaper, vec2(vH.x + vH.z, vH.y) * vec2(3., .8)).r - .5;
  // Three pools of ink, one over another, and the bare paper left for the light.
  float wood = step(vTone, .36), light = dot(n, normalize(vec3(-.45, .55, .75))) + streak * .35;
  float ink = .96 - .34 * smoothstep(.55, .72, light) - .34 * smoothstep(.86, .95, light) - .10 * smoothstep(-.1, .5, dot(n, normalize(vec3(.8, .1, .4))));
  ink = mix(ink, .24 + .16 * smoothstep(-.2, .5, sin(vH.z * 210. + streak * 9.)) + streak * .3, wood) * mix(vTone, 1., wood);
  float edge = smoothstep(.0, .22, abs(n.z)), wet = smoothstep(0., 1., clamp(uSoak * 1.7 - fibre * .7, 0., 1.)) * (1. - min(1., length(texture(uWake, screen).xy) * 5.));
  // Opaque while it is there: what is behind must not show through.
  if (wet < .02) discard;
  vec3 paper = vec3(.957, .941, .910), look = mix(paper, vec3(.075, .068, .066), clamp(ink * (1. - (fibre - .5) * .4), 0., 1.));
  float a = wet * edge; color = vec4(look * a, a);
}`
const print = /* glsl */`
precision highp float; in vec4 aAt; in vec2 aUv; in float aKind; uniform float uTime, uStage; out vec2 vUv; out float vTone, vMirror, vFar; out vec2 vAt;
void main() {
  vec3 p = aAt.xyz; if (floor(aKind) == 1.) { p.x += sin(uTime * .23) * .10; p.y += sin(uTime * .8) * .006; }
  if (aKind < 9.) p.z += (uStage - 1.) * .9;
  vAt = p.xy; vFar = 1. - aAt.z * .2493; vUv = aUv; vTone = aAt.w; vMirror = step(.25, fract(aKind)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`
const drink = /* glsl */`
precision highp float; uniform sampler2D uSheet, uPaper, uWake; uniform float uTime, uSoak; uniform vec2 uPixels; in vec2 vUv, vAt; in float vTone, vMirror, vFar; out vec4 color;
void main() {
  vec2 screen = gl_FragCoord.xy / uPixels, wake = texture(uWake, screen).xy;
  vec2 q = vUv - wake * vec2(.10, -.10); q.x += vMirror * (sin(vAt.y * 95. + uTime * 1.6) * .006 + sin(vAt.y * 41. - uTime * 1.1) * .008);
  float ink = texture(uSheet, q).r * vTone, fibre = texture(uPaper, screen * uPixels / 720.).r;
  ink *= 1. - vMirror * smoothstep(-.42, -.80, vAt.y / vFar) * .85;
  // It comes through along the fibres first.
  float wet = smoothstep(0., 1., clamp(uSoak * 1.7 - fibre * .7, 0., 1.)) * (1. - min(1., length(wake) * 8.));
  float a = clamp(ink * wet * (1. - (fibre - .5) * .5), 0., 1.); color = vec4(vec3(.075, .068, .066) * a, a);
}`
const sheet = /* glsl */`
precision highp float; uniform sampler2D uPaper; uniform vec2 uSize; in vec2 at; out vec4 color;
void main() { vec3 fibre = texture(uPaper, at * uSize / 720.).rgb; float far = length((at - .5) * vec2(1.1, 1.)); color = vec4(vec3(.957, .941, .910) * (1. + (fibre.r - .56) * .16) * (1. - far * far * .13), 1.); }`

export function createInk(renderer: WebGLRenderer, hand: Hand): StageScene {
  renderer.autoClear = false
  const camera = new PerspectiveCamera(28, 1, .1, 30), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1), far = 1 / Math.tan(14 * Math.PI / 180)
  camera.position.z = far
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const paper = new TextureLoader().load(paperUrl); paper.wrapS = paper.wrapT = RepeatWrapping
  const wakeData = new Uint16Array(WX * WY * 4), wake = new DataTexture(wakeData, WX, WY, RGBAFormat, HalfFloatType); wake.minFilter = wake.magFilter = LinearFilter
  const flow = new Float32Array(WX * WY * 2), next = new Float32Array(WX * WY * 2)
  const u = { uWeight: { value: new Vector4(1) }, uTime: { value: 0 }, uIntro: { value: START / 6.5 }, uStage: { value: 0 }, uLoud: { value: 0 }, uScale: { value: 1 }, uAspect: { value: 1 }, uFar: { value: far }, uThin: { value: 1 }, uFit: { value: 1 }, uTurn: { value: new Vector2() }, uSoak: { value: new Vector3() }, uWake: { value: wake } }
  const material = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: vertex, fragmentShader: grain, uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor })
  const points = new Points(new BufferGeometry(), material); points.frustumCulled = false
  const scene = new Scene(); scene.add(points)
  const pixels = new Vector2(1, 1), blend = { transparent: true, depthTest: false, depthWrite: false, side: 2 as const, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const
  const sheetMap = new Texture(), words = { value: null as CanvasTexture | null }
  const printed = (map: { value: Texture | null }, soak: { value: number }) => { const one = new Mesh(new BufferGeometry(), new ShaderMaterial({ glslVersion: GLSL3, ...blend, vertexShader: print, fragmentShader: drink, uniforms: { uSheet: map, uPaper: { value: paper }, uWake: u.uWake, uTime: u.uTime, uStage: u.uStage, uSoak: soak, uPixels: { value: pixels } } })); one.frustumCulled = false; one.renderOrder = -1; scene.add(one); return one }
  const soaks = [{ value: 0 }, { value: 0 }], prints = printed({ value: sheetMap }, soaks[0]), letters = printed(words, soaks[1])
  const solid = body(), carved = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(solid.at, 4)).setAttribute('aHaegeum', new BufferAttribute(solid.at, 4)).setAttribute('aFace', new BufferAttribute(solid.face, 3)).setIndex(new BufferAttribute(solid.index, 1)),
    new ShaderMaterial({ glslVersion: GLSL3, ...blend, depthTest: true, depthWrite: true, vertexShader: carve, fragmentShader: lacquer, uniforms: { uTime: u.uTime, uFit: u.uFit, uAspect: u.uAspect, uTurn: u.uTurn, uWake: u.uWake, uPaper: { value: paper }, uPixels: { value: pixels }, uSoak: { value: 0 } } }))
  carved.frustumCulled = false; carved.renderOrder = -2; scene.add(carved)
  const size = new Vector2(1, 1), back = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, vertexShader: 'out vec2 at; void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: sheet, uniforms: { uPaper: { value: paper }, uSize: { value: size } } }))
  back.frustumCulled = false; const room = new Scene(); room.add(back)
  const picture = new Image(); let ready = false, gone = false, aspect = 1, made = '', clock = START, progress = hand.progress, lx = 0, ly = 0, px = 0, py = 0, was = false
  picture.src = shapesUrl; picture.decode().then(() => { if (gone) return; sheetMap.image = picture; sheetMap.flipY = false; sheetMap.minFilter = LinearMipmapLinearFilter; sheetMap.needsUpdate = true; ready = true; make() }, () => { /* the paper stays empty */ })
  function make() {
    const name = aspect.toFixed(2); if (!ready || name === made || aspect <= 0) return
    made = name
    const count = aspect < .8 ? 66000 : 120000, all = shape(count, picture, aspect, far), geometry = new BufferGeometry()
    for (const [key, data, items] of [['position', all.haegeum, 4], ['aHaegeum', all.haegeum, 4], ['aFace', all.faces, 3], ['aLand', all.land, 4], ['aKind', all.kind, 1], ['aName', all.name, 4], ['aSeed', all.seed, 4]] as const) geometry.setAttribute(key, new BufferAttribute(data, items))
    points.geometry.dispose(); points.geometry = geometry
    const quads = (at: Float32Array, uv: Float32Array, kind: Float32Array) => { const g = new BufferGeometry(); for (const [key, data, items] of [['position', at, 4], ['aAt', at, 4], ['aUv', uv, 2], ['aKind', kind, 1]] as const) g.setAttribute(key, new BufferAttribute(data, items)); return g }
    prints.geometry.dispose(); prints.geometry = quads(all.prints.at, all.prints.uv, all.prints.kind)
    const [w, h] = all.board.map(v => v / 2), square = [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]
    letters.geometry.dispose(); letters.geometry = quads(new Float32Array(square.flatMap(([x, y]) => [(x * 2 - 1) * w, (y * 2 - 1) * h, 0, .96])), new Float32Array(square.flatMap(([x, y]) => [x, 1 - y])), new Float32Array(6).fill(9))
    words.value?.dispose(); words.value = new CanvasTexture(all.lettering); words.value.flipY = false; words.value.minFilter = LinearMipmapLinearFilter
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
    loading: () => !ready,
    resize(width, height, ratio) {
      aspect = width / height; camera.aspect = aspect; camera.updateProjectionMatrix(); size.set(width, height); pixels.set(width * ratio, height * ratio); u.uAspect.value = aspect
      // Fewer real pixels under a grain: it may not get thinner than one, so it gets paler.
      const scale = height * ratio / 900; u.uScale.value = scale; u.uThin.value = aspect < .8 ? 1 : .95; u.uFit.value = aspect < .8 ? .74 : 1.06
      make()
    },
    frame(dt, now) {
      if (ready) { clock += dt; if (still.matches) u.uIntro.value = 1; else u.uIntro.value = Math.min(1, u.uIntro.value + dt / 6.5) }
      u.uTime.value = still.matches ? 4 : clock
      u.uLoud.value += (loudness(clock + 6) - u.uLoud.value) * (1 - Math.exp(-dt * 5))
      progress += (hand.progress - progress) * (1 - Math.exp(-dt * 4))
      const p = progress, stage = clamp((p - .08) / .34) + clamp((p - .58) / .34); u.uStage.value = stage
      // Scrolling before the drop has opened must not wait for it.
      if (stage > .02) u.uIntro.value = Math.max(u.uIntro.value, clamp(stage * 3))
      soaks[0].value = clamp((stage - .9) / .1) * (1 - clamp((stage - 1.02) / .14)); soaks[1].value = clamp((stage - 1.88) / .12); 
      const whole = clamp((u.uIntro.value - .84) / .14) * (1 - clamp((stage - .015) / .09)); carved.material.uniforms.uSoak.value = whole; carved.visible = whole > 0
      u.uSoak.value.set(soaks[0].value, soaks[1].value, whole)
      prints.visible = soaks[0].value > 0; letters.visible = soaks[1].value > 0
      const s1 = ease(clamp(stage)), s2 = ease(clamp(stage - 1)); u.uWeight.value.set(1 - s1, s1 * (1 - s2), s2, 0)
      lx += ((hand.on ? hand.x : 0) - lx) * (1 - Math.exp(-dt * 2.5)); ly += ((hand.on ? hand.y : 0) - ly) * (1 - Math.exp(-dt * 2.5))
      u.uTurn.value.set((aspect < .8 ? .42 : .62) + Math.sin(u.uTime.value * .23) * (aspect < .8 ? .2 : .4) + lx * (aspect < .8 ? .15 : .5), .10 - ly * .16)
      camera.position.set(lx * .16 * s1, ly * .08 * s1, far); camera.lookAt(0, 0, -.6); camera.updateMatrixWorld()
      stir(dt); void now
      renderer.setRenderTarget(null); renderer.clear(); renderer.render(room, flat); if (ready) renderer.render(scene, camera)
      return !still.matches || Math.abs(progress - hand.progress) > .001 || !ready
    },
    dispose() { gone = true; points.geometry.dispose(); material.dispose(); back.geometry.dispose(); back.material.dispose(); paper.dispose(); wake.dispose(); for (const one of [prints, letters, carved]) { one.geometry.dispose(); one.material.dispose() } sheetMap.dispose(); words.value?.dispose() },
  }
}
