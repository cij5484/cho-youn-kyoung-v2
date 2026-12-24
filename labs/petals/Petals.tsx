import { useEffect } from 'react'
import { canPerform } from '../../src/gl/capable.ts'
import { createHand } from '../../src/gl/hand.ts'
import { createStage, type Stage } from '../../src/gl/stage.ts'
import { createPetals } from './scene.ts'
import './petals.css'

/** The name that closes HOME comes apart into petals in the wind, and they come back to it. */
export function Petals() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (!canPerform()) return
    let stage: Stage | null = null, host: HTMLElement | null = null, footer: HTMLElement | null = null, waiting = 0
    const { hand, destroy } = createHand(() => 0, () => stage?.request())
    const state = new MutationObserver(() => footer?.toggleAttribute('data-petals', host?.dataset.state === 'ready'))
    // HOME arrives a moment later than this.
    const wait = () => {
      footer = document.querySelector<HTMLElement>('.home-outro')
      const heading = footer?.querySelector<HTMLElement>('.outro-name')
      if (!footer || !heading) { waiting = requestAnimationFrame(wait); return }
      host = document.createElement('div'); host.className = 'petals'; host.setAttribute('aria-hidden', 'true'); footer.append(host); footer.dataset.petalsSet = ''
      state.observe(host, { attributes: true, attributeFilter: ['data-state'] })
      stage = createStage(host, renderer => createPetals(renderer, hand, host!, heading), true)
    }
    wait()
    const remove = () => { cancelAnimationFrame(waiting); state.disconnect(); destroy(); stage?.destroy(); host?.remove(); footer?.removeAttribute('data-petals'); footer?.removeAttribute('data-petals-set'); reduced.removeEventListener('change', remove) }
    reduced.addEventListener('change', remove)
    return remove
  }, [])
  return null
}
