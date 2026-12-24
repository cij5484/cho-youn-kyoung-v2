import { Fragment, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { workDate } from '../catalog.ts'
import { atmosphericCatalog } from './atmospheric-catalog.ts'
import { atmosphericImages as workImages } from './atmospheric-assets.ts'
import { AtmosphericArchive } from './AtmosphericArchive.tsx'
import { mountWorksHelix } from './works-helix-motion.ts'
import { albumStudyHref } from '../../album-detail/album-navigation.ts'
import { InkOpening } from '../../ink/InkOpening.tsx'
import './atmospheric.css'
import { inEnglishRecord } from '../../english/english.ts'
import { useEnglish, useText } from '../../english/use-english.ts'

/** Scroll owns one reversible CSS 3D sculpture and its handoff to the actual archive. */
export function AtmosphericDepth() {
  const root = useRef<HTMLElement>(null)
  const t = useText(), en = useEnglish(), worksCatalog = atmosphericCatalog.map(record => inEnglishRecord(record, en))
  useLayoutEffect(() => mountWorksHelix(root.current!), [])
  return <div className="atmospheric-experience">
    <InkOpening/>
    <section ref={root} className="atmospheric-depth works-helix" data-state="ready" aria-labelledby="atmospheric-title">
      <div className="atmospheric-stage">
        <header className="atmospheric-heading"><h1 id="atmospheric-title">Works</h1></header>
        <div className="works-helix-space" aria-hidden="true">
          {worksCatalog.map((work, index) => {
            const asset = workImages[work.image]
            return <figure className="works-helix-card" key={work.id} data-work-id={work.id}>
              <img src={asset.mobileSrc} width={asset.width} height={asset.height} alt="" decoding="async" loading={index ? 'lazy' : 'eager'}/>
            </figure>
          })}
        </div>
        <div className="works-helix-captions">
          {worksCatalog.map((work, index) => {
            const title = work.title.replace(/^조윤경\s+/, '')
            let letter = 0
            return <div className="works-helix-caption" key={work.id} data-caption-index={index}>
            <p className="works-helix-kicker">{work.type === 'album' ? t('음반', 'Album') : t('공연', 'Performance')}</p>
            <h2 aria-label={title}>{title.split(en ? /(?<=[–,]) / : ' ').map((word, wordIndex) => <Fragment key={wordIndex}>{en && wordIndex > 0 && ' '}<span className="works-title-word" aria-hidden="true">
              {!en && wordIndex > 0 && ' '}{Array.from(word).map((char, charIndex) => <span className="works-letter-mask" key={charIndex}>
                <span className="works-letter" style={{ '--letter': Math.min(letter++, 12) } as CSSProperties}>{char === ' ' ? '\u00a0' : char}</span>
              </span>)}
            </span></Fragment>)}</h2>
            <p className="works-helix-meta">{workDate(work)}<span>{work.venue ?? (work.releaseState === 'announced' ? t('발매 예정', 'Forthcoming') : '')}</span></p>
            <a href={albumStudyHref(work, en)} data-helix-entry-index={index} aria-label={t(`${work.title} 보기`, `View ${work.title}`)}>{t('보기', 'View')}</a>
          </div>})}
        </div>
        <nav className="works-helix-steps" aria-label={t('작품 선택', 'Choose a work')}>{worksCatalog.map((work, index) =>
          <button key={work.id} type="button" data-helix-step={index} aria-label={work.title}>{String(index + 1).padStart(2, '0')}</button>)}</nav>
        <a className="atmospheric-index" href="#works-compact-archive">{t('목록', 'Index')}</a>
      </div>
      <AtmosphericArchive locale={en ? 'en' : 'ko'}/>
    </section>
  </div>
}
