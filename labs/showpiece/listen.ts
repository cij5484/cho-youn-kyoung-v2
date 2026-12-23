import packed from '../../src/landscape/data/jiyounghee.json' with { type: 'json' }

/** Loudness of 지영희류 중중모리, 0 to 1, five a second: a silent stand-in for the site's player. */
const track = packed.tracks[2], bytes = atob(track.energy), top = Math.max(...Array.from(bytes, c => c.charCodeAt(0)))
export function loudness(seconds: number) {
  const at = (seconds % track.duration) * 5, i = Math.floor(at), of = (k: number) => bytes.charCodeAt(Math.min(k, bytes.length - 1)) / top
  return of(i) + (of(i + 1) - of(i)) * (at - i)
}
/** What a scene is told from outside. progress: 0 at the top of the page, 1 at its end. x, y: pointer, -1 to 1, up is positive. */
export interface Hand { progress: number; x: number; y: number; on: boolean }
