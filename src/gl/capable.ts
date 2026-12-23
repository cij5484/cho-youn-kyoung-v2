let known: boolean | undefined
/** Whether a graphics chip can draw the large scenes. Asked once; motion preference is asked every time. */
export function canPerform() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (known === undefined) {
    const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    // Some browsers draw in software without admitting it when asked for a real graphics chip.
    const named = context?.getExtension('WEBGL_debug_renderer_info')
    known = !!context && !(named && /swiftshader|llvmpipe|softpipe|basic render/i.test(String(context.getParameter(named.UNMASKED_RENDERER_WEBGL))))
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return known
}
