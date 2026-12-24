import { featuredPerformance } from './content.ts'
import { isPastEvent } from '../content/event-day.ts'
import { appHref } from '../album-detail/album-navigation.ts'
import { englishWorks } from '../english/english.ts'
import { useEnglish, useText } from '../english/use-english.ts'
import { EditorialLink } from './EditorialLink.tsx'

/** Event identity is stable; browsing another selected work cannot replace HOME's featured recital. */
export function PerformanceScene() {
  const t = useText(), en = useEnglish(), english = englishWorks[featuredPerformance.reference.id]
  const performance = featuredPerformance, past = isPastEvent(performance.reference.id.slice(-10))
  return <section className="performance-scene dark-stage" data-home-scene="06" data-content-id={performance.reference.id} aria-labelledby="performance-heading">
    <p className="section-index">{past ? t('최근 공연', 'Recent performance') : t('다음 공연', 'Next performance')}</p>
    <time className="stage-date" dateTime="2026-09-22T19:30:00+09:00" aria-label={t('2026년 9월 22일', '22 September 2026')}><span className="stage-month">09</span><i className="stage-date-boundary" aria-hidden="true"/><span className="stage-day">22</span></time>
    <div className="performance-caption">
      <h2 id="performance-heading">{en ? <>Unwinding, <em>Weaving</em></> : <>풀고, <em>엮다</em></>}</h2>
      <p>{t(performance.venue, english.venue!)}<br/>2026. 09. 22 · {performance.time}</p>
      <EditorialLink href={appHref(`/performance/${performance.slug}/`)}>{past ? t('공연 기록 보기', 'View performance') : t('공연 보기', 'View performance')}</EditorialLink>
    </div>
  </section>
}
