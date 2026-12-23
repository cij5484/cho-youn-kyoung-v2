export interface ScrubTarget {
  /** The moment to start from, or null while there is nothing to move: only a playing or paused track can be pulled. */
  grab(): { seconds: number; duration: number; perPixel: number } | null
  /** Under the finger, without delay. */
  move(seconds: number): void
  /** Let go. The land glides on to this moment at the speed it was pulled. */
  drop(seconds: number): void
  /** The browser took the finger back; nothing was chosen. */
  cancel(): void
}
/** Pixels before a press becomes a pull. Up and down always stays the page's own scrolling. */
const SLACK = 6
/** The scene closes a distance d at the speed GLIDE * d, so a pull let go at that speed carries on without a break. */
export const GLIDE = 6

/** Where a pull has come to: pulling the land to the right brings back what was earlier. */
export function pulled(from: { seconds: number; duration: number; perPixel: number }, pixels: number, speed = 0) {
  return Math.min(from.duration, Math.max(0, from.seconds - (pixels + speed / GLIDE) * from.perPixel))
}

/** Sideways pulling on the picture. The host needs `touch-action: pan-y pinch-zoom`. */
export function createScrub(host: HTMLElement, target: ScrubTarget) {
  let held: { id: number; x: number; y: number; from: ReturnType<ScrubTarget['grab']>; trail: { x: number; time: number }[] } | null = null
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const release = () => { held = null; delete host.dataset.pulling }
  const down = (event: PointerEvent) => {
    if (held || !event.isPrimary || event.button) return
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, from: null, trail: [] }
  }
  const move = (event: PointerEvent) => {
    if (!held || event.pointerId !== held.id) return
    // Before a pull there is no capture, so a button let go outside the picture is only noticed now.
    if (!event.buttons) { end(event); return }
    const across = event.clientX - held.x
    if (!held.from) {
      if (Math.abs(across) < SLACK || Math.abs(across) < Math.abs(event.clientY - held.y)) return
      // Start from here, so the land does not jump by the slack; and from now, because the music went on meanwhile.
      const from = target.grab()
      if (!from) { held = null; return }
      held = { ...held, x: event.clientX, from }
      host.setPointerCapture(held.id); host.dataset.pulling = ''
    }
    held.trail = [...held.trail.filter(point => event.timeStamp - point.time < 90), { x: event.clientX, time: event.timeStamp }]
    target.move(pulled(held.from!, event.clientX - held.x))
  }
  const end = (event: PointerEvent) => {
    // A finger first belongs to the canvas below; taking it over makes the canvas report a loss that is not the end.
    if (!held || event.pointerId !== held.id || event.type === 'lostpointercapture' && event.target !== host) return
    const { from, x, trail } = held
    release()
    if (!from) return
    if (event.type !== 'pointerup') { target.cancel(); return }
    const first = trail.find(point => event.timeStamp - point.time < 90), time = first ? (event.timeStamp - first.time) / 1000 : 0
    target.drop(pulled(from, event.clientX - x, first && time > .01 && !still.matches ? (event.clientX - first.x) / time : 0))
  }
  const events = [['pointerdown', down], ['pointermove', move], ['pointerup', end], ['pointercancel', end], ['lostpointercapture', end]] as const
  for (const [name, handler] of events) host.addEventListener(name, handler)
  return {
    /** Forget the pull under way, because another track took its place. */
    release,
    destroy() { for (const [name, handler] of events) host.removeEventListener(name, handler); release() },
  }
}
