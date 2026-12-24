import { useLocation } from 'react-router'
import { languageOfPath } from '../routing/locale-contract.ts'

export const useEnglish = () => languageOfPath(useLocation().pathname) === 'en'
/** Both wordings side by side where they are shown. */
export function useText() {
  const english = useEnglish()
  return (ko: string, en: string) => english ? en : ko
}
