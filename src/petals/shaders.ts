/** One length is the size of the lettering; z comes towards the reader, y goes up. */
const common = /* glsl */`
precision highp float; precision highp sampler2D;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
/** How much wind a place of the lettering withstands. */
float hold(vec2 p) { return .09 + .30 * (noise(p * 9. + 4.) * .62 + noise(p * 31.) * .38); }`

export const vertex = /* glsl */`
precision highp float; in vec3 position; out vec2 at;
void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0, 1); }`

/** Where the wind or a hand has been lately: 1 just now, 0 long ago. */
export const trace = /* glsl */`
${common}
in vec2 at; out vec4 result;
uniform sampler2D before; uniform vec4 name; uniform vec4 stroke; uniform float dt, front, part, force;
void main() {
  vec2 p = name.xy + at * name.zw; float f = texture(before, at).r - dt * .10;
  float s = p.x - p.y * .35 + noise(p * 2.3) * .55, band = smoothstep(front, front - .2, s) * smoothstep(front - 1.1, front - .8, s);
  f += dt * 4.2 * band * smoothstep(part - .12, part + .12, noise(p * 1.7 + floor(part * 90.)));
  vec2 way = stroke.zw - stroke.xy, from = p - stroke.xy; float near = length(from - way * clamp(dot(from, way) / max(dot(way, way), 1e-6), 0., 1.));
  f += force * exp(-near * near / .035);
  result = vec4(clamp(f, 0., 1.), 0, 0, 1);
}`

/** Offset from home and age in the first target, velocity in the second. */
export const fly = /* glsl */`
${common}
in vec2 at; layout(location = 0) out vec4 place; layout(location = 1) out vec4 speed;
uniform sampler2D places, speeds, homes, bare; uniform vec4 name, view; uniform vec4 stroke; uniform vec2 push; uniform float dt, time, gust;
vec3 swirl(vec3 p, float t) {
  return vec3(sin(p.y * 1.9 + t) + cos(p.z * 1.7 - t * .6 + p.x * .5), sin(p.z * 2.1 + t * .8) + cos(p.x * 1.6 + t * .5), sin(p.x * 1.8 - t * .7) + cos(p.y * 2.2 + 1.3)) * .5
    + vec3(sin(p.y * 4.7 - t * 1.3), cos(p.x * 4.1 + t * 1.1), sin(p.x * 3.7 + p.y * 3.1 + t)) * .22;
}
void main() {
  ivec2 me = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(places, me, 0), b = texelFetch(speeds, me, 0), home = texelFetch(homes, me, 0);
  vec3 o = a.xyz, v = b.xyz; float age = a.w, seed = home.w, own = fract(seed * 57.31), f = texture(bare, (home.xy - name.xy) / name.zw).r, stay = hold(home.xy);
  bool roams = home.z < 0.;
  if (roams) f = 1.;
  if (!roams && f < stay - .05 && length(o) < .05) { place = vec4(0); speed = vec4(0); return; }
  if (!roams && age <= 0. && f < stay) { place = vec4(0); speed = vec4(0); return; }
  age += dt; vec3 p = vec3(home.xy, 0) + o, eddy = swirl(p * 1.15 + own * .5, time * .7);
  float up = smoothstep(0., .7, age);
  if (f < .62 && age > 1.2) {
    // Carried home, in a curve, slower at the end.
    float w = 2.1 + 1.1 * own, d = length(o); v += (-o * w * w - 2. * w * v + eddy * 2.4 * min(1., d) + vec3(-o.y, o.x, 0) * 1.3) * dt;
  } else {
    float strong = .42 + 1.5 * gust; vec3 wind = vec3(mix(.55, .95, fract(seed * 7.9)) * strong, -.10 + mix(-.12, .34, fract(seed * 23.1)) * gust, .12 * gust) + eddy * (.36 + .72 * gust) * vec3(1, .9, .8);
    wind.z += (mix(.1, 2.3, own * own * own) - p.z) * .55;
    v += (wind * up - v) * (1. - exp(-dt * mix(1.4, 3.4, fract(seed * 13.7))));
  }
  vec2 way = stroke.zw - stroke.xy, from = p.xy - stroke.xy; float near = length(from - way * clamp(dot(from, way) / max(dot(way, way), 1e-6), 0., 1.));
  float felt = exp(-near * near / .07); v += (vec3(push * .55, length(push) * .22) + vec3(-from.y, from.x, 0) * length(push) * .6) * felt * step(1e-5, age);
  v *= min(1., 5. / max(length(v), 1e-4)); o += v * dt; o.z = max(o.z, 0.);
  // Out on one side, in again on the other: the wind never runs out of petals.
  p = vec3(home.xy, 0) + o; float s = view.z / (view.z - p.z), wide = view.x / s + .25;
  if (f >= .62) { if (p.x > wide) o.x -= 2. * wide; else if (p.x < -wide - .1) o.x += 2. * wide; float low = -view.y / s - .2, high = view.w / s + .2; if (p.y < low) o.y += high - low; else if (p.y > high + .1) o.y -= high - low; }
  place = vec4(o, age); speed = vec4(v, 0);
}`

export const petal = /* glsl */`
${common}
in vec3 position; uniform sampler2D places, homes, bare; uniform vec4 name, view; uniform vec2 middle; uniform vec2 box, shown; uniform float em, time; uniform float shade; uniform int across;
out vec2 at; out vec3 normal; out vec4 tint; out float soft; out float pale;
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main() {
  // Most petals lie unseen in their letter or are out of the window: they stop here, before the long part.
  gl_Position = vec4(2, 2, 2, 1); at = position.xy; normal = vec3(0, 0, 1); tint = vec4(0); soft = 0.; pale = 0.;
  ivec2 me = ivec2(gl_InstanceID % across, gl_InstanceID / across); vec4 a = texelFetch(places, me, 0); if (a.w < 1e-6) return;
  vec4 home = texelFetch(homes, me, 0); bool roams = home.z < 0.; float seed = home.w, own = fract(seed * 57.31), other = fract(seed * 13.7), f = roams ? 1. : texture(bare, (home.xy - name.xy) / name.zw).r, stay = hold(home.xy);
  float d = length(a.xyz), loose = roams ? 1. : smoothstep(0., .55, d), there = max(smoothstep(.0, .06, d), smoothstep(stay - .05, stay, f)) * step(1e-6, a.w);
  if (roams) there = smoothstep(0., 2., a.w);
  // High in the wind most of them are out of sight, which leaves air between the others.
  else there *= 1. - step(.36, fract(seed * 31.3)) * smoothstep(.985, .90, f) * smoothstep(.60, .70, f) * loose;
  if (there < .01) return;
  vec3 p = vec3(home.xy, 0) + a.xyz; float size = mix(abs(home.z), .034 + .034 * other, loose) * there;
  float reach = size * 1.6, wide = view.z / (view.z - p.z - reach); vec2 about = middle + vec2(p.x, -p.y) * (shade > 0. ? 1. : view.z / (view.z - p.z)) * em; float far = (reach * wide * (1. + length(p.xy) / view.z) + (shade > 0. ? .3 * (max(p.z, 0.) + reach) + .012 : 0.)) * em + 2.;
  if (about.x < -far || about.x > box.x + far || about.y < shown.x - far || about.y > shown.y + far) return;
  // A petal is a small bowl; its tip bends with the air.
  vec3 q = vec3(at.x * .92, at.y, 0); float bowl = .30 + .25 * own; q.z = bowl * (at.x * at.x * .8 + at.y * at.y * .55) + .16 * at.y * at.y * at.y * sin(time * 3. + seed * 40.) * loose;
  normal = normalize(vec3(-2. * bowl * at.x * .87, -1.1 * bowl * at.y, 1));
  float t = a.w * mix(.8, 2.1, other) + time * .15; mat2 one = turn(seed * 6.2832 + loose * sin(t * .6 + own * 6.) * 1.6), two = turn(loose * (t * 1.15 + own * 5.) + .35 * (own - .5)), three = turn(loose * sin(t * .8 + other * 6.) * 1.05);
  q.xy = one * q.xy; normal.xy = one * normal.xy; q.yz = two * q.yz; normal.yz = two * normal.yz; q.xz = three * q.xz; normal.xz = three * normal.xz;
  q = p + q * size; float grown = view.z / (view.z - q.z); vec2 seen = q.xy * grown;
  float height = max(0., q.z); if (shade > 0.) seen = q.xy + vec2(.16, -.24) * height + vec2(.006, -.010);
  // Close to the eye it blurs; so does a shadow far below its petal.
  soft = shade > 0. ? min(1., .12 + height * 1.5) : smoothstep(1.25, 2.6, p.z) * .75;
  vec2 pixel = middle + vec2(seen.x, -seen.y) * em; gl_Position = vec4(pixel.x / box.x * 2. - 1., 1. - pixel.y / box.y * 2., 0, 1);
  vec3 deep = vec3(.33, .20, .50), violet = vec3(.53, .39, .70), lilac = vec3(.78, .69, .86), blush = vec3(.955, .865, .905), plum = vec3(.70, .36, .54);
  float k = fract(seed * 91.7); vec3 c = k < .24 ? mix(violet, lilac, k / .24) : k < .82 ? mix(lilac, blush, (k - .24) / .58) : k < .91 ? mix(deep, violet, (k - .82) / .09) : mix(plum, blush, (k - .91) * 6.);
  tint.rgb = mix(mix(mix(deep, violet, .25 + .75 * other), c, .26), c, smoothstep(.1, 1., loose)); pale = loose;
  float rim = min(min(pixel.x, box.x - pixel.x) + em * .25, min(pixel.y, box.y - pixel.y)) / (em * .22);
  tint.a = clamp(rim, 0., 1.) * (shade > 0. ? .26 * (1. - soft * .82) * (.35 + .65 * loose) : 1. - soft * .42);
}`

export const paint = /* glsl */`
precision highp float; in vec2 at; in vec3 normal; in vec4 tint; in float soft, pale; uniform float shade; out vec4 color;
void main() {
  float t = at.y * .5 + .5, notch = .075 * exp(-at.x * at.x * 70.), u = clamp(t + notch, 0., 1.);
  float side = pow(u, .60) * pow(1. - u, .36) * 1.58 - abs(at.x), sharp = max(fwidth(side), 1e-4), a = smoothstep(-sharp * .6, sharp * .6 + soft * .75, side) * step(.002, u) * step(u, .998);
  if (a * tint.a < .004) discard;
  if (shade > 0.) { a *= tint.a; color = vec4(vec3(.23, .16, .30) * a, a); return; }
  vec3 n = normalize(normal); float back = step(n.z, 0.); n *= 1. - 2. * back;
  float lit = dot(n, normalize(vec3(-.45, .62, .65))), veins = abs(sin(at.x * (13. - 5. * t) + at.x * at.y * 3.));
  vec3 c = tint.rgb; c = mix(c * vec3(.86, .74, .90), mix(c, vec3(1., .95, .97), .30 * pale), smoothstep(.05, .95, t));
  c *= mix(vec3(.84, .72, .90), vec3(1.07, 1.05, 1.06), clamp(lit * 1.15, 0., 1.)); c = mix(c, c * 1.10 + vec3(.035, .015, .045), back);
  c -= (1. - smoothstep(.0, .35, veins)) * .035 * pale; c += pow(max(dot(n, normalize(vec3(-.3, .42, 1.))), 0.), 24.) * .05 * pale;
  a *= tint.a; color = vec4(clamp(c, 0., 1.) * a, a);
}`

/** The lettering itself, in ink, as far as the wind has left it. */
export const lettering = /* glsl */`
${common}
in vec3 position; uniform vec4 name; uniform vec2 middle, box; uniform float em; out vec2 at, p;
void main() { at = position.xy * .5 + .5; p = name.xy + at * name.zw; vec2 pixel = middle + vec2(p.x, -p.y) * em; gl_Position = vec4(pixel.x / box.x * 2. - 1., 1. - pixel.y / box.y * 2., 0, 1); }`
export const ink = /* glsl */`
${common}
in vec2 at, p; uniform sampler2D letters, bare; out vec4 color;
void main() {
  float word = texture(letters, at).r; if (word < .004) discard;
  float f = texture(bare, at).r, stay = hold(p), left = 1. - smoothstep(stay - .012, stay + .012, f), edge = smoothstep(stay - .11, stay, f);
  // Paper remembers a brush that has pressed on it.
  float a = word * mix(.055, 1., left); vec3 c = mix(vec3(.09, .09, .082), vec3(.40, .22, .62), edge); color = vec4(c * a, a);
}`
