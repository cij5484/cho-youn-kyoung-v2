import { WebGLRenderer } from 'three'

export interface StageScene {
  /** Hand every shader to the compiler. The first frame waits until all are ready, so that the page never does. */
  compile(): void
  /** Draw one frame. dt is seconds, at most .05. Return true while anything still moves. */
  frame(dt: number, now: number): boolean
  /** CSS pixels and the current pixel ratio. The renderer itself is already resized. */
  resize(width: number, height: number, ratio: number): void
  /** Seen again after being off screen or in a hidden tab: nobody watched the way here, so be where things stand now. */
  wake?(): void
  /** True while images the picture needs are still on their way. */
  loading?(): boolean
  dispose(): void
}
export interface Stage {
  /** Ask for a frame. Free to call at any time; hidden and offscreen stages stay asleep. */
  request(): void
  destroy(): void
}

const ratios = [.75, 1, 1.25, 1.5]
/** Feed the interval between running frames in ms; returns the pixel ratio to draw at. patience: calm half seconds before it climbs again after a fall. */
export function createRatioStepper(screen: number, patience = 3) {
  const usable = ratios.filter(ratio => ratio <= Math.max(1, screen))
  let index = usable.indexOf(1), falls = 0, calm = 0, total = 0, frames = 0, settling = false
  return (interval: number) => {
    total += Math.min(interval, 100)
    if (++frames < 30) return usable[index]
    const average = total / frames
    total = 0; frames = 0
    // The half second after a change still holds the old stall and the resize itself.
    if (settling) { settling = false; return usable[index] }
    calm = average < 17.6 ? calm + 1 : 0
    if (average > 21) { if (index > 0) { index--; falls++; settling = true } }
    else if (calm >= (falls ? patience : 3) && falls < 2 && index < usable.length - 1) { index++; calm = 0; settling = true }
    return usable[index]
  }
}

/**
 * One canvas inside host, drawn only while visible and moving.
 * host.dataset.state: absent until the first complete frame, then 'ready'; 'fallback' when WebGL is missing or lost.
 * clear: the page shows through where the scene leaves the canvas empty.
 * patience: for a scene that rests and flares up, long enough to have seen both.
 */
export function createStage(host: HTMLElement, build: (renderer: WebGLRenderer) => StageScene, clear = false, patience?: number): Stage {
  let renderer: WebGLRenderer | null = null, scene: StageScene | null = null
  let frame = 0, previous = 0, visible = false, width = 0, height = 0, ratio = 1, drawn = 0, rest = 0, compiling = 0, compiled = false
  // A still picture costs one frame, so it can always be as sharp as the screen allows.
  const sharpest = Math.max(1, Math.min(ratios[ratios.length - 1], devicePixelRatio || 1))
  const step = createRatioStepper(devicePixelRatio || 1, patience)
  const request = () => { if (!frame && scene && compiled && visible && width && height && !document.hidden) frame = requestAnimationFrame(draw) }
  const sleep = () => { cancelAnimationFrame(frame); clearTimeout(rest); frame = 0; previous = 0 }
  const wake = () => { scene?.wake?.(); request() }
  // three's own compileAsync() throws when the scene is gone before its shaders are done. Its types leave isReady() out.
  function whenCompiled() {
    compiled = renderer!.info.programs!.every(program => (program as unknown as { isReady(): boolean }).isReady())
    if (compiled) request(); else compiling = window.setTimeout(whenCompiled, 30)
  }
  function size(at: number) {
    drawn = at
    renderer!.setPixelRatio(at); renderer!.setSize(width, height, false)
    scene!.resize(width, height, at)
  }
  function draw(now: number) {
    frame = 0; clearTimeout(rest)
    // Empty paper is quick to draw and says nothing about the device.
    if (previous && !scene!.loading?.()) ratio = step(now - previous)
    if (drawn !== ratio) size(ratio)
    const moving = scene!.frame(previous ? Math.min(.05, (now - previous) / 1000) : 1 / 60, now)
    // Only after a real pause: a scene fed in small steps stops between them, and must not be resized each time.
    if (!moving && drawn < sharpest) rest = window.setTimeout(() => { size(sharpest); scene!.frame(0, performance.now()) }, 240)
    if (!scene!.loading?.()) host.dataset.state = 'ready'
    previous = moving ? now : 0
    if (moving) request()
  }
  const sizing = new ResizeObserver(() => {
    if (!scene || (width === host.clientWidth && height === host.clientHeight)) return
    width = host.clientWidth; height = host.clientHeight
    if (!width || !height) return
    size(ratio)
    // Resizing empties the canvas after this screen frame's drawing is over; without a picture now it would flash black.
    if (visible && compiled) scene.frame(0, performance.now())
    request()
  })
  const seeing = new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; if (visible) wake(); else sleep() })
  const visibility = () => { if (document.hidden) sleep(); else if (visible) wake() }
  function release() {
    sleep(); clearTimeout(compiling); scene?.dispose(); scene = null
    if (renderer) { renderer.domElement.remove(); renderer.dispose(); renderer.forceContextLoss(); renderer = null }
  }
  function fail() { release(); host.dataset.state = 'fallback' }
  try {
    // Drawn by the processor instead of a graphics chip, these scenes would crawl: the still picture serves that device better.
    renderer = new WebGLRenderer({ antialias: false, alpha: clear, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
    renderer.domElement.setAttribute('aria-hidden', 'true')
    renderer.domElement.addEventListener('webglcontextlost', () => { if (scene) fail() })
    scene = build(renderer); scene.compile()
    host.append(renderer.domElement)
    sizing.observe(host); seeing.observe(host); document.addEventListener('visibilitychange', visibility)
    whenCompiled()
  } catch { fail() }
  return {
    request,
    destroy() { sizing.disconnect(); seeing.disconnect(); document.removeEventListener('visibilitychange', visibility); release(); delete host.dataset.state },
  }
}
