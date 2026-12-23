import { albums } from '../../src/album-detail/album-data.ts'
import { createStage } from '../../src/gl/stage.ts'
import { loadLandscape } from '../../src/landscape/data.ts'
import { createLandscapeScene, type LandscapeScene } from '../../src/landscape/scene.ts'
import { createScrub } from '../../src/landscape/scrub.ts'

const query = new URLSearchParams(location.search), $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!
const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
const album = albums.find(item => item.slug === query.get('album')) ?? albums[0], packed = await loadLandscape(album.slug)
document.body.classList.toggle('bare', query.get('bare') === '1')

const select = $<HTMLSelectElement>('#album'), time = $<HTMLInputElement>('#time'), list = $<HTMLOListElement>('#tracks')
select.append(...albums.map(item => new Option(item.title, item.slug, false, item === album)))
select.onchange = () => { location.search = String(new URLSearchParams({ album: select.value })) }

if (packed) {
  // A silent stand-in for the site's player: a press plays, a second press pauses, and the slider is its progress bar.
  let track = Math.min(packed.tracks.length - 1, Math.max(0, Number(query.get('track')) || 0)), seconds = Number(query.get('t')) || 0, started = seconds > 0, playing = false, since = 0
  const duration = () => packed.tracks[track].duration, position = () => playing ? Math.min(duration(), seconds + (performance.now() - since) / 1000) : seconds
  let scene: LandscapeScene | null = null, pulling: number | null = null
  const host = $<HTMLElement>('#scene')
  const rows = packed.tracks.map((item, i) => {
    const row = document.createElement('li'), button = document.createElement('button'), length = document.createElement('time')
    button.type = 'button'; button.append(album.tracks[i].title, length); button.setAttribute('aria-label', `${i + 1}. ${album.tracks[i].title}`)
    button.onclick = () => { if (i === track && started) play(!playing); else { scrub.release(); pulling = null; track = i; seconds = 0; play(true) } }
    row.append(button); list.append(row)
    return { button, length, duration: item.duration }
  })
  const stage = createStage(host, renderer => {
    const made = createLandscapeScene(renderer, packed)
    made.show(track, seconds, true); scene = made; renderer.info.autoReset = false // one picture is several passes
    // Screenshots and measurements wait for data-moving to become false.
    return { ...made, frame(dt, now) { renderer.info.reset(); const moving = made.frame(dt, now), { calls, triangles } = renderer.info.render; Object.assign(document.body.dataset, { moving, calls, triangles }); return moving } }
  })
  const label = () => {
    const at = pulling ?? position()
    rows.forEach(({ button, length, duration }, i) => {
      button.toggleAttribute('aria-current', i === track)
      length.textContent = i === track && started ? `${clock(at)} / ${clock(duration)}` : clock(duration)
    })
    time.max = String(duration()); time.value = String(at); host.toggleAttribute('data-pullable', started)
    if (playing && pulling === null && at >= duration()) play(false)
  }
  const update = () => { label(); scene?.show(track, position()); scene?.follow(playing ? position : null); stage.request() }
  function play(on: boolean) { seconds = on && position() >= duration() ? 0 : position(); since = performance.now(); playing = on; started ||= on; update() }
  function seek(to: number) { seconds = to; since = performance.now(); started = true; pulling = null; update() }
  setInterval(label, 250)
  time.oninput = () => seek(Number(time.value))
  const scrub = createScrub(host, {
    grab: () => started && scene ? { seconds: scene.moment(), duration: duration(), perPixel: scene.secondsPerPixel() } : null,
    move(to) { pulling = to; scene?.follow(null); scene?.show(track, to, true); stage.request(); label() },
    drop: seek, cancel() { pulling = null; update() },
  })
  update()
}
