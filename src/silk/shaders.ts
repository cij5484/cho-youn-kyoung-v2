export const vertex = /* glsl */`
precision highp float; precision highp int;
uniform sampler2D uCloth; uniform ivec2 uGrid; uniform vec2 uShift; uniform float uAspect;
out vec3 vAt, vRight, vDown; out vec2 vUv; out float vDeep;
vec4 weigh(float t) { float s = 1. - t; return vec4(s * s * s, 4. - 6. * t * t + 3. * t * t * t, 4. - 6. * s * s + 3. * s * s * s, t * t * t) / 6.; }
vec4 slope(float t) { float s = 1. - t; return vec4(-s * s, 3. * t * t - 4. * t, -3. * s * s + 4. * s, t * t) * .5; }
void main() {
  // The few threads that are worked out carry a smooth cloth between them.
  vec2 g = position.xy * vec2(uGrid - 1); ivec2 i = ivec2(min(floor(g), vec2(uGrid - 2))); vec2 f = g - vec2(i); vec4 a = weigh(f.x), b = weigh(f.y), da = slope(f.x), db = slope(f.y);
  vec3 at = vec3(0.), right = vec3(0.), down = vec3(0.); float round_ = 0.;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    ivec2 q = i + ivec2(x, y) - 1, c = clamp(q, ivec2(0), uGrid - 1), m = clamp(2 * c - q, ivec2(0), uGrid - 1);
    vec4 s = texelFetch(uCloth, c, 0); vec3 v = s.xyz; if (q != c) v += v - texelFetch(uCloth, m, 0).xyz;
    at += v * a[x] * b[y]; right += v * da[x] * b[y]; down += v * a[x] * db[y]; round_ += s.w * a[x] * b[y];
  }
  vAt = at; vRight = right; vDown = down; vUv = position.xy; vDeep = round_;
  vec4 p = projectionMatrix * viewMatrix * vec4(at, 1.); p.xy += uShift * vec2(1. / uAspect, 1.) * p.w; gl_Position = p;
}`
export const silk = /* glsl */`
precision highp float;
uniform sampler2D uWords; uniform vec2 uShift3[3], uPixels; uniform vec3 uEye; uniform float uLoud, uHigh; uniform vec2 uSize;
in vec3 vAt, vRight, vDown; in vec2 vUv; in float vDeep; out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
float cloud(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/** The studio the silk hangs in: two tall windows and a pale floor. */
float studio(vec3 r) {
  float left = smoothstep(.5, .0, abs(r.x + .62)) * smoothstep(-.35, .25, r.y), right = smoothstep(.16, .0, abs(r.x - .8)) * smoothstep(-.8, .1, r.y), above = smoothstep(.45, 1., r.y);
  return (left * 1.5 + right * 1.9 + above * .8 + .10 + .16 * smoothstep(-.2, -1., r.y)) * smoothstep(-.5, .5, r.z + .35);
}
void main() {
  vec3 T = normalize(vRight), B = normalize(vDown), N = normalize(cross(vDown, vRight)), V = normalize(uEye - vAt);
  if (dot(N, V) < 0.) N = -N;
  vec2 thread = vUv * uSize;
  // Hand-reeled silk: thicker threads run across it in uneven bands.
  float slub = cloud(vec2(thread.x * 1.3, thread.y * 92.)) * .55 + cloud(vec2(thread.x * .5 + 9., thread.y * 31.)) * .45, band = cloud(vec2(thread.x * .35, thread.y * 6.5 + 3.));
  N = normalize(N + B * (slub - .5) * .16);
  vec3 L1 = normalize(vec3(-.62, .7, .75)), L2 = normalize(vec3(.85, .15, .5)); float d1 = max(dot(N, L1), 0.), d2 = max(dot(N, L2), 0.), nv = max(dot(N, V), 0.);
  // Satin shines along its threads: a long streak across a fold instead of a spot.
  vec3 H1 = normalize(L1 + V), H2 = normalize(L2 + V); float s1 = sqrt(max(0., 1. - pow(dot(T, H1), 2.))), n1 = max(dot(N, H1), 0.), n2 = max(dot(N, H2), 0.);
  float sheen = pow(n1, 9.) * s1 * .9 + pow(n1, 44.) * .55 + pow(n2, 14.) * .5, rim = pow(1. - nv, 3.);
  float deep = clamp(.62 + vDeep * 7., .16, 1.18), room = studio(reflect(-V, N));
  // Two colours of thread: blue shows where the cloth turns away, violet where it faces you.
  vec3 warp = mix(vec3(.070, .020, .200), vec3(.205, .050, .420), smoothstep(.15, .95, nv)), body = warp * (.75 + .55 * band);
  vec3 lit = body * (.10 + .95 * d1 + .38 * d2) + vec3(.50, .29, .88) * (sheen * (.30 + .62 * slub + .30 * band)) + vec3(.34, .20, .62) * room * .30 + vec3(.40, .30, .80) * rim * .14;
  lit *= deep;
  lit *= 1. + .12 * uLoud;
  lit = lit * (1. + lit * .18) / (1. + lit * .72); lit = pow(lit * .86, vec3(1. / 2.2));
  // The poster's words stand in the folds: whatever hangs behind them is covered, the highest folds pass in front.
  vec2 at = gl_FragCoord.xy / uPixels; at.y = 1. - at.y;
  float word = max(texture(uWords, at - uShift3[0]).r, max(texture(uWords, at - uShift3[1]).g, texture(uWords, at - uShift3[2]).b)), before = smoothstep(.0, .012, vAt.z - uHigh);
  color = vec4(mix(lit, vec3(.957, .937, .906) * mix(1., .62, smoothstep(-.035, .0, vAt.z - uHigh)), word * (1. - before)), 1.);
}`
export const shade = `precision highp float; out vec4 color; void main() { color = vec4(1.); }`
export const whole = `out vec2 at; void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`
export const behind = /* glsl */`
precision highp float; uniform sampler2D uShadow; uniform float uAspect; in vec2 at; out vec4 color;
void main() {
  // The cloth's shadow on the page, softer the farther it falls.
  float dark = 0.; for (int i = 0; i < 20; i++) { float r = sqrt((float(i) + .5) / 20.), a = float(i) * 2.39996; dark += texture(uShadow, at + (vec2(-.026, .022) + vec2(cos(a), sin(a)) * r * .034) * vec2(1. / uAspect, 1.)).r; }
  color = vec4(0., 0., 0., dark / 20. * .42);
}`
export const copy = `precision highp float; uniform sampler2D uSheet; in vec2 at; out vec4 color; void main() { color = texture(uSheet, at); }`
