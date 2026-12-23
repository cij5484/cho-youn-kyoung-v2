/** What a scene is told from the page. x, y: pointer inside the window, -1 to 1, up is positive. */
export interface Hand { x: number; y: number; on: boolean; progress(): number
  /** The menu or a page transition lies over the page: nothing needs to move below it. */
  covered(): boolean }

/** Follows the mouse and the finger, a scrolling finger too, without taking the scroll away. */
export function createHand(progress: () => number, moved: () => void) {
  const hand: Hand = { x: 0, y: 0, on: false, progress, covered: () => !!document.querySelector('dialog[open]') }, off = new AbortController(), options = { passive: true, signal: off.signal }
  const to = (x: number, y: number) => { hand.x = x / innerWidth * 2 - 1; hand.y = 1 - y / innerHeight * 2; hand.on = true; moved() }
  const rest = () => { hand.on = false }
  for (const kind of ['pointermove', 'pointerdown'] as const) addEventListener(kind, event => to(event.clientX, event.clientY), options)
  addEventListener('touchmove', event => to(event.touches[0].clientX, event.touches[0].clientY), options)
  addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') rest() }, options)
  addEventListener('touchend', rest, options); addEventListener('touchcancel', rest, options); document.documentElement.addEventListener('pointerleave', rest, options)
  const dialogs = new MutationObserver(moved); dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })
  return { hand, destroy: () => { off.abort(); dialogs.disconnect() } }
}
