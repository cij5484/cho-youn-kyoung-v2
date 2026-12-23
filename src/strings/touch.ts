import type { StringsScene } from './scene.ts'

/** Reports every pointer stroke in fractions of the picture, with the seconds it took. Returns the way to stop. */
export function followStrokes(host: HTMLElement, stroke: StringsScene['pluck']) {
  let last: { x: number; y: number; time: number } | null = null
  function touch(event: PointerEvent) {
    if (!event.isPrimary) return
    const box = host.getBoundingClientRect(), point = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height, time: event.timeStamp }
    const from = event.type === 'pointerdown' ? point : last ?? point
    if (event.type === 'pointerdown' || from !== point) stroke(from.x, from.y, point.x, point.y, (point.time - from.time) / 1000)
    last = point
  }
  // A finger lifted or a mouse gone from the window: where it comes back is not a stroke across the strings.
  const leave = () => { last = null }
  addEventListener('pointerdown', touch, { passive: true }); addEventListener('pointermove', touch, { passive: true })
  document.documentElement.addEventListener('pointerleave', leave)
  return () => { removeEventListener('pointerdown', touch); removeEventListener('pointermove', touch); document.documentElement.removeEventListener('pointerleave', leave) }
}
