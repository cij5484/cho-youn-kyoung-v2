import { useRef, useState, type CSSProperties } from 'react'
import { contentYear } from '../content/shared.ts'
import { appHref } from '../album-detail/album-navigation.ts'
import { homeImage, selectedWorks, featuredPerformance, contentPath, type HomeWork } from './content.ts'
import { EnglishTitle } from '../english/EnglishTitle.tsx'
import { englishWorks } from '../english/english.ts'
import { inEnglish } from '../english/paths.ts'
import { useWorksRibbon } from './works-motion.ts'
import { sized } from '../sized/index.ts'

/** The same widths as .selected-work in home.css. */
const cardSizes = (aspect: number) => `(max-width: 639px) min(83vw, calc((100vh - 326px) * ${aspect})), min(46vw, 630px, calc((100vh - 370px) * ${aspect}))`

export function SelectedWorks({onSelect,locale}:{onSelect:(work:HomeWork)=>void;locale:'ko'|'en'}){
  const en = locale === 'en', t = (ko: string, english: string) => en ? english : ko, name = (work: HomeWork) => t(work.shortTitle, englishWorks[work.reference.id].title)
  const root = useRef<HTMLElement>(null), [active, setActive] = useState(0)
  const seek = useWorksRibbon(root, setActive), current = selectedWorks[active]
  return <section ref={root} id="selected-works" className="works-scene" data-home-scene="04" data-pin="true" aria-labelledby="works-heading">
    <div className="works-sticky">
      <svg className="works-axis" aria-hidden="true"><path/><path/></svg>
      <header className="works-header"><div><p className="section-index">04 — SELECTED WORKS</p><h2 id="works-heading">{en ? <>Scenes left <em>by sound.</em></> : <>소리가 남긴 <em>장면들.</em></>}</h2></div></header>
      <div className="works-board">
        {selectedWorks.map((work,i)=>{const img=homeImage(work.image);return <article className={`selected-work work-${i+1}`} key={work.reference.id} data-work-index={i} style={{'--work-aspect':img.width!/img.height!} as CSSProperties}>
          <a href={work.reference.kind==='album'?'#album-object':work.reference.id===featuredPerformance.reference.id?'#performance':appHref(inEnglish(contentPath(work), en))} onClick={()=>onSelect(work)} aria-label={t(`${work.title.ko.value} ${work.reference.kind==='album'?'앨범 오브제':'공연'} 보기`, `View ${name(work)}`)}>
            <div className="work-image"><img loading="lazy" decoding="async" {...sized(img.url, cardSizes(+(img.width! / img.height!).toFixed(4)), img.width)} src={img.url} width={img.width} height={img.height} style={{aspectRatio:`${img.width} / ${img.height}`}} alt={t(img.alt, name(work))}/>
              <span className="work-reveal" aria-hidden="true"><span>{work.reference.kind==='album'?t('앨범 보기', 'View album'):t('공연 보기', 'View performance')}</span><i>↗</i></span>
            </div>
            <div className="work-caption"><span>0{i+1}</span><h3 lang={locale}>{en ? <EnglishTitle>{name(work)}</EnglishTitle> : name(work)}</h3><span>{contentYear(work.date)} / {work.reference.kind==='album'?t('음반', 'Album'):t('공연', 'Performance')}</span></div>
          </a>
        </article>})}
      </div>
      <div className="works-ledger">
        <div className="works-current" aria-live="polite"><span>0{active+1} / 05</span><div><h3>{en ? <EnglishTitle>{name(current)}</EnglishTitle> : name(current)}</h3><p>{contentYear(current.date)} · {current.reference.kind==='album'?t('음반', 'Album'):t('공연', 'Performance')}</p></div></div>
        <nav className="works-selector" aria-label={t('작품 리본 탐색', 'Browse the works')}>{selectedWorks.map((work,i)=><button type="button" key={work.reference.id} aria-label={t(`${work.shortTitle} 펼치기`, `Show ${name(work)}`)} aria-pressed={i===active} onClick={()=>seek.current(i)}><span>0{i+1}</span></button>)}</nav>
      </div>
    </div>
  </section>
}
