export const vertex = /* glsl */`
precision highp float;
in vec4 aHaegeum, aLand, aSeed; in vec3 aFace; in float aKind;
uniform vec2 uWeight; uniform float uTime, uIntro, uStage, uDepth, uLoud, uScale, uAspect, uFar, uThin, uFit; uniform vec2 uTurn; uniform vec2 uSoak; uniform sampler2D uWake;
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

  float late = .34, wait = mix(b, a, .16);
  float t0 = smoothstep(0., 1., clamp((uIntro - .30 - wait * .22) / .48, 0., 1.));
    float t1 = smoothstep(0., 1., clamp((uStage - wait * late) / (1. - late), 0., 1.));
  vec3 p = mix(mix(drop, h, t0), l, t1); p = mix(p, veil, smoothstep(.05, .75, bell(t1)));
  float tone = mix(mix(.8, hTone, t0), lTone, t1), loose = max(bloom * (1. - t0), bell(t1));
  p += eddy(p * 1.3 + vec3(uTime * .04), uTime * .16) * loose * mix(.30, .62, max(t0, bloom)) * vec3(min(1., uAspect + .15), 1., 1.);
  // Even at rest a little of it smokes away, more when the music swells.
  float smoke = step(.93, c) * (1. - loose), life = fract(uTime * (.05 + .04 * b) + a);
  p += (eddy(p * 2.2 + a * .2, uTime * .3) * .55 + vec3(0., .16, 0.)) * smoke * life * (.16 + .75 * uLoud) * (1. - .6 * uStage);
  tone *= mix(1., (1. - life) * .8 * (1. - wash), smoke);
  // The land opens in depth as the page moves on.
  p.z += t1 * uDepth;
  vec4 seen = viewMatrix * vec4(p, 1.), at = projectionMatrix * seen; vec2 where = at.xy / at.w;
  vec4 wake = texture(uWake, where * .5 + .5); float stir = min(1., length(wake.xy) * 4.5);
  vec3 swirl = eddy(vec3(where * 2.6, a * .5), uTime * .5);
  at.xy += (wake.xy * vec2(1. / uAspect, 1.) * (.75 + .7 * b) + swirl.xy * stir * .30) * at.w;
  // Strings and bow hair stay thin.
  float thin = (1. - step(.5, dot(aFace, aFace))) * uWeight.x * (1. - loose); wash *= 1. - thin;
  float free = clamp(max(loose, stir), 0., 1.), depth = uFar / -seen.z;
  float fine = dot(uWeight, vec2(1.7, 2.)) * mix(.75, 1.5, b * b), size = mix(fine, fine * 1.7, free) * (1. - .25 * thin);
  // Few grains are wide and faint: the wet edge that the paper drinks.
  size = mix(size, mix(18., 10., uWeight.y) + 14. * b + 14. * free, wash);
  gl_PointSize = max(1., size * uScale * depth); gl_Position = at;
  vInk = tone * mix(dot(uWeight, vec2(.95, .8)) * uThin * mix(1., .42, free), mix(.035, .15, uWeight.y * (1. - free)), wash); vTint = free * (.35 + .65 * b); vWash = wash;
  // Where the ink has settled the paper has drunk it, and the painting is there.
  vInk *= 1. - uSoak.x * step(aKind, 1.9) * .82 * (1. - stir);
  vInk *= 1. - uSoak.y * solid * .93 * (1. - stir) * (1. - smoke);
  if (tone < .012) gl_Position = vec4(2., 2., 2., 1.);
}`
export const grain = /* glsl */`
precision highp float; in float vInk, vTint, vWash; out vec4 color;
void main() {
  float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
  float a = vInk * mix(1. - smoothstep(.55, 1., d), (1. - d) * (1. - d) * 1.6, vWash);
  vec3 ink = mix(vec3(.075, .068, .066), vec3(.205, .115, .37), vTint * .75); color = vec4(ink * a, a);
}`
export const carve = /* glsl */`
precision highp float; in vec4 aHaegeum; in vec3 aFace; uniform float uTime, uFit, uAspect; uniform vec2 uTurn; uniform sampler2D uWake; out vec3 vN, vH; out float vTone;
void main() {
  vec3 h = aHaegeum.xyz; vH = h; h.z += step(aHaegeum.w, 0.) * sin(uTime * .9) * .17; h *= uFit;
  float cy = cos(uTurn.x), sy = sin(uTurn.x), cx = cos(uTurn.y), sx = sin(uTurn.y); mat3 turn = mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx) * mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy);
  vN = turn * aFace; vTone = abs(aHaegeum.w); vec4 at = projectionMatrix * viewMatrix * vec4(turn * h, 1.);
  at.xy += texture(uWake, at.xy / at.w * .5 + .5).xy * vec2(1. / uAspect, 1.) * at.w; gl_Position = at;
}`
export const lacquer = /* glsl */`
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
export const print = /* glsl */`
precision highp float; in vec4 aAt; in vec2 aUv; in float aKind; uniform float uTime, uDepth; out vec2 vUv; out float vTone, vMirror, vFar; out vec2 vAt;
void main() {
  vec3 p = aAt.xyz; if (floor(aKind) == 1.) { p.x += sin(uTime * .23) * .10; p.y += sin(uTime * .8) * .006; }
  p.z += uDepth;
  vAt = p.xy; vFar = 1. - aAt.z * .2493; vUv = aUv; vTone = aAt.w; vMirror = step(.25, fract(aKind)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`
export const drink = /* glsl */`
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
export const sheet = /* glsl */`
precision highp float; uniform sampler2D uPaper; uniform vec2 uSize; in vec2 at; out vec4 color;
void main() { vec3 fibre = texture(uPaper, at * uSize / 720.).rgb; float far = length((at - .5) * vec2(1.1, 1.)); color = vec4(vec3(.957, .941, .910) * (1. + (fibre.r - .56) * .16) * (1. - far * far * .13), 1.); }`
