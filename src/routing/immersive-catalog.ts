import { publicPages } from '../seo/content.ts'
import { publicPage } from '../seo/metadata.ts'
import { normalizePath, type SemanticRoute } from './locale-contract.ts'

const reviewed = (lang: 'ko' | 'en', koPath: string) => {
  const page = publicPage(`/immersive${lang === 'en' ? '/en' : ''}${koPath === '/' ? '/' : `${koPath}/`}`)
  return page && { source: 'authored' as const, status: 'reviewed' as const, value: { title: page.title, description: page.description } }
}
/** What Immersive really publishes. A page without English text has no EN counterpart. */
export const immersiveNavigationCatalog: SemanticRoute[] = publicPages.filter(page => page.path.startsWith('/immersive/')).map(page => {
  const koPath = normalizePath(page.path.slice('/immersive'.length))
  return { key: koPath.split('/')[1] || 'home', koPath, content: { ko: reviewed('ko', koPath)!, en: reviewed('en', koPath) } }
})
