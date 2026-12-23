import { CanvasTexture, LinearFilter } from 'three'

/** The poster's own words as they stand on the screen, one colour channel each, so that the silk can pass before and behind them. */
export function createLetters(stage: HTMLElement) {
  const words = [...stage.querySelectorAll<HTMLElement>('.poster-type-back .word')], canvas = document.createElement('canvas'), texture = new CanvasTexture(canvas)
  const home = words.map(() => ({ left: 0, top: 0 })), shift = new Float32Array(6)
  texture.generateMipmaps = false; texture.minFilter = LinearFilter; texture.flipY = false
  return {
    texture, shift,
    draw() {
      const box = stage.getBoundingClientRect(), k = Math.min(2, Math.max(1, devicePixelRatio)), c = canvas.getContext('2d')!
      canvas.width = Math.round(box.width * k); canvas.height = Math.round(box.height * k)
      // On black, or the soft edge of a letter would arrive as full colour.
      c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height); c.scale(k, k); c.globalCompositeOperation = 'lighter'
      words.forEach((word, i) => {
        const rect = word.getBoundingClientRect(), css = getComputedStyle(word)
        c.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; c.letterSpacing = css.letterSpacing; c.fillStyle = ['#f00', '#0f0', '#00f'][i]
        const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText(word.textContent)
        c.fillText(word.textContent, rect.left - box.left, rect.top - box.top + (rect.height - up - down) / 2 + up)
        home[i] = { left: rect.left - box.left, top: rect.top - box.top }
      })
      texture.dispose(); texture.needsUpdate = true
    },
    /** The poster leans with the pointer; the words over the silk lean with it. */
    follow() {
      const box = stage.getBoundingClientRect()
      words.forEach((word, i) => { const rect = word.getBoundingClientRect(); shift[i * 2] = (rect.left - box.left - home[i].left) / box.width; shift[i * 2 + 1] = (rect.top - box.top - home[i].top) / box.height })
    },
  }
}
