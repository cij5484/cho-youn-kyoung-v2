import { useRef, type CSSProperties, type ReactNode } from 'react'
import { homeAlbums, contentPath, type AlbumPresentation } from './content.ts'
import { albumObjectTuning, useAlbumMotion } from './album-motion.ts'
import { EnglishTitle } from '../english/EnglishTitle.tsx'
import { englishAlbums } from '../english/english.ts'
import { EditorialLink } from './EditorialLink.tsx'
import { sized } from '../sized/index.ts'
import './album-depth.css'

const FACE = '(max-width: 700px) 82vw, 50vw'
const full = (album: AlbumPresentation) => album.reference.id.includes('ji-young-hee') ? 2048 : 1600

export interface AlbumObjectAdapterProps { album: AlbumPresentation }

/** Replace this renderer with a GLB adapter later; the stage owns selection, pose and navigation. */
export function PaperAlbumObject({ album }: AlbumObjectAdapterProps) {
  return <div className="paper-album" style={{ '--album-aspect': album.aspect } as CSSProperties} data-renderer="paper-2.5d" data-object-id={album.reference.id} aria-hidden="true">
    <div className="album-face album-front" data-asset-identity={`${album.reference.id}:front`}><img loading="lazy" {...sized(album.front, FACE, full(album))} src={album.front} alt="" draggable="false"/></div>
    <div className="album-face album-back" data-asset-identity={`${album.reference.id}:back`}><img loading="lazy" {...sized(album.back, FACE, full(album))} src={album.back} alt="" draggable="false"/></div>
    <div className="album-spine"><img src={album.spine} alt="" draggable="false" loading="lazy"/></div>
    <div className="album-page-edge"/><div className="album-top-edge"/><div className="album-bottom-edge"/>
  </div>
}

export function AlbumObjectStage({ selected, onSelect, locale, renderObject = props => <PaperAlbumObject {...props}/> }: {
  selected: number; onSelect: (index: number) => void; locale: 'ko' | 'en'
  renderObject?: (props: AlbumObjectAdapterProps) => ReactNode
}) {
  const t = (ko: string, english: string) => locale === 'en' ? english : ko, name = (item: AlbumPresentation) => t(item.title.ko.value, englishAlbums[item.slug].title)
  const album = homeAlbums[selected], surface = useRef<HTMLDivElement>(null), turn = useAlbumMotion(surface, album.reference.id)
  return <section id="album-object" className="album-object-scene" data-home-scene="05" data-selected-album={album.reference.id} aria-labelledby="album-object-heading">
    <header className="album-scene-title"><h2 id="album-object-heading">{t('음반', 'Albums')}</h2></header>
    <div className="album-presentation" data-selected-album={album.reference.id} style={{'--exchange-duration':`${albumObjectTuning.exchangeDuration}ms`} as CSSProperties}>
      <div className="album-light-memory" aria-hidden="true"/>
      <div className="album-object-shadow" aria-hidden="true"/>
      <div ref={surface} className="album-object-surface" role="group" tabIndex={0} aria-label={t(`${album.title.ko.value} 입체 표지`, `${name(album)}, album package`)} aria-describedby="album-object-hint">
        {homeAlbums.map((item,index)=>{const offset=((index-selected+4)%3)-1;return <div key={item.reference.id} className="album-exchange-slot" data-active={index===selected} style={{'--slot-offset':offset} as CSSProperties}><div className="album-object-pose">{renderObject({album:item})}</div></div>})}
      </div>
      <div className="album-handling"><p id="album-object-hint" className="hero-visually-hidden">{t('끌거나 좌우 화살표 키로 돌려 볼 수 있습니다.', 'Drag or use the left and right arrow keys to turn.')}</p><div className="album-side-controls" aria-label={t('앨범 면 선택', 'Side of the album')}><button type="button" onClick={() => turn.current(0)}>{t('앞면', 'Front')}</button><span aria-hidden="true">/</span><button type="button" onClick={() => turn.current(180)}>{t('뒷면', 'Back')}</button></div></div>
    </div>
    <div className="album-selection">
      <div className="album-current" aria-live="polite"><span>{t(album.category, album.category === '산조' ? 'Sanjo' : 'Jeongak')}</span><h3 lang={locale}>{locale === 'en' ? <EnglishTitle>{name(album)}</EnglishTitle> : name(album)}</h3></div>
      <div className="album-selector" aria-label={t('앨범 선택', 'Choose an album')}>{homeAlbums.map((item, index) => <button type="button" key={item.reference.id} aria-pressed={index === selected} aria-label={name(item)} onClick={() => onSelect(index)}><span className="album-selector-image"><img loading="lazy" {...sized(item.front, '64px', full(item))} src={item.front} alt="" width="96" height="86"/></span></button>)}</div>
      <EditorialLink to={contentPath(album)} locale={locale}>{t('음반 보기', 'View album')}</EditorialLink>
    </div>
  </section>
}
