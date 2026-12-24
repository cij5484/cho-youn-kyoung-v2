import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { canPerform } from '../gl/capable.ts'
import { createHand } from '../gl/hand.ts'
import type { Stage } from '../gl/stage.ts'
import './ink.css'
import { useText } from '../english/use-english.ts'

/** The way in to the albums: a drop of ink becomes the haegeum, the haegeum becomes a landscape. Without WebGL the page starts at the works. */
export function InkOpening() {
  const t = useText()
  const root = useRef<HTMLElement>(null), { search, hash } = useLocation(), named = useRef(!!search || !!hash)
  useLayoutEffect(() => {
    const section = root.current!, host = section.querySelector<HTMLElement>('.ink-stage')!, reduced = matchMedia('(prefers-reduced-motion: reduce)')
    // An address that names a place on the page goes straight there.
    if (named.current || !canPerform()) return
    section.hidden = false
    let gone = false, drawing: Stage | null = null
    const progress = () => Math.min(1, Math.max(0, -section.getBoundingClientRect().top / Math.max(1, section.offsetHeight - host.offsetHeight)))
    const scroll = () => drawing?.request(), { hand, destroy } = createHand(progress, scroll)
    function remove(stay = false) {
      if (gone) return
      const passed = Math.min(section.offsetHeight, Math.max(0, -section.getBoundingClientRect().top)); gone = true
      removeEventListener('scroll', scroll); reduced.removeEventListener('change', give); watching.disconnect(); destroy()
      drawing?.destroy(); section.hidden = true
      if (stay && passed && section.isConnected) scrollBy({ top: -passed, behavior: 'instant' })
      if (stay) dispatchEvent(new Event('resize'))
    }
    const give = () => remove(true)
    const watching = new MutationObserver(() => { if (host.dataset.state === 'fallback') give() })
    watching.observe(host, { attributes: true, attributeFilter: ['data-state'] })
    addEventListener('scroll', scroll, { passive: true }); reduced.addEventListener('change', give)
    void Promise.all([import('../gl/stage.ts'), import('./scene.ts')]).then(([{ createStage }, { createInk }]) => {
      if (!gone) drawing = createStage(host, renderer => createInk(renderer, hand))
    }).catch(give)
    return () => remove()
  }, [])
  const pass = () => scrollTo({ top: scrollY + root.current!.getBoundingClientRect().bottom, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  return <section ref={root} className="ink-opening" hidden>
    <div className="ink-stage"><button type="button" className="ink-pass" aria-label={t('작품으로', 'To the works')} onClick={pass}><span aria-hidden="true">↓</span></button></div>
  </section>
}
