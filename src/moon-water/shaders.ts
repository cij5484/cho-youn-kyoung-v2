export const vertex = /* glsl */`
in vec3 position; out vec2 at;
void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`

/** One step of the water's surface. r: height, g: height a step ago. Cells are square, edges swallow the wave. */
export const step = /* glsl */`
precision highp float; uniform sampler2D before; uniform vec2 cells; uniform vec4 stroke; uniform vec2 press; in vec2 at; out vec4 next;
void main() {
  vec2 e = 1. / cells; vec4 c = texture(before, at);
  float l = texture(before, at - vec2(e.x, 0)).r, r = texture(before, at + vec2(e.x, 0)).r, d = texture(before, at - vec2(0, e.y)).r, u = texture(before, at + vec2(0, e.y)).r;
  float height = 2. * c.r - c.g + .34 * (l + r + d + u - 4. * c.r);
  // Along the way the hand went since the last step.
  vec2 p = at * cells, a = stroke.xy * cells, way = stroke.zw * cells - a;
  float t = clamp(dot(p - a, way) / max(1e-4, dot(way, way)), 0., 1.), far = length(p - a - way * t) / press.y;
  height -= press.x * exp(-far * far) * (1. - .5 * far * far);
  vec2 rim = smoothstep(vec2(0), vec2(.04), at) * smoothstep(vec2(0), vec2(.04), 1. - at);
  next = vec4(height * .9935, c.r * .9965, 0, 1) * mix(.9, 1., rim.x * rim.y);
}`

export const picture = /* glsl */`
precision highp float;
uniform sampler2D shapes, paper, letters, surface;
uniform vec2 box, reach, cells; uniform vec3 moon; uniform vec4 boat, crane;
uniform float ratio, shore, focus, time, loud, rise;
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 9.1) * .08; }
/** Ink of one painted thing. rect: its place in the sheet, u from the left, v from its foot. */
float ink(vec4 rect, vec2 u, float soft) {
  if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return 0.;
  return textureLod(shapes, (rect.xy + vec2(u.x, 1. - u.y) * rect.zw) / vec2(1408., 1984.), soft).r;
}
const vec3 night = vec3(.060, .072, .165), dusk = vec3(.175, .205, .395), mist = vec3(.575, .565, .690), light = vec3(1., .972, .90);
/** Everything above the water. p: css pixels, from the left edge and up from the shore. */
vec3 sky(vec2 p, float soft) {
  float tall = shore, y = p.y / tall, unit = min(box.x, box.y * .8);
  vec3 c = mix(mix(mist, dusk, smoothstep(-.02, .42, y)), night, smoothstep(.30, 1.15, y));
  vec2 m = p - moon.xy; float far = length(m) / moon.z;
  c += vec3(.56, .44, .60) * (exp(-far * .62) * .55 + exp(-far * .19) * .20) * rise;
  float drift = cloud(vec2(p.x / unit * 2.1 + time * .012, y * 7.5)), band = smoothstep(.46, .78, drift) * smoothstep(.05, .35, y) * smoothstep(1.25, .6, y);
  float disc = smoothstep(1.012, .985 - soft * .045, far);
  vec2 face = m / moon.z; float seas = smoothstep(.42, .66, cloud(face * 1.35 + vec2(3.1, 8.4))) * .13 + cloud(face * 5.) * .04;
  c = mix(c, light * (1.05 - seas) * vec3(1., 1. - seas * .05, 1. - seas * .10), disc * rise);
  c = mix(c, mix(dusk * 1.12, vec3(.80, .70, .78), exp(-far * .5)), band * mix(.55, .26, disc));
  // Mountains as the brush left them, sunk in mist at the foot.
  float w = box.x < box.y * .82 ? box.x * 1.25 : box.x * .62, h = w * 702. / 1400.;
  float hill = ink(vec4(0, 708, 900, 128), (p - vec2(box.x * .34, tall * .02)) / vec2(box.x * .95, box.x * .95 * .142), soft + 1.);
  c = mix(c, dusk * .86, hill * .55);
  float dome = ink(vec4(0, 0, 1400, 702), (p - vec2(-w * .20, -h * .06)) / vec2(w, h), soft);
  c = mix(c, vec3(.078, .085, .185), dome * .95);
  float low = ink(vec4(0, 1016, 1100, 151), (p - vec2(box.x * .42, -tall * .012)) / vec2(box.x * .8, box.x * .8 * .137), soft);
  c = mix(c, vec3(.115, .125, .255), low * .88);
  c = mix(c, mist * 1.04, exp(-max(0., y) * 11.) * (.62 + .5 * (cloud(vec2(p.x / unit * 2.6 - time * .02, y * 9. + time * .01)) - .5)));
  float bird = ink(vec4(906, 708, 420, 302), (p - crane.xy) / crane.zw, soft); c = mix(c, vec3(.07, .07, .15), bird * .92);
  float fibre = textureLod(paper, p / 620., soft).r; c *= 1. + (fibre - .5) * .20;
  // The address itself is the page's; only the water sees it here. Behind it the mist keeps a little back.
  if (soft <= 0.) return c * (1. - .34 * min(1., 2.2 * textureLod(letters, vec2(p.x, shore - p.y) / box, 5.).r));
  float word = textureLod(letters, vec2(p.x, shore - p.y) / box, soft * .8).r;
  return mix(c, vec3(.985, .955, .895), word);
}
/** Slope of the open water, finer waves dropping out where a pixel already holds several of them. */
vec2 swell(vec2 p, float foot, out float lost) {
  vec2 s = vec2(0); lost = 0.; vec2 q = p + vec2(noise(p * .7 + time * .10), noise(p * .7 + 31. - time * .08)) * .9;
  float k = 1.7, a = .0105, turn = .5;
  for (int i = 0; i < 8; i++) {
    vec2 d = vec2(sin(turn), cos(turn)); float seen = exp(-foot * foot * k * k * .12 * (.15 + d.y * d.y)), phase = dot(q, d) * k + time * sqrt(k * 1.9);
    s += d * cos(phase) * a * seen; lost += a * a * (1. - seen); k *= 1.53; a *= .94; turn += 2.39;
  }
  return s * (.8 + .9 * loud);
}
void main() {
  vec2 css = vec2(gl_FragCoord.x, box.y * ratio - gl_FragCoord.y) / ratio, p = vec2(css.x, shore - css.y);
  vec3 c;
  if (p.y >= 0.) c = sky(p, 0.);
  else {
    float d = max(.5, -p.y) / focus; vec2 ground = vec2((p.x - box.x * .5) / focus, 1.) / d;
    float foot = 1. / (focus * d * d), lost; vec2 slope = swell(ground, foot, lost);
    // Rings from the hand.
    vec2 g = vec2(ground.x / (2. * reach.x) + .5, (ground.y - 2.) / (reach.y - 2.)), e = 1. / cells; float cell = 2. * reach.x / cells.x;
    if (g.x > 0. && g.x < 1. && g.y > 0. && g.y < 1.) {
      vec2 ring = vec2(texture(surface, g + vec2(e.x, 0)).r - texture(surface, g - vec2(e.x, 0)).r, texture(surface, g + vec2(0, e.y)).r - texture(surface, g - vec2(0, e.y)).r) / (2. * cell);
      slope += ring / (1. + length(ring) * 2.2) * smoothstep(1., .75, g.y);
    }
    vec3 n = normalize(vec3(-slope.x, 1., -slope.y)), v = normalize(vec3((p.x - box.x * .5) / focus, -d, 1.));
    float glance = max(0., dot(-v, n)), mirror = .30 + .70 * pow(1. - glance, 2.6), spread = sqrt(lost) * 1.15;
    vec3 deep = mix(vec3(.070, .080, .20), vec3(.038, .046, .125), smoothstep(0., .5, d));
    vec3 seen = vec3(0), r = reflect(v, n); vec2 to = vec2(r.x / r.z * focus + box.x * .5, r.y / r.z * focus), moved = to - vec2(p.x, -p.y);
    // Where neighbouring pixels see places far apart, the picture between them is averaged.
    float soft = clamp(log2(max(1., max(length(dFdx(to)), length(dFdy(to))) * .55)), .4, 5.) + spread * 7.;
    for (int i = -1; i <= 1; i++) {
      vec3 one = i == 0 ? r : reflect(v, normalize(n + vec3(0, 0, float(i) * spread)));
      // A steep face looks back into the water instead of up at the sky.
      seen += mix(deep, sky(vec2(one.x / one.z * focus + box.x * .5, max(0., one.y / one.z * focus)), soft), smoothstep(-.05, .02, one.y)) * (i == 0 ? .4 : .3);
    }
    c = mix(deep, seen * vec3(.93, .93, 1.), mirror * mix(1., .80, smoothstep(0., .45, d)));
    // The crest of a ring catches the moon.
    float hit = length(to - moon.xy) / moon.z;
    c += light * exp(-hit * hit * .9) * .30 * rise;
    c = mix(c, mist * .96, exp(-d * 34.) * .5);
    // The boat floats nearer than the shore, so it mirrors about its own keel.
    vec2 b = vec2(p.x - boat.x, p.y - boat.y); if (b.y < 0.) b = vec2(b.x + moved.x * .28, -b.y * 1.04 - moved.y * .28);
    float hull = ink(vec4(0, 1173, 360, 346), b / boat.zw, 0.); c = mix(c, vec3(.05, .052, .12), hull * (p.y >= boat.y ? .94 : .55));
  }
  // A boat's sail can stand up past the shore line.
  if (p.y >= 0.) { float hull = ink(vec4(0, 1173, 360, 346), (p - boat.xy) / boat.zw, 0.); c = mix(c, vec3(.05, .052, .12), hull * .94); }
  vec2 edge = css / box - .5; c *= 1. - dot(edge, edge) * .42;
  color = vec4(c + (hash(gl_FragCoord.xy + fract(time)) - .5) / 220., 1.);
}`
