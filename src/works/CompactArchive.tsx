import { useSearchParams } from 'react-router'
import type { Language } from '../routing/locale-contract.ts'
import { atmosphericImages as workImages } from './candidates/atmospheric-assets.ts'
import { filterAtmosphericWorks as filterWorks } from './candidates/atmospheric-catalog.ts'
import { readWorksFilter, workDate, type WorksFilter } from './catalog.ts'
import './compact-archive.css'
import { inEnglishRecord } from '../english/english.ts'
import { albumStudyHref, localAlbumStudy } from '../album-detail/album-navigation.ts'

const filters = {
  ko: [ ['all', '전체', '전체 작업'], ['albums', '음반', '음반'], ['performances', '공연', '공연'] ],
  en: [ ['all', 'All', 'All works'], ['albums', 'Albums', 'Albums'], ['performances', 'Performances', 'Performances'] ],
} as const

/** Actual records and keyboard/touch navigation survive any experimental rendering engine. */
export function CompactArchive({ locale = 'ko' }: { locale?: Language }) {
  const en = locale === 'en', t = (ko: string, english: string) => en ? english : ko
  const [search, setSearch] = useSearchParams()
  const filter = readWorksFilter(search.get('type'))
  const records = filterWorks(filter).map(record => inEnglishRecord(record, en))
  function changeFilter(next: WorksFilter) {
    const query = new URLSearchParams(search)
    if (next === 'all') query.delete('type')
    else query.set('type', next)
    setSearch(query, { preventScrollReset: true })
  }
  return <section className="works-compact" id="works-compact-archive" aria-labelledby="works-compact-title" tabIndex={-1} lang={locale}>
    <header><h2 id="works-compact-title" lang="en">Archive</h2></header>
    <div className="works-compact-filters" role="group" aria-label={t('작업 종류', 'Kind of work')}>{filters[locale].map(([value, label, accessible]) => <button type="button" key={value} aria-pressed={filter === value}
      aria-label={t(`${accessible} ${filterWorks(value).length}건`, `${accessible}, ${filterWorks(value).length}`)} onClick={() => changeFilter(value)}><span>{label}</span><span aria-hidden="true">{filterWorks(value).length}</span></button>)}</div>
    <p className="works-compact-announcement" role="status">{records.length}{t('개의 기록', ' works')}</p>
    <ol className="works-compact-records">{records.map(record => {
      const image = workImages[record.image]
      return <li key={record.id} data-work-id={record.id} data-kind={record.type}><a href={albumStudyHref(record, en)} aria-label={t(`${record.title} — 기록 보기`, `View ${record.title}`)}>
        <span className="works-compact-thumb"><img src={image.src}
          srcSet={`${image.mobileSrc} ${Math.round(1024 * Math.min(1, image.width / image.height))}w, ${image.src} ${image.width}w`}
          sizes="64px" width={image.width} height={image.height} loading="lazy" alt=""/></span>
        <time dateTime={record.date ?? String(record.year)}>{workDate(record)}</time>
        <span className="works-compact-name">{record.title.replace(/^조윤경\s+/, '')}<small>{record.venue ?? (record.releaseState === 'announced' ? t('발매 예정', 'Forthcoming') : '')}</small></span>
        <span className="works-compact-kind">{record.type === 'album' ? t('음반', 'Album') : t('공연', 'Performance')}</span><span className="works-compact-arrow" aria-hidden="true">↗</span>
      </a></li>
    })}</ol>
    {!localAlbumStudy() && <p className="works-compact-note">{t('상세 기록은 기존 사이트에서 열립니다.', 'Full records open on the previous site.')}</p>}
  </section>
}
