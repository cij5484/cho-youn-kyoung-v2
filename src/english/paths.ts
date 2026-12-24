import { localizedPath, normalizePath } from '../routing/locale-contract.ts'

/** Pages written in English. MEDIA and the performances stay Korean. */
const written = /^\/(?:(?:works|about|contact|album)(?:[/?#]|$)|$)/
export function inEnglish(path: string, english: boolean) {
  if (!english || !written.test(path)) return path
  const rest = path.slice(normalizePath(path).length)
  return localizedPath(path, 'en') + (path === '/' ? '/' : rest)
}
/** The same place without the language: what a route is, whichever language it is read in. */
export const koreanPath = (path: string) => path.replace(/^\/en(?=[/?#]|$)/, '').replace(/^(?=[?#]|$)/, '/')
