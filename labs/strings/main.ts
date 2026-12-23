import '../../src/styles/foundation.css'
import './lab.css'
import { createStage } from '../../src/gl/stage.ts'
import type { AudioFeatureData } from '../../src/audio/features.ts'
import features from '../../src/sound/assets/hanbeomsu-jungjungmori.features.json'
import { playState } from '../../src/strings/response.ts'
import { createStringsScene, type StringsScene, type StringsState } from '../../src/strings/scene.ts'
import { followStrokes } from '../../src/strings/touch.ts'

const params = new URLSearchParams(location.search)
const framing = params.get('framing') === 'listen' ? 'listen' : 'entry'
const amount = (name: string) => Math.min(1, Math.max(0, Number(params.get(name)) || 0))
document.body.dataset.framing = framing
document.body.toggleAttribute('data-bare', params.has('bare'))

let strings: StringsScene | undefined
const stage = createStage(document.querySelector<HTMLElement>('.stage')!, renderer => (strings = createStringsScene(renderer, framing)))
function show(state: Partial<StringsState>) { strings?.set(state); stage.request() }

let playing = amount('light') > .5, frame = 0, clock = 0
const listen = document.querySelectorAll<HTMLButtonElement>('.listen')
function light(on: boolean) {
  document.body.toggleAttribute('data-dark', on)
  for (const button of listen) { button.toggleAttribute('data-playing', on); button.lastElementChild!.textContent = on ? '멈춤' : '듣기' }
}
/** The excerpt's real analysis on a silent clock: the strings move as they will to the recording. */
function run(previous: number) {
  frame = requestAnimationFrame(now => {
    // the first frame can carry a time just before the click
    clock = (clock + Math.min(.05, Math.max(0, (now - previous) / 1000))) % 18
    show(playState(features as AudioFeatureData, clock))
    run(now)
  })
}
function toggle() {
  playing = !playing; light(playing); cancelAnimationFrame(frame)
  // Reduced motion is one still picture, so there is nothing to keep feeding.
  if (playing) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) show(playState(features as AudioFeatureData, clock)); else run(performance.now()) } else show({ light: 0, energy: 0, played: null })
}
for (const button of [...listen, document.querySelector<HTMLButtonElement>('.lab button')!]) button.addEventListener('click', toggle)

// ?light and ?energy hold one repeatable picture until something is pressed.
light(playing)
show({ light: amount('light'), energy: amount('energy'), played: amount('light') ? params.get('played') === 'inner' ? 'inner' : 'outer' : null })

followStrokes(document.querySelector<HTMLElement>('.stage')!, (...stroke) => { const caught = !!strings?.pluck(...stroke); if (caught) stage.request(); return caught })
