import { useRef } from 'react'
import { PerformanceScene } from './PerformanceScene.tsx'
import { ArtistScene } from './ArtistScene.tsx'
import { artistHanbok, artistPortrait, featuredPerformance, homeImage } from './content.ts'
import { useStageArtistMotion } from './stage-artist-motion.ts'
import { useSurfaceResponse } from './surface-response.ts'
import { usePerformancePosterReady } from './performance-poster-ready.ts'
import suitSmall from './assets/artist-portrait-960.webp'
import suitMedium from './assets/artist-portrait-1440.webp'
import './stage-depth.css'

// Mobile cover includes the taller comparison crop; larger layouts retain the original.
const suitSizes = '(max-width: 639px) max(110vw, 53svh, 284px), 1800px'

/** One persistent photographic aperture and one seam own the complete 06 → 07 handoff. */
export function StageArtistSequence({locale}:{locale:'ko'|'en'}) {
  const t=(ko:string,english:string)=>locale==='en'?english:ko
  const root=useRef<HTMLDivElement>(null), poster=homeImage(featuredPerformance.image), suit=homeImage(artistPortrait), hanbok=homeImage(artistHanbok)
  useSurfaceResponse(root); useStageArtistMotion(root); usePerformancePosterReady(root)
  return <div ref={root} className="stage-artist-sequence">
    <div id="performance" className="sequence-anchor stage-anchor" tabIndex={-1}/>
    <div id="artist" className="sequence-anchor artist-anchor" tabIndex={-1}/>
    <div className="stage-artist-sticky">
      <div className="stage-ivory" aria-hidden="true"/>
      <div className="stage-ambience" aria-hidden="true"/>
      <div className="shared-image-frame">
        <figure className="performance-image-window" data-content-id={featuredPerformance.reference.id} data-asset-id={featuredPerformance.image.asset.id}><img id="home-featured-performance-image" className="performance-poster" src={poster.url} width={poster.width} height={poster.height} alt={t(poster.alt,'Poster for the recital Unwinding, Weaving, 22 September 2026')} loading="eager" fetchPriority="low" decoding="async"/></figure>
        <figure className="artist-portrait-aperture" data-artist-identity="cho-youn-kyoung">
          <img className="artist-suit" data-asset-id={artistPortrait.asset.id} src={suit.url} srcSet={`${suitSmall} 960w, ${suitMedium} 1440w, ${suit.url} 1800w`} sizes={suitSizes} width={suit.width} height={suit.height} alt={t(suit.alt,'Official portrait of Cho Youn Kyoung in a black suit')} loading="lazy" decoding="async"/>
          <img className="artist-hanbok" data-asset-id={artistHanbok.asset.id} src={hanbok.url} width={hanbok.width} height={hanbok.height} alt={t(hanbok.alt,'Cho Youn Kyoung in a violet hanbok, looking to the side')} loading="lazy" decoding="async"/>
        </figure>
        <div className="shared-seam" aria-hidden="true"/>
        <div className="stage-material-light" aria-hidden="true"/>
      </div>
      <PerformanceScene/><ArtistScene locale={locale}/>
    </div>
  </div>
}
