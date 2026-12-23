import { createStage, type Stage, type StageScene } from '../../src/gl/stage.ts'
import { createInk } from './ink.ts'
import type { Hand } from './listen.ts'
import { createSilk } from './silk.ts'

const host = document.querySelector<HTMLElement>('#stage')!, speed = document.querySelector('#speed')!
const hand: Hand = { progress: 0, x: 0, y: 0, on: false }
let stage: Stage | null = null, count = 0
/** ?from=.5 opens half way down, for photographs. */
const START = Number(new URLSearchParams(location.search).get('from')) || 0
await document.fonts.load("500 90px 'Cormorant Lab'", 'CHO')

function read() { hand.progress = Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))) }
function open() {
  const name = location.hash === '#ink' ? 'ink' : 'silk'
  stage?.destroy(); document.body.dataset.scene = name; scrollTo(0, START * (document.documentElement.scrollHeight - innerHeight)); read()
  for (const link of document.querySelectorAll('nav a')) link.toggleAttribute('aria-current', link.getAttribute('href') === `#${name}`)
  stage = createStage(host, renderer => {
    const scene: StageScene = (name === 'ink' ? createInk : createSilk)(renderer, hand)
    return { compile: () => scene.compile(), resize: (w, h, r) => scene.resize(w, h, r), dispose: () => scene.dispose(), loading: () => scene.loading?.() ?? false, frame: (dt, now) => { count++; return scene.frame(dt, now) } }
  })
}
addEventListener('scroll', () => { read(); stage?.request() }, { passive: true })
addEventListener('hashchange', open)
const point = (event: PointerEvent) => { hand.x = event.clientX / innerWidth * 2 - 1; hand.y = 1 - event.clientY / innerHeight * 2; hand.on = true; stage?.request() }
addEventListener('pointermove', point, { passive: true }); addEventListener('pointerdown', point, { passive: true })
// A finger that starts to scroll keeps touching the scene.
addEventListener('touchmove', event => { const touch = event.touches[0]; hand.x = touch.clientX / innerWidth * 2 - 1; hand.y = 1 - touch.clientY / innerHeight * 2; hand.on = true }, { passive: true })
const lift = (event: PointerEvent) => { if (event.pointerType !== 'mouse') hand.on = false }
addEventListener('pointerup', lift); addEventListener('touchend', () => { hand.on = false }); document.documentElement.addEventListener('pointerleave', () => { hand.on = false })
setInterval(() => { speed.textContent = count ? `${count}fps` : ''; count = 0 }, 1000)
open()
