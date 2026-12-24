/** Artwork at the size a screen shows it. scripts/size-artwork.py makes the copies. */
// Vite reads these options from the source text, so they stay written out.
const originals = {
  ...import.meta.glob<string>('../home/assets/*-{front,back,poster}.webp', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob<string>('../works/assets/*-{front,poster}.webp', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob<string>('../album-detail/assets/*.webp', { eager: true, query: '?url', import: 'default' }),
}
const copies = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' })
const WIDTHS = [320, 640, 1080]
const sets = new Map(Object.entries(originals).map(([path, src]) => {
  const name = path.split('/').at(-1)!.replace('.webp', '')
  return [src, WIDTHS.flatMap(width => { const copy = copies[`./${name}-${width}.webp`]; return copy ? [{ width, src: copy }] : [] })]
}))

/** Spread before src, so the browser knows the choices before it asks for the original. */
export const sized = (src: string, sizes: string, width = 1500) => {
  const set = sets.get(src)
  return set?.length ? { sizes, srcSet: [...set.map(item => `${item.src} ${item.width}w`), `${src} ${width}w`].join(', ') } : {}
}
export const largest = (src: string) => sets.get(src)?.at(-1)?.src ?? src
