import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import type { Language } from '../../routing/locale-contract.ts'
import { atmosphericImages as workImages } from './atmospheric-assets.ts'
import { readWorksFilter, workDate, type WorksFilter } from '../catalog.ts'
import { atmosphericCatalog as worksCatalog, filterAtmosphericWorks as filterWorks } from './atmospheric-catalog.ts'
import { mountAtmosphericArchive } from './atmospheric-archive-motion.ts'
import './atmospheric-archive.css'
import { EnglishTitle } from '../../english/EnglishTitle.tsx'
import { inEnglishRecord } from '../../english/english.ts'
import { albumStudyHref, localAlbumStudy } from '../../album-detail/album-navigation.ts'
import { AtmosphericArchivePreview } from './AtmosphericArchive-preview.tsx'

const filters = {
  ko: [ ['all', '전체', '전체 작업'], ['albums', '음반', '음반'], ['performances', '공연', '공연'] ],
  en: [ ['all', 'All', 'All works'], ['albums', 'Albums', 'Albums'], ['performances', 'Performances', 'Performances'] ],
} as const

/** A's final chapter is this actual navigable archive, rather than a duplicate miniature grid. */
export function AtmosphericArchive({ locale = 'ko' }: { locale?: Language }) {
  const root = useRef<HTMLElement>(null)
  const en = locale === 'en', t = (ko: string, english: string) => en ? english : ko
  const [search, setSearch] = useSearchParams()
  const filter = readWorksFilter(search.get('type'))
  const records = worksCatalog.map(record => inEnglishRecord(record, en))
  const preview = (import.meta.env.MODE === 'development-preview' || import.meta.env.MODE === 'public-site') || import.meta.env.DEV && typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname)

  useEffect(() => {
    if (root.current) return mountAtmosphericArchive(root.current)
  }, [filter, locale])

  const changeFilter = (next: WorksFilter) => {
    if (next === filter) return
    const query = new URLSearchParams(search)
    if (next === 'all') query.delete('type')
    else query.set('type', next)
    setSearch(query, { preventScrollReset: true })
  }

  return <section ref={root} id="works-compact-archive" className="atmospheric-archive" data-archive-preview={preview || undefined}
    aria-labelledby="atmospheric-archive-title" tabIndex={-1} lang={locale}>
    <div className="atmospheric-archive-inner">
      <header className="atmospheric-archive-heading">
        <h2 id="atmospheric-archive-title" lang="en">Archive</h2>
        <div className="atmospheric-archive-filters" role="group" aria-label={t('작업 종류', 'Kind of work')}>
          {filters[locale].map(([value, label, accessible]) => <button type="button" key={value}
            aria-pressed={filter === value} aria-label={t(`${accessible} ${filterWorks(value).length}건`, `${accessible}, ${filterWorks(value).length}`)}
            onClick={() => changeFilter(value)}><span>{label}</span><span aria-hidden="true">{filterWorks(value).length}</span></button>)}
        </div>
      </header>
      <p className="atmospheric-archive-status" role="status">{filterWorks(filter).length}{t('개의 기록', ' works')}</p>
      <div className="atmospheric-archive-body">
      <ol className="atmospheric-archive-records">{records.map((record, index) => {
        const image = workImages[record.image]
        return <li key={record.id} className="atmospheric-archive-row" data-archive-row=""
          data-group-start={index > 0 && records[index - 1].type !== record.type} data-work-id={record.id} data-kind={record.type} data-sequence={index}
          data-filtered={filter !== 'all' && record.type !== (filter === 'albums' ? 'album' : 'performance')}>
          <a className="atmospheric-archive-link" href={albumStudyHref(record, en)}
            aria-label={t(`${record.title} ${record.type === 'album' ? t('음반', 'Album') : t('공연', 'Performance')} 기록 보기`, `View ${record.title}`)}>
            <span className="atmospheric-archive-rule" aria-hidden="true" />
            <span className="atmospheric-archive-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <span className="atmospheric-archive-slot" data-archive-slot="">
              <span className="atmospheric-archive-aperture"><img src={image.src}
                srcSet={`${image.mobileSrc} ${Math.round(1024 * Math.min(1, image.width / image.height))}w, ${image.src} ${image.width}w`}
                sizes="64px" width={image.width} height={image.height}
                loading="lazy" decoding="async" alt="" /></span>
            </span>
            <time className="atmospheric-archive-date" dateTime={record.date ?? String(record.year)}>{workDate(record)}</time>
            <span className="atmospheric-archive-name">
              <span className="atmospheric-archive-title" aria-label={record.title}>
                {en ? <EnglishTitle>{record.title}</EnglishTitle> : record.title.replace(/^조윤경\s+/, '')}
              </span>
              {record.venue ? <span className="atmospheric-archive-detail">{record.venue}</span>
                : record.releaseState === 'announced' ? <span className="atmospheric-archive-detail">{t('발매 예정', 'Forthcoming')}</span> : null}
            </span>
            <span className="atmospheric-archive-kind">{record.type === 'album' ? t('음반', 'Album') : t('공연', 'Performance')}</span>
            <span className="atmospheric-archive-arrow" aria-hidden="true">↗</span>
          </a>
        </li>
      })}</ol>
      {preview && <AtmosphericArchivePreview filter={filter} locale={locale} />}
      </div>
      {!localAlbumStudy() && <p className="atmospheric-archive-note">{t('상세 기록은 기존 사이트에서 열립니다.', 'Full records open on the previous site.')}</p>}
    </div>
  </section>
}
