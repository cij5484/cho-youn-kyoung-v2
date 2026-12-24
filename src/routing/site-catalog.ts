import { spikeCatalog, spikeRoutes } from '../spike/fixtures.ts'
import { publicPages } from '../seo/content.ts'
import { publicPage } from '../seo/metadata.ts'
import { normalizePath, routePair, type SemanticRoute } from './locale-contract.ts'

// Actual page metadata replaces its neutral fixture; untranslated EN stays unavailable.
export const worksRoute: SemanticRoute = {
  key: 'works', koPath: '/works', content: {
    ko: { source: 'authored', status: 'reviewed', value: {
      title: 'WORKS — 조윤경', description: '조윤경의 음반과 공연 기록.',
    } },
  },
}
export const siteCatalog: SemanticRoute[] = spikeCatalog.map(route => route.key === 'works' ? worksRoute : route)
const reviewed = (lang: 'ko' | 'en', koPath: string) => {
  const page = publicPage(`/immersive${lang === 'en' ? '/en' : ''}${koPath === '/' ? '/' : `${koPath}/`}`)
  return page && { source: 'authored' as const, status: 'reviewed' as const, value: { title: page.title, description: page.description } }
}
/** What Immersive really publishes. A page without English text has no EN counterpart. */
export const immersiveNavigationCatalog: SemanticRoute[] = publicPages.filter(page => page.path.startsWith('/immersive/')).map(page => {
  const koPath = normalizePath(page.path.slice('/immersive'.length))
  return { key: koPath.split('/')[1] || 'home', koPath, content: { ko: reviewed('ko', koPath)!, en: reviewed('en', koPath) } }
})
export const siteRoutes = spikeRoutes.filter(route => {
  const record = siteCatalog.find(item => item.key === route.key)
  return record && routePair(record)[route.lang] === route.path
})
