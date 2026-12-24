import { inEnglish, koreanPath } from '../english/paths.ts'
import { languageOfPath } from '../routing/locale-contract.ts'
import { useEffect, useEffectEvent } from 'react'
import { useNavigate } from 'react-router'
import { createInkSheet, flight, quadMatrix, quadOf, quadOfBox, type Quad } from './cover-journey.ts'
import { localAlbumStudy, appRoute, isLocalDetailRoute, detailDestinationMatches } from './album-navigation.ts'

type Entry = { href: string; src: string; bounds: { x: number; y: number; width: number; height: number }; source?: HTMLImageElement }
const INK = 560, LIFT = .06, FLIGHT = 820

/** One image survives the route swap; its two slots, not hardcoded layouts, own the endpoints. */
export function AlbumRouteTransition() {
  const navigate = useNavigate()
  const go = useEffectEvent((href: string) => navigate(href))
  useEffect(() => {
    if (!localAlbumStudy()) return
    let overlay: HTMLImageElement | null = null, animation: Animation | null = null
    let sheet: HTMLCanvasElement | null = null, inking = 0
    const hiddenImages = new Map<HTMLElement, string>()
    const hide = (image: HTMLElement) => {
      if (!hiddenImages.has(image)) hiddenImages.set(image, image.style.visibility)
      image.style.visibility = 'hidden'
    }
    const entryAnimations: Animation[] = []
    let generation = 0, origin = { y: 0, slug: '', kind: 'album', href: '/works/' }
    const clear = () => {
      animation?.cancel(); animation = null; overlay?.remove(); overlay = null
      entryAnimations.splice(0).forEach(item => item.cancel())
      cancelAnimationFrame(inking); sheet?.remove(); sheet = null
      hiddenImages.forEach((visibility, image) => { image.style.visibility = visibility }); hiddenImages.clear()
    }
    async function enter({ href, src, bounds, source }: Entry) {
      let route = appRoute(href)
      if (!route) return
      const place = koreanPath(route)
      const attempt = ++generation
      clear()
      const returning = place.startsWith('/works')
      const archiveReturn = place === '/works/#works-compact-archive'
      const performanceEntry = place.startsWith('/performance/')
      if (!returning) void (performanceEntry ? import('../performance-detail/PerformanceDetail.tsx') : import('./AlbumDetail.tsx')).catch(() => {})
      let start: Quad = quadOfBox(bounds), size = { width: bounds.width, height: bounds.height }
      if (koreanPath(appRoute(location.pathname) ?? '').replace(/\/$/, '') === '/works') origin = { y: scrollY, slug: place.split('/')[2], kind: place.split('/')[1], href: appRoute(location.pathname + location.search)! }
      // A performance has only a Korean page; it leads back to the list its reader came from.
      if (returning && origin.kind === 'performance') route = inEnglish(place, languageOfPath(origin.href) === 'en')
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!reduced && (!returning || origin.slug) && src && bounds.width > 0 && bounds.y < innerHeight && bounds.y + bounds.height > 0) {
        start = source ? quadOf(source) : start
        if (source) size = { width: source.offsetWidth, height: source.offsetHeight }
        overlay = document.createElement('img')
        overlay.src = src; overlay.alt = ''; overlay.setAttribute('aria-hidden', 'true')
        Object.assign(overlay.style, { position: 'fixed', zIndex: '900', pointerEvents: 'none', objectFit: 'fill', left: '0', top: '0', margin: '0', maxWidth: 'none',
          width: `${size.width}px`, height: `${size.height}px`, transformOrigin: '0 0', transform: quadMatrix(start, size.width, size.height) })
        document.body.append(overlay)
        await overlay.decode().catch(() => {})
        if (attempt !== generation) return
        if (source) hide(source)
        if (!returning) {
          // The cover turns to face the reader while ink runs out from its edges and leaves the next page's paper.
          const centre = { x: start.reduce((sum, point) => sum + point.x, 0) / 4, y: start.reduce((sum, point) => sum + point.y, 0) / 4 }
          const tall = Math.hypot(start[2].x - start[0].x, start[2].y - start[0].y) * (1 + LIFT), wide = tall * size.width / size.height
          const facing = quadOfBox({ x: centre.x - wide / 2, y: centre.y - tall / 2, width: wide, height: tall })
          const ink = createInkSheet(bounds, [244, 240, 232])
          sheet = ink.canvas; document.body.append(sheet)
          animation = overlay.animate(flight(start, facing, size.width, size.height), { duration: INK, fill: 'forwards' })
          const began = performance.now()
          await new Promise<void>(done => {
            const spread = (now: number) => {
              const t = Math.max(0, Math.min(1, (now - began) / INK))
              ink.draw(t * t * (1.9 - .9 * t))
              if (t < 1 && attempt === generation) inking = requestAnimationFrame(spread); else done()
            }
            inking = requestAnimationFrame(spread)
          })
          if (attempt !== generation) return
          start = facing
        }
      }
      go(returning && !archiveReturn && languageOfPath(origin.href) === languageOfPath(route) ? origin.href : route)
      if (returning && !origin.slug && !archiveReturn) return
      // Destination may be lazy: keep the actual selected image while its slot mounts.
      let destination: Quad | null = null
      const deadline = performance.now() + 2400
      while (attempt === generation && performance.now() < deadline) {
        await new Promise(requestAnimationFrame)
        if (returning) {
          const spatial = document.querySelector<HTMLElement>('.atmospheric-depth')
          if (!spatial || !['ready', 'fallback'].includes(spatial.dataset.state ?? '')) continue
          if (archiveReturn) {
            const archive = spatial.querySelector<HTMLElement>('#works-compact-archive')
            if (!archive) continue
            const fallback = spatial.dataset.state === 'fallback' || spatial.dataset.static === 'true'
            const top = fallback ? archive.getBoundingClientRect().top + scrollY
              : Number(spatial.dataset.scrollStart) + Number(spatial.dataset.scrollRange)
            if (!Number.isFinite(top)) continue
            scrollTo({ top, behavior: 'instant' })
            if (!fallback && Number(archive.dataset.indexExpansion ?? 0) < .999) continue
            archive.focus({ preventScroll: true })
            break
          }
          scrollTo({ top: origin.y, behavior: 'instant' })
          await new Promise(requestAnimationFrame)
          const row = document.querySelector(`[data-work-id="${origin.kind}:${origin.slug}"] img`)
          if (Number(spatial.dataset.resolution ?? 0) > .9 && row) destination = quadOf(row as HTMLElement)
          else {
            if (origin.slug && row?.closest<HTMLElement>('[data-sequence]')?.dataset.sequence !== spatial.dataset.focus) continue
            const { focusX, focusY, focusWidth, focusHeight } = spatial.dataset
            if (focusWidth) destination = quadOfBox({ x: Number(focusX) - Number(focusWidth) / 2, y: Number(focusY) - Number(focusHeight) / 2, width: Number(focusWidth), height: Number(focusHeight) })
          }
        } else {
          // Router navigation is asynchronous: never measure the outgoing detail's hero.
          const requested = route.split(/[?#]/)[0].replace(/\/$/, '')
          const current = appRoute(location.pathname)?.replace(/\/$/, '')
          if (current !== requested) continue
          const owner = document.querySelector<HTMLElement>(`[data-detail-route="${CSS.escape(requested)}"]`)
          if (!detailDestinationMatches(route, current ?? null, owner?.dataset.detailRoute)) continue
          const image = owner?.querySelector<HTMLImageElement>('[data-album-cover], [data-performance-poster]')
          if (!image) continue
          if (!image.complete || !image.naturalWidth) continue
          // The whole package waits unseen: an open case without its cover would show the disc.
          if (overlay) hide(image.closest<HTMLElement>('.exhibit-package') ?? image)
          scrollTo({ top: 0, behavior: 'instant' })
          await new Promise(requestAnimationFrame)
          if (attempt !== generation) return
          if (!image.isConnected) continue
          destination = quadOf(image)
          if (performanceEntry && overlay) {
            owner!.querySelectorAll('.performance-hero-copy, .performance-visit').forEach(copy => entryAnimations.push(copy.animate([
              { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(24px)' },
              { clipPath: 'inset(0 0 0% 0)', transform: 'translateY(0)' },
            ], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' })))
          }
        }
        if (destination) break
      }
      if (attempt !== generation) return
      if (overlay && destination) {
        if (sheet) entryAnimations.push(sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }))
        animation?.cancel()
        animation = overlay.animate(flight(start, destination, size.width, size.height), { duration: FLIGHT, fill: 'forwards' })
        await animation.finished.catch(() => {})
      }
      if (attempt === generation) clear()
    }
    const request = (event: Event) => { event.preventDefault(); void enter((event as CustomEvent<Entry>).detail) }
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]')
      if (!link || link.hasAttribute('download') || link.target && link.target !== '_self') return
      const href = link.getAttribute('href')!
      if (!isLocalDetailRoute(appRoute(href)) && !link.hasAttribute('data-album-return') && !link.hasAttribute('data-performance-archive-return')) return
      event.preventDefault()
      const image = link.querySelector<HTMLImageElement>('img') ?? document.querySelector<HTMLImageElement>('[data-album-cover], [data-performance-poster]')
      const spatial = link.closest<HTMLElement>('.atmospheric-depth')
      let bounds = image?.getBoundingClientRect() ?? new DOMRect()
      let src = image?.currentSrc ?? '', picture = image
      if (spatial && link.dataset.helixEntryIndex !== undefined) {
        const visual = spatial.querySelectorAll<HTMLImageElement>('.works-helix-card img')[Number(link.dataset.helixEntryIndex)]
        if (visual) { src = visual.currentSrc; bounds = visual.getBoundingClientRect(); picture = visual }
      }
      void enter({ href, src, bounds, source: picture ?? undefined })
    }
    const cancel = () => { generation++; clear() }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && sheet) cancel() }
    document.addEventListener('click', click)
    window.addEventListener('album-entry', request); window.addEventListener('popstate', cancel)
    window.addEventListener('keydown', escape)
    return () => { cancel(); document.removeEventListener('click', click); window.removeEventListener('album-entry', request); window.removeEventListener('popstate', cancel); window.removeEventListener('keydown', escape) }
  }, [])
  return null
}
