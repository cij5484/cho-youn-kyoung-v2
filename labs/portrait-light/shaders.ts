/** Lengths are pixels of the photograph; z points at the viewer and the wall is z = 0. */
export const HALL = 1023, TALL = 1537
export const vertex = /* glsl */`
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0., 1.); }`

export const fragment = /* glsl */`
precision highp float;
uniform sampler2D photo, relief, figure, layers, letters;
uniform vec2 origin, box, lean;
uniform vec3 lamp;
uniform float scale, ratio, power, open, time;
out vec4 color;
const vec2 size = vec2(${HALL}., ${TALL}.);
const float stand = 130.;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
bool within(vec2 uv) { return uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.; }
// Behind each other: the instrument with the hands, and the body. The skirt runs on below the photograph, so its last row stands for what is under it.
vec3 behind(vec2 uv, float blur) { return uv.x > 0. && uv.x < 1. && uv.y > 0. ? textureLod(layers, vec2(uv.x, min(uv.y, .998)), max(0., blur - 1.)).rgb : vec3(0); }
/** How much of the lamp reaches a point: walks towards it and looks for anything standing in between. */
float reach(vec3 from, float skin, float strength) {
  vec3 way = lamp - from; float dark = 0.;
  // The instrument is held out in front, thin and nearly flat: its shadow is found directly and keeps its outline.
  // strength is how much of it falls here: whole on the wall, lighter on the dress, never across the face.
  if (strength > 0.) {
    float t = (390. - from.z) / max(1., way.z);
    if (t < 1.) dark = behind((from.xy + way.xy * t + lean) / size, clamp(log2(1. + 3. * t / (1. - t)), 0., 5.)).r * strength;
  }
  // Each look is as wide as the gap to the next one: soft shadows without grain.
  float near = max(0., stand - from.z) / max(1., way.z), span = clamp((340. - from.z) / max(1., way.z), 0., 1.) - near;
  float gap = length(way.xy) * span / 16., start = .5 + .25 * (hash(gl_FragCoord.xy) - .5), blur = clamp(log2(max(1., gap * 1.25)), 1., 6.);
  if (span > 0.) for (int i = 0; i < 16; i++) {
    float t = near + span * (float(i) + start) / 16.;
    vec3 at = from + way * t, there = behind((at.xy + lean) / size, blur);
    dark = max(dark, there.g * smoothstep(skin, skin + 16. + 130. * t, there.b * 320. + stand - at.z));
  }
  return 1. - dark;
}
vec3 linear(vec3 c) { return c * c * (c * .305306 + .682171) + c * .012523; }
vec3 film(vec3 c) { c = max(vec3(0), c); return clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.); }
void main() {
  vec2 css = vec2(gl_FragCoord.x, box.y * ratio - gl_FragCoord.y) / ratio, p = (css - origin) / scale, uv = (p + lean) / size;
  const vec3 warm = vec3(1., .86, .68), cool = vec3(.34, .36, .62);
  float cover = within(uv) ? texture(figure, uv).r : 0.;
  vec3 seen = vec3(0);
  float word = texture(letters, css / box).r;
  if (cover < .995) {
    vec3 at = vec3(p, 0.), way = lamp - at; float far = length(way);
    float fall = pow(1. + dot(way, way) / 230000., -1.35) * way.z / far;
    float grain = noise(p * .9) * .5 + noise(p * vec2(.045, .06)) * .5;
    vec3 wall = mix(vec3(.115, .095, .13) * (.86 + .28 * grain), vec3(.86, .81, .72), word);
    float lit = fall * reach(at, 4., 1.);
    seen = wall * (warm * lit * power * 3.6 + cool * .012);
  }
  vec3 raised = vec3(.907, .871, .807);
  raised = mix(raised, vec3(.01), word);
  if (cover > .004) {
    vec3 shot = texture(photo, uv).rgb, about = texture(figure, uv).rgb; vec4 map = textureLod(relief, uv, about.b * 2.2);
    vec3 body = linear(clamp((shot - (1. - cover) * .628) / max(cover, .08), 0., 1.));
    vec2 tilt = map.rg * 2. - 1.; tilt.y = -tilt.y;
    vec3 n = normalize(vec3(tilt, sqrt(max(.04, 1. - dot(tilt, tilt)))));
    vec3 at = vec3(p, map.b * 320. + stand), way = lamp - at; float far = length(way); way /= far;
    float fall = pow(1. + far * far / 230000., -1.35), wrap = mix(.1, .42, about.b);
    float facing = max(0., (dot(n, way) + wrap) / (1. + wrap)), clear = reach(at, 26. + 40. * about.b, (1. - smoothstep(.2, .5, textureLod(layers, uv, 0.).r)) * smoothstep(480., 680., p.y) * .7);
    vec3 half_ = normalize(way + vec3(0, 0, 1));
    float shine = pow(max(0., dot(n, half_)), 22.), fine = dot(body, vec3(.3, .5, .2));
    // Silk answers with its own colour gone pale, lacquer and hair with the lamp's.
    vec3 gloss = about.g * mix(vec3(.55, .32, .95), vec3(1), .25) * (.10 + 2.2 * fine) * shine * 1.1 + (1. - about.g) * (1. - about.b) * vec3(.10) * pow(shine, 2.4);
    vec3 glow = body * (warm * facing * clear * 6.4 + cool * .05 * (.6 + .4 * n.y * -1.));
    // Light creeping through at the edge of a shadow is red in skin.
    glow += body * about.b * vec3(.5, .08, .03) * facing * clear * (1. - clear) * 4.;
    vec3 stage = glow * mix(1., 1., power) * fall + gloss * warm * clear * fall * 5.;
    stage = body * cool * .010 + stage * power;
    seen = mix(seen, stage, cover);
    raised = mix(raised, body, cover);
  }
  // The lamp itself: a haze around it, broken by the drifting air.
  float haze = exp(-length(p - lamp.xy) / 210.);
  seen += warm * haze * power * .035 * (.75 + .5 * noise(p * .006 + time * .05));
  vec3 shown = pow(film(seen), vec3(1. / 2.2)), day = mix(raised * 12.92, 1.055 * pow(max(raised, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, raised));
  // House lights rise from below, as they do in a hall.
  float up = smoothstep(0., 1., open * 1.7 - (1. - css.y / box.y) * .7);
  shown = mix(shown, day * mix(vec3(1., .80, .58), vec3(1), up), up);
  color = vec4(shown + (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) / 200., 1.);
}`

export const dustVertex = /* glsl */`
in vec3 position; in float seed;
uniform sampler2D figure; uniform vec2 origin, box; uniform vec3 lamp; uniform float scale, ratio, time, power, open;
out float shine;
void main() {
  vec3 p = position; float t = time * (.35 + seed * .5);
  p.xy += vec2(sin(t * .31 + seed * 40.) * 70. + t * 6., cos(t * .23 + seed * 90.) * 50. - t * 9.);
  vec2 room = box / scale; p.xy = mod(p.xy, room) - origin / scale;
  vec3 way = lamp - vec3(p.xy, p.z); float near = exp(-dot(way.xy, way.xy) / 90000.);
  shine = near * power * (1. - open) * (.35 + .65 * pow(.5 + .5 * sin(t * 1.7 + seed * 200.), 3.));
  vec2 css = p.xy * scale + origin;
  shine *= 1. - (p.x > 0. && p.x < ${HALL}. && p.y > 0. ? textureLod(figure, vec2(p.x / ${HALL}., min(p.y / ${TALL}., .998)), 3.).r : 0.);
  gl_Position = vec4(css.x / box.x * 2. - 1., 1. - css.y / box.y * 2., 0., 1.);
  gl_PointSize = (1.4 + 3.2 * seed * seed) * ratio;
}`
export const dustFragment = /* glsl */`
precision mediump float; in float shine; out vec4 color;
void main() { float d = length(gl_PointCoord - .5) * 2.; color = vec4(vec3(1., .88, .7) * shine * smoothstep(1., .1, d) * .8, 1.); }`
