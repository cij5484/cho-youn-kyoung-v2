import { globalPlayback } from '../audio/global-playback.ts'
import { createStage } from '../gl/stage.ts'
import { loadLandscape } from '../landscape/data.ts'
import { createLandscapeScene, type LandscapeScene } from '../landscape/scene.ts'
import { createScrub } from '../landscape/scrub.ts'

/** One album's land, tied to the site's player. Gives back the tracks' lengths and how to take it all away again. */
export async function mountAlbumLand(host: HTMLElement, slug: string) {
  const album = await loadLandscape(slug)
  if (!album) throw new Error(`No landscape for ${slug}`)
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let scene: LandscapeScene | null = null, shown = -1, seen = 0, pulling = false, ran = false
  const stage = createStage(host, renderer => (scene = createLandscapeScene(renderer, album)))
  const mine = () => globalPlayback.snapshot().album?.slug === slug
  function sync() {
    const state = globalPlayback.snapshot(), own = mine(), track = own ? state.index : 0, now = own ? globalPlayback.now() : 0, runs = own && state.playing
    const other = track !== shown, jumped = Math.abs(now - seen) > 1.5
    if (other) { scrub.release(); pulling = false; shown = track }
    seen = now
    host.toggleAttribute('data-pullable', own && state.duration > 0)
    if (pulling) return
    // The player reports a few times a second, whichever album it plays.
    if (!other && !jumped && runs === ran && !(runs && !still.matches)) return
    ran = runs
    // With reduced motion the picture changes for another track or a jump, never for the passing of time.
    if (other || jumped || !still.matches) scene?.show(track, now)
    scene?.follow(runs ? globalPlayback.now : null)
    stage.request()
  }
  const scrub = createScrub(host, {
    grab: () => mine() && globalPlayback.snapshot().duration && scene && host.dataset.state === 'ready'
      ? { seconds: scene.moment(), duration: album.tracks[shown].duration, perPixel: scene.secondsPerPixel() } : null,
    move(seconds) { pulling = true; scene?.follow(null); scene?.show(shown, seconds, true); stage.request() },
    drop(seconds) { pulling = false; seen = -9; globalPlayback.seek(seconds) },
    cancel() { pulling = false; seen = -9; sync() },
  })
  const unsubscribe = globalPlayback.subscribe(sync)
  sync()
  return {
    lengths: album.tracks.map(track => track.duration),
    destroy() { unsubscribe(); scrub.destroy(); stage.destroy() },
  }
}
