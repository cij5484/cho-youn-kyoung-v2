import { useLayoutEffect, type RefObject } from 'react'
import { canPerform } from '../gl/capable.ts'
import { createHand } from '../gl/hand.ts'
import type { Stage } from '../gl/stage.ts'
import './petals.css'

/** The name that closes HOME comes apart into petals in the wind, and they come back to it. Without WebGL it stays lettering. */
export function usePetals(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const footer = ref.current!, heading = footer.querySelector<HTMLElement>('.outro-name')!, reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (!canPerform()) return
    const host = document.createElement('div'); host.className = 'petals'; host.setAttribute('aria-hidden', 'true'); footer.append(host); footer.dataset.petals = 'waiting'
    let stage: Stage | null = null, gone = false
    const { hand, destroy } = createHand(() => 0, () => stage?.request())
    const remove = () => { if (gone) return; gone = true; near.disconnect(); state.disconnect(); reduced.removeEventListener('change', remove); destroy(); stage?.destroy(); host.remove(); delete footer.dataset.petals }
    const state = new MutationObserver(() => { if (host.dataset.state === 'fallback') remove(); else if (host.dataset.state === 'ready') footer.dataset.petals = 'ready' })
    // Nothing is fetched or compiled before the reader comes near the end of the page.
    const near = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      near.disconnect()
      void Promise.all([import('../gl/stage.ts'), import('./scene.ts')]).then(([{ createStage }, { createPetals }]) => {
        if (!gone) stage = createStage(host, renderer => createPetals(renderer, hand, host, heading), true, 46)
      }).catch(remove)
    }, { rootMargin: '120% 0px' })
    state.observe(host, { attributes: true, attributeFilter: ['data-state'] }); near.observe(footer); reduced.addEventListener('change', remove)
    return remove
  }, [ref])
}
