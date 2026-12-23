import { useLayoutEffect, useRef } from 'react'
import { canPerform } from '../gl/capable.ts'
import { createHand } from '../gl/hand.ts'
import type { Stage } from '../gl/stage.ts'
import './moon-water.css'

/** CONTACT by night: the address stands on the water, and a hand in the water stirs its reflection. Without WebGL the page stays as paper. */
export function MoonWater() {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = root.current!, page = document.documentElement, address = host.parentElement!.querySelector<HTMLElement>('.contact-email')!, reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (!canPerform()) return
    let stage: Stage | null = null, gone = false
    const { hand, destroy } = createHand(() => 0, () => stage?.request())
    const remove = () => { if (gone) return; gone = true; state.disconnect(); reduced.removeEventListener('change', remove); destroy(); stage?.destroy(); delete page.dataset.moon }
    const state = new MutationObserver(() => { if (host.dataset.state === 'fallback') remove(); else if (host.dataset.state === 'ready') page.dataset.moon = 'risen' })
    state.observe(host, { attributes: true, attributeFilter: ['data-state'] }); reduced.addEventListener('change', remove)
    // Night from the first picture on, so that the page does not turn from paper to dark before the reader's eyes.
    page.dataset.moon = 'rising'
    void Promise.all([import('../gl/stage.ts'), import('./scene.ts')]).then(([{ createStage }, { createMoonWater }]) => {
      if (!gone) stage = createStage(host, renderer => createMoonWater(renderer, hand, host, address))
    }).catch(remove)
    return remove
  }, [])
  return <div ref={root} className="moon-water" aria-hidden="true"/>
}
