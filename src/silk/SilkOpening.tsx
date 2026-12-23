import { useLayoutEffect } from 'react'
import { canPerform } from '../gl/capable.ts'
import { createHand } from '../gl/hand.ts'
import type { Stage } from '../gl/stage.ts'
import wide from './assets/silk-wide.webp'
import tall from './assets/silk-tall.webp'
import './silk.css'

/** Hangs over the first screen. The poster underneath is the page itself, and waits until scrolling has drawn the silk aside. */
function hang(root: HTMLElement) {
  const scene = root.querySelector<HTMLElement>('.poster-scene')!, stage = scene.querySelector<HTMLElement>('.poster-stage')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const lead = document.createElement('div'), silk = document.createElement('div'), still = document.createElement('img')
  lead.className = 'silk-lead'; silk.className = 'silk-opening'; still.src = innerWidth / innerHeight < .8 ? tall : wide; still.alt = ''
  silk.setAttribute('aria-hidden', 'true'); silk.append(still)
  root.dataset.silk = 'closed'; scene.append(lead); stage.append(silk)
  const progress = () => Math.min(1, Math.max(0, -scene.getBoundingClientRect().top / Math.max(1, lead.offsetHeight)))
  let gone = false, drawing: Stage | null = null
  const scroll = () => {
    const at = progress()
    root.dataset.silk = at < .25 ? 'closed' : 'open'
    if (at > .02) still.hidden = true
    drawing?.request()
  }
  const { hand, destroy } = createHand(progress, () => drawing?.request())
  /** Without the silk the page is simply the poster, at the same place. */
  function remove(stay = false) {
    if (gone) return
    const passed = Math.min(lead.offsetHeight, Math.max(0, -scene.getBoundingClientRect().top)); gone = true
    removeEventListener('scroll', scroll); reduced.removeEventListener('change', give); watching.disconnect(); destroy()
    drawing?.destroy(); silk.remove(); lead.remove(); delete root.dataset.silk
    if (stay && passed && root.isConnected) scrollBy({ top: -passed, behavior: 'instant' })
    if (stay) dispatchEvent(new Event('resize'))
  }
  const give = () => remove(true)
  const watching = new MutationObserver(() => { if (silk.dataset.state === 'fallback' || scene.dataset.motion === 'reduced') give() })
  watching.observe(silk, { attributes: true, attributeFilter: ['data-state'] }); watching.observe(scene, { attributes: true, attributeFilter: ['data-motion'] })
  addEventListener('scroll', scroll, { passive: true }); reduced.addEventListener('change', give)
  scroll()
  // The poster's words are drawn from its own font, so that has to be here first.
  void Promise.all([import('../gl/stage.ts'), import('./scene.ts'), document.fonts.load("400 80px 'Cormorant Garamond Variable'", 'CHOYUNKG')]).then(([{ createStage }, { createSilk }]) => {
    if (!gone) drawing = createStage(silk, renderer => createSilk(renderer, hand, stage), true)
  }).catch(give)
  return () => remove()
}

export function SilkOpening() {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>('.sound-experience')
    return root && canPerform() ? hang(root) : undefined
  }, [])
  return null
}
