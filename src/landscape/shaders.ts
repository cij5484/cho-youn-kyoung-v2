const common = /* glsl */`
precision highp float; precision highp int;
uniform sampler2D uData, uInk, uPaper;
uniform int uFrom, uTo, uRows;
uniform float uMorph, uFade, uClock, uGust, uAt[2]; // uAt: the moment now under the bow, in world units along each scroll; uGust: how hard the wind blows now
uniform float uUnits[2], uLead, uSkew, uFocal; uniform vec2 uRes, uFoot, uHaze; uniform vec3 uCalm;
vec4 texel(int slot, int i) { return i < 0 || i >= uRows * 1024 ? vec4(0.) : texelFetch(uData, ivec2(i & 1023, slot * uRows + (i >> 10)), 0); }
vec4 heard(int slot, float u) { float i = (u / uUnits[slot] + uLead) * 5.; int a = int(floor(i)); return mix(texel(slot, a), texel(slot, a + 1), fract(i)); }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float wave(float x) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(hash(i), hash(i + 1.), f); }
float hash2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
float cloud(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
float stand(float z) { return -(z + 20.) * uSkew; } // one moment stands in one column, however far away
`
/** Painted parts, far to near. kind: 0 stands, 1 mist, 2 waves, 3 rides with the music, 4 flies. */
export const partVertex = common + /* glsl */`
uniform int uSlot; uniform float uHigh, uLine;
in vec4 aSpot, aCell, aWay; in vec3 aMore; // aSpot: moment, z, height, lift; aCell: place in the atlas; aWay: kind, ink, seed, sway; aMore: width over height, frames, speed
out vec2 vUv, vIn; out float vInk, vFresh, vSway, vSeed; flat out int vKind; flat out vec4 vCell;
void main() {
  vKind = int(aWay.x); vSeed = aWay.z; vSway = aWay.w; vIn = position.xy; vCell = aCell;
  vec3 foot = vec3(aSpot.x - uAt[uSlot] + stand(aSpot.y), aSpot.w * uHigh, aSpot.y); float turn = 0., frame = 0., anchor = .5, tilt = 0.;
  float loud = heard(uSlot, uAt[uSlot]).y;
  if (vKind == 2) { float p = uClock * .8 + aWay.z * 6.3; foot.x += sin(p) * (.8 + loud); foot.y += cos(p * 1.13) * .22 * (.6 + loud); }
  if (vKind == 3) { // the boat: it stays under the bow while the land goes by
    float p = uClock * 1.05; anchor = .04; foot.x = aSpot.x; foot.y += 1.35 + heard(uSlot, uAt[uSlot]).x * uLine * uHigh + sin(p) * .14; turn = sin(p * .83 + 1.) * .016;
  }
  if (vKind == 4) { // the flock: its own slow way over the sheet, wings beating a few times, then gliding
    float beat = uClock * aMore.z + aWay.z * 9., rest = step(.62, fract(beat * .13 + aWay.z));
    frame = rest > .5 ? 1. : abs(mod(floor(beat * 4.), 4.) - 2.); frame = frame > 1.5 ? 2. : frame;
    foot.x = mod(aSpot.x + uClock * 1.7 + 62., 210.) - 62. + stand(aSpot.y); foot.y += sin(uClock * .31 + aWay.z * 5.) * 1.1 + (frame - 1.) * .12;
  }
  vec4 p = projectionMatrix * viewMatrix * vec4(foot, 1.);
  float unit = uFocal / p.w; vec2 size = aSpot.z * uHigh * vec2(aMore.x, 1.) * unit, off = vec2(position.x - anchor, position.y) * size;
  off = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * off;
  // Not yet painted at the far right; every new piece soaks in from the bow outward, the old one is washed out the same way.
  float side = p.x / p.w; vFresh = vKind == 3 ? 1. : 1. - smoothstep(.5, 1.24, side);
  float reach = clamp(uMorph * 1.7 - .7 * clamp((side + .3) / 1.3, 0., 1.), 0., 1.), here = uMorph > 0. ? (uSlot == uFrom ? 1. - smoothstep(0., .6, reach) : smoothstep(.35, 1., reach)) : float(uSlot == uFrom);
  vFresh *= here; vInk = aWay.y;
  // Where the bow is now, the land takes more ink the louder it sounds.
  vInk *= 1. + .3 * loud * exp(-pow((foot.x - stand(aSpot.y)) / 13., 2.));
  p.xy += off * 2. / uRes * p.w;
  vUv = vec2(mix(aCell.x, aCell.z, position.x), mix(aCell.w, aCell.y, position.y)) + vec2(frame * (aCell.z - aCell.x), 0.);
  gl_Position = vFresh <= .004 || abs(side) > 3. ? vec4(0., 0., 2., 1.) : p;
}`
export const partFragment = common + /* glsl */`
uniform vec4 uGap;
in vec2 vUv, vIn; in float vInk, vFresh, vSway, vSeed; flat in int vKind; flat in vec4 vCell; out vec4 ink;
void main() {
  if (vKind == 1) { // a bank of mist: bare paper that hides what stands behind it
    vec2 q = vec2(vIn.x * 5. + vSeed * 40. - uClock * .035, vIn.y * 1.6 + vSeed * 9.);
    float y = vIn.y + (cloud(vec2(q.x * .8, vSeed * 30.)) - .5) * .5, edge = smoothstep(0., .42, vIn.x) * smoothstep(1., .58, vIn.x) * smoothstep(0., .5, y) * smoothstep(1., .5, y) * smoothstep(0., .2, vIn.y) * smoothstep(1., .8, vIn.y);
    ink = vec4(0., 0., 0., smoothstep(.08, .95, edge * (.45 + 1.05 * (cloud(q) * .65 + cloud(q * 2.7 + 7.) * .35))) * vInk * vFresh); return;
  }
  vec2 uv = vUv;
  if (vSway != 0.) { // rooted at the foot, or hanging from the crown (below zero); neighbouring leaves move apart a little
    float free = vSway > 0. ? vIn.y * vIn.y : (1. - vIn.y) * smoothstep(.02, .3, abs(vIn.x - .5));
    float gust = sin(uClock * 1.15 + vSeed * 6. - vIn.x * 2.2) * .6 + sin(uClock * 2.3 + vSeed * 11. + vIn.x * 7. + vIn.y * 3.) * .28 + (cloud(vec2(uClock * .5 - vIn.x * 1.5, vSeed * 30.)) - .5) * 1.1;
    uv.x += abs(vSway) * free * uGust * (gust + .35) * (vCell.z - vCell.x);
    uv.x = clamp(uv.x, min(vCell.x, vCell.z), max(vCell.x, vCell.z));
  }
  vec4 t = texture(uInk, uv); float d = -log(clamp(t.r, .025, 1.)) * .417, cover = t.a;
  if (vSeed > 1.) { // the unpainted gap in the cliff, where the water falls
    vec2 g = (vIn - uGap.xy) / (uGap.zw - uGap.xy);
    if (g.x > 0. && g.x < 1. && g.y > 0. && g.y < 1.) {
      float down = g.y * 3.2 + uClock * .85, a = wave(g.x * 26.), line = smoothstep(.45, .95, cloud(vec2(g.x * 24., down * 1.1)) * .7 + a * .4);
      d += line * .34 * smoothstep(0., .12, g.x) * smoothstep(1., .88, g.x) * smoothstep(0., .22, g.y); cover = 1.;
    }
  }
  if (cover + d < .01) discard;
  // The palest wash comes first, the blackest strokes last.
  float grain = cloud(vIn * 7. + vSeed * 50.), wet = clamp(vFresh * 1.25 + (grain - .6) * .5, 0., 1.);
  d = min(d, .05 + 1.4 * wet * wet) * smoothstep(0., .4, wet) * vInk; ink = vec4(vKind == 3 ? 0. : d, 0., vKind == 3 ? d : 0., cover * smoothstep(.02, .4, vFresh + (grain - .5) * .16));
}`
export const lineVertex = common + /* glsl */`
uniform float uHigh, uLines[2], uBegin[2];
out float vSide, vHalf, vAlong;
float rise(int slot, float l) { vec4 h = heard(slot, uAt[slot] + l); return (h.x + (h.y - h.x) * .22) * uLines[slot] * uHigh; }
vec3 path(float l) { float u = l + uAt[uTo]; return vec3(l, 1.4 + (wave(u * .13) - .5) * .5 + (wave(u * .6) - .5) * .12 + mix(rise(uFrom, l), rise(uTo, l), smoothstep(0., 1., uMorph)), -14.); }
void main() {
  // from the first sound to now; before it only the brush touching the paper
  float from = max(-90., mix(uBegin[uFrom] - uAt[uFrom], uBegin[uTo] - uAt[uTo], smoothstep(0., 1., uMorph))) - 1.8, l = from * (1. - position.x), done = l - from, touch = (done - .8) / .6, taper = min(5., -from * .6);
  vec4 a = projectionMatrix * viewMatrix * vec4(path(l), 1.), b = projectionMatrix * viewMatrix * vec4(path(l + .15), 1.);
  vec2 along = normalize((b.xy / b.w - a.xy / a.w) * uRes + 1e-5);
  float press = mix(.45, 1.9, wave((l + uAt[uTo]) * .1) * .65 + wave((l + uAt[uTo]) * .37) * .35) * smoothstep(-.4, .7, done) * mix(.25, 1., smoothstep(0., taper, -l)) + .9 * exp(-touch * touch);
  // the brush presses harder the louder it sounds, and leaves the paper in a point
  press = (press + 2.2 * mix(heard(uFrom, uAt[uFrom]).y, heard(uTo, uAt[uTo]).y, smoothstep(0., 1., uMorph)) * exp(l / 1.6)) * smoothstep(0., .3, -l);
  vAlong = l + uAt[uTo]; vHalf = max(uRes.y / 480., 1.5) * press; vSide = position.y * (vHalf + 1.5);
  a.xy += vec2(-along.y, along.x) * vSide * 2. / uRes * a.w; gl_Position = a;
}`
export const lineFragment = common + /* glsl */`
in float vSide, vHalf, vAlong; out vec4 ink;
void main() {
  // The marks of the hairs lie still on the paper while the scroll moves.
  float s = vSide / max(vHalf, .3), soft = .8 / max(vHalf, .3), dry = smoothstep(.36, .7, cloud(vec2(vAlong * .11, 3.)) * .75 + cloud(vec2(vAlong * .5, 8.)) * .25);
  float edge = 1. + (cloud(vec2(vAlong * 2.2, s > 0. ? 7. : 19.)) - .55) * mix(.25, .75, dry), body = 1. - smoothstep(edge - soft, edge + soft, abs(s));
  float hair = cloud(vec2(vAlong * .5, s * 3.4 + 20.)) * .6 + cloud(vec2(vAlong * 1.7, s * 7. + 40.)) * .4;
  // Where the brush runs dry its hairs part and the paper shows through; where it is wet the ink gathers at the rim.
  float split = mix(1., smoothstep(.24, .66, hair + .1 * (1. - abs(s))), dry * smoothstep(1.4, 3.4, vHalf)), load = mix(1., .62, dry) * (.86 + .22 * cloud(vec2(vAlong * .8, 60.))) + .16 * (1. - dry) * smoothstep(.4, .9, abs(s));
  ink = vec4(0., 1., 0., 1.) * body * split * min(load, 1.);
}`
export const paperVertex = /* glsl */`void main() { gl_Position = vec4(position.xy, 0., 1.); }`
export const paperFragment = common + /* glsl */`
uniform sampler2D uSheet; uniform float uDpr, uSky[2], uWater[2], uRain[2]; uniform vec4 uMoon[2]; uniform vec3 uFlakes[2]; uniform mat4 uBack; uniform vec3 uEye; out vec4 color;
// While one piece soaks into another both are worked out; otherwise only the one that is there.
#define BOTH(f) (uMorph > 0. ? mix(f(uFrom), f(uTo), smoothstep(0., 1., uMorph)) : f(uFrom))
vec2 at, c; // of this pixel: share of the sheet, and CSS px from the lower left
/** A disc left bare in a pale wash. w: 0 full, 1 lit from the right, -1 lit from the left. */
float moon(int s) {
  vec4 m = uMoon[s]; if (m.z <= 0.) return 0.;
  vec2 q = (c - m.xy) / m.z; float r = length(q), n = cloud(q * 1.4 + 3.) * .6 + cloud(q * 3.7) * .4, px = .8 / m.z;
  float halo = exp(-max(r - 1., 0.) * (.75 + n * .9)) * (.55 + .6 * n), disc = 1. - smoothstep(1. - px, 1. + px, r), lit = disc;
  if (m.w != 0.) lit *= smoothstep(-.05, .05, q.x * m.w + .09 * (1. - q.y * q.y) + (n - .5) * .1);
  return halo * .14 * (1. - lit);
}
/** Water is bare paper with a few flat strokes that come and go. */
float water(int s) {
  if (uWater[s] <= 0.) return 0.;
  vec4 far = uBack * vec4(at * 2. - 1., 1., 1.); vec3 ray = far.xyz / far.w - uEye; if (ray.y > -.001) return 0.;
  vec3 p = uEye - ray * uEye.y / ray.y; if (p.z < -74. || p.z > 26.) return 0.;
  float gap = 3.4, row = p.z / gap, id = floor(row), u = p.x - stand(p.z) + uAt[s], f = (fract(row) - .5) * gap;
  float bend = (cloud(vec2(u * .3, id)) - .5) * 1.1 + (hash(id + .5) - .5) * 1.5, on = cloud(vec2(u * .085 + hash(id) * 60. - uClock * .05, id * 3.)) * .7 + cloud(vec2(u * .45 + uClock * .11, id * 5. + uClock * .09)) * .3;
  float px = length(p - uEye) / uFocal * length(ray) / -ray.y, thick = (.03 + px * .5) * (.5 + on);
  return smoothstep(thick + px * .6, thick * .2, abs(f - bend)) * smoothstep(.6, .84, on - .17 * (1. - uWater[s])) * mix(.6, 1., uWater[s]) * .19 * smoothstep(-74., -40., p.z);
}
float behind(int s) { return uSky[s] * (.55 + .54 * cloud(c / 260. + 4.) + .36 * cloud(c / 90.)) * smoothstep(uHaze.x, uHaze.y, at.y + (cloud(c / 170. + 2.) - .5) * .16) * smoothstep(uCalm.x, uCalm.x + .42, at.x) + moon(s) + water(s); }
/** Petals, leaves or snow. x: size in px, y: speed, z: ink; below zero it is snow, lighter than its sky. */
float flakes(vec3 kind) {
  float sum = 0.;
  for (int k = 0; k < 3; k++) {
    float near = 1. + float(k) * .55, cell = (kind.z < 0. ? 84. : 150.) * near; vec2 q = c / cell + float(k) * 7.3; q.y += uClock * kind.y / near * (1. + float(k) * .35); q.x += uClock * kind.y * .34 + sin(uClock * .5 + float(k) * 2. + floor(q.y) * 1.7) * .1;
    vec2 id = floor(q), f = fract(q) - .5; float h = hash2(id + 11.), turn = uClock * (.6 + h) + h * 40.;
    if (h < (kind.z < 0. ? .12 : .62)) continue;
    f -= (vec2(hash2(id + 3.), hash2(id + 5.)) - .5) * .6; f = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * f * cell;
    if (kind.z < 0.) { sum += 1. - smoothstep(.4, 1., length(f) / (kind.x * near)); continue; }
    // One touch of a loaded brush: round where it is set down, pointed where it leaves, turning over in the air.
    float len = kind.x * near * 1.7, u = clamp(f.x / len, -1., 1.), wide = len * .5 * (1. - u * u) * (1. - .5 * u) * (.3 + .7 * abs(sin(turn * 1.7)));
    sum += (1. - smoothstep(-.7, .7, abs(f.y + u * u * len * .16) - wide)) * step(abs(f.x), len) * mix(1., .4, smoothstep(-.7, .8, u)) * kind.z;
  }
  return sum;
}
float rain(int s) {
  if (uRain[s] <= 0.) return 0.;
  // Short wet strokes that come over in sheets, driven the way the bamboo bends. cloud() stays outside the loop: inside it, Windows drops the whole picture.
  float sum = 0., slant = c.x - c.y * .3 + 5. * cloud(c / 150.), sheet = smoothstep(.3, .72, cloud(vec2(slant - uClock * 46., c.y * .2) / 210.));
  for (int k = 0; k < 2; k++) {
    float near = 1. + float(k) * .7; vec2 q = vec2(slant, c.y) / vec2(13., 104.) / near; q.y += uClock * (5.6 - float(k) * 1.5) + hash(floor(q.x) + float(k) * 31.) * 9.;
    vec2 id = floor(q), f = fract(q); float h = hash2(id + float(k) * 5.), reach = .35 + .6 * hash2(id + 9.), body = smoothstep(0., .12, f.y) * smoothstep(reach, reach * .4, f.y);
    sum += step(1. - .5 * uRain[s] * (.35 + .65 * sheet), h) * smoothstep(1., .25, abs(f.x - .5) * 13. * near / (.5 + .5 * body)) * body * (.1 + .17 * fract(h * 37.)) * (.5 + .5 * sheet);
  }
  return sum;
}
float veil(int s) { return rain(s) + (uFlakes[s].z > 0. ? flakes(uFlakes[s]) : 0.); }
float snow(int s) { return uFlakes[s].z < 0. ? min(flakes(uFlakes[s]), 1.) : 0.; }
void main() {
  vec2 px = 1. / uRes; c = gl_FragCoord.xy / uDpr; at = gl_FragCoord.xy * px;
  float fibre = texture(uPaper, c / 1024.).r - .5, crossing = texture(uPaper, c.yx / 1390. + .37).r - .5;
  // ink creeps along the fibres
  vec4 raw = texture(uSheet, at), crept = texture(uSheet, at + vec2(crossing, fibre) * uDpr * 2.2 * px); float d = mix(raw.r, crept.r, .75), line = mix(raw.g, crept.g, .6) * smoothstep(uCalm.z, uCalm.z + .04, at.x);
  // Sky and water lie behind everything painted.
  d = (d + (1. - raw.a) * BOTH(behind) + BOTH(veil)) * (1. - BOTH(snow)) * uFade;
  d *= smoothstep(uCalm.x, uCalm.y, at.x + (cloud(c / 210.) - .5) * .07 + (cloud(c / 34.) - .5) * .03); // what has been played soaks away
  d *= smoothstep(uFoot.x, uFoot.y, at.y + (cloud(c / 70. + 9.) - .5) * .03);
  d += raw.b * uFade;
  d *= 1. + fibre * 1.15 * exp(-d * 1.3); // pigment settles between the fibres; pale washes show it most
  vec3 paper = vec3(.957, .941, .910) * (1. + fibre * .05);
  line *= .98 + fibre * 1.6 * exp(-line * 1.6);
  color = vec4(paper * exp(-(max(d, 0.) + max(line, 0.)) * vec3(2.42, 2.4, 2.32)), 1.);
}`
