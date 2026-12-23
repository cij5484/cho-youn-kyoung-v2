import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { portraitHelix, portraitStrip } from './portrait-flow-model'

/** Native scroll drives the portraits from the opening photo to the side column beside the biography.
 * Phones, short windows and reduced motion keep the plain document flow of about.css. */
export function mountPortraitFlow(owner: HTMLElement) {
  gsap.registerPlugin(MotionPathPlugin, ScrollTrigger)
  const stage = owner.querySelector<HTMLElement>('.about-stage')!
  const intro = owner.querySelector<HTMLElement>('.about-intro')!
  const cards = [...owner.querySelectorAll<HTMLElement>('.about-portrait')]
  const chapters = [...owner.querySelectorAll<HTMLElement>('.about-chapter')]
  // Not gsap.matchMedia: its global refresh throws the reader back to the top when the condition flips.
  const roomy = matchMedia('(min-width: 700px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)')
  // Photos lean towards the side they stand on, never edge-on and never showing a mirrored back.
  const pose = (index: number, turn = 0) => {
    const point = portraitHelix(index, cards.length, stage.clientWidth, stage.clientHeight, turn)
    return { ...point, rotationY: Math.atan2(point.x, Math.abs(point.z) + 1) * 28 }
  }
  function start() {
    let timeline: gsap.core.Timeline | undefined, trigger: ScrollTrigger | undefined
    let active = -1, width = 0, height = 0
    owner.dataset.motion = 'active'

    function highlight() {
      const settled = timeline!.progress() === 1
      owner.toggleAttribute('data-settled', settled)
      if (!settled) return
      let current = 0
      chapters.forEach((chapter, index) => { if (chapter.getBoundingClientRect().top < innerHeight * .5) current = index })
      if (current === active) return
      active = current
      cards.forEach((card, index) => { card.dataset.active = String(index === Math.round(current * (cards.length - 1) / (chapters.length - 1))) })
    }
    function build() {
      const bounds = stage.getBoundingClientRect()
      if (width === bounds.width && height === bounds.height) return
      width = bounds.width; height = bounds.height
      trigger?.kill(); timeline?.kill()
      gsap.set(intro, { y: 0, opacity: 1 })
      timeline = gsap.timeline({ paused: true, onUpdate: highlight })
        .to(intro, { y: -height * .35, opacity: 0, duration: .8, ease: 'power1.in' }, 0)
      cards.forEach((card, index) => {
        const aspect = Number(card.style.getPropertyValue('--portrait-aspect'))
        gsap.set(card, { xPercent: -50, yPercent: -50, x: width * .22, y: 0, z: 0, rotationX: 0, rotationY: 0,
          scale: index ? .1 : Math.min(height * .63 * aspect / 200, width * .35 / 200), autoAlpha: index ? 0 : 1 })
        timeline!.to(card, { ...pose(index), rotationX: -8, autoAlpha: 1,
          scale: Math.min(width * .15 / 200, height * .19 * aspect / 200), duration: 1.05, ease: 'sine.inOut' }, index * .025)
        // A short orbital turn reveals depth before ordering.
        timeline!.to(card, { ...pose(index, .65), duration: .65, ease: 'sine.inOut' }, 1.35)
        const target = portraitStrip(index, cards.length, width, height, aspect)
        timeline!.to(card, { motionPath: { path: [{ x: target.x - width * .07, y: target.y + (index % 2 ? 22 : -22) }, { x: target.x, y: target.y }], curviness: .45 },
          z: 0, rotationY: 0, rotationX: 0, scale: target.scale, duration: .95, ease: 'power3.inOut' }, 2 + index * .018)
      })
      trigger = ScrollTrigger.create({ animation: timeline, trigger: owner, start: 'top top',
        endTrigger: chapters[0], end: 'top 55%', scrub: .5 })
      // After a resize or a deep link the photos are already where this scroll position puts them.
      trigger.refresh(); trigger.getTween()?.progress(1)
      highlight()
    }
    build()
    const observer = new ResizeObserver(build)
    observer.observe(stage)
    window.addEventListener('scroll', highlight, { passive: true })
    return () => {
      observer.disconnect(); window.removeEventListener('scroll', highlight)
      trigger?.kill(); timeline?.kill()
      gsap.set([intro, ...cards], { clearProps: 'transform,opacity,visibility' })
      owner.dataset.motion = 'static'; owner.removeAttribute('data-settled')
    }
  }
  let stop = roomy.matches ? start() : undefined
  const change = () => { stop?.(); stop = roomy.matches ? start() : undefined }
  roomy.addEventListener('change', change)
  return () => { roomy.removeEventListener('change', change); stop?.() }
}
