import { useLayoutEffect, useRef } from 'react'
import { canPerform } from '../../src/gl/capable.ts'
import { createHand } from '../../src/gl/hand.ts'
import { createStage, type Stage } from '../../src/gl/stage.ts'
import { createPortraitLight } from './scene.ts'
import './portrait-light.css'

/** One lamp in a dark hall. It follows the hand over the portrait; scrolling on brings the house lights up. */
export function PortraitLight() {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const section = root.current!, host = section.querySelector<HTMLElement>('.light-stage')!
    if (!canPerform()) return
    section.hidden = false
    let stage: Stage | null = null
    const { hand, destroy } = createHand(() => Math.min(1, Math.max(0, -section.getBoundingClientRect().top / Math.max(1, section.offsetHeight - host.offsetHeight))), () => stage?.request())
    const scroll = () => stage?.request()
    addEventListener('scroll', scroll, { passive: true })
    stage = createStage(host, renderer => createPortraitLight(renderer, hand, host))
    return () => { removeEventListener('scroll', scroll); destroy(); stage?.destroy(); section.hidden = true }
  }, [])
  return <section ref={root} className="portrait-light" hidden aria-hidden="true">
    <div className="light-stage"><p className="light-name"><span>Cho Youn</span><br/><span>Kyoung</span></p></div>
  </section>
}
