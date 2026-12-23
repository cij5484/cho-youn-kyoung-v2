import { useEffect, useRef } from 'react'
import { canPerform } from '../../src/gl/capable.ts'
import { createHand } from '../../src/gl/hand.ts'
import { createStage, type Stage } from '../../src/gl/stage.ts'
import { createMoonWater } from './scene.ts'
import './moon-water.css'

/** CONTACT by night: the address stands on the water, and a hand in the water stirs its reflection. */
export function MoonWater() {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const view = host.current!, page = document.documentElement
    if (!canPerform()) return
    let stage: Stage | null = null, alive = true
    const { hand, destroy } = createHand(() => 0, () => stage?.request())
    const state = new MutationObserver(() => page.toggleAttribute('data-moon', view.dataset.state === 'ready'))
    state.observe(view, { attributes: true, attributeFilter: ['data-state'] })
    // The page itself arrives a moment later than this layer.
    const wait = () => {
      const letters = document.querySelector<HTMLElement>('.contact-email')
      if (!alive) return
      if (letters) stage = createStage(view, renderer => createMoonWater(renderer, hand, view, letters)); else requestAnimationFrame(wait)
    }
    wait()
    return () => { alive = false; state.disconnect(); destroy(); stage?.destroy(); page.removeAttribute('data-moon') }
  }, [])
  return <div ref={host} className="moon-water" aria-hidden="true"/>
}
