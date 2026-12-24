import { useRef, useState } from 'react'
import { EditorialLink } from './EditorialLink.tsx'
import { useOutroSurface } from './outro-surface.ts'
import { useText } from '../english/use-english.ts'
import { usePetals } from '../petals/use-petals.ts'
import { SceneRevisitIndex } from './SceneRevisitIndex.tsx'

export function HomeOutro({ locale }: { locale: 'ko' | 'en' }) {
  const t = useText()
  const [credit, setCredit] = useState(0)
  const root = useRef<HTMLElement>(null)
  useOutroSurface(root)
  usePetals(root)
  return <footer ref={root} className="home-outro" data-home-scene="08" aria-labelledby="outro-heading">
    <h2 id="outro-heading" className="outro-name" lang="en" aria-label="Cho Youn Kyoung">{['CHO','YOUN','KYOUNG'].map(word=><span key={word} aria-hidden="true">{[...word].map((glyph,index)=><span data-outro-glyph key={index}>{glyph}</span>)}</span>)}</h2>
    <div className="outro-invitation"><EditorialLink to="/works/" locale={locale}>{t('전체 작품', 'All works')}</EditorialLink></div>
    <SceneRevisitIndex/>
    <div className="outro-bottom"><p>© {new Date().getFullYear()}</p><div className="outro-credit"><button type="button" onClick={() => setCredit(value => Math.min(2, value + 1))} aria-label={credit ? t('제작자의 작은 인사', 'A note from the maker') : t('제작자 서명 보기', 'Show the maker’s signature')} aria-expanded={credit > 0}>{credit ? 'Sou.P' : 'Made with care ↗'}</button><span role="status" lang="ko">{credit === 2 ? '사랑하는 소울이와 하울이 아빠' : ''}</span></div></div>
  </footer>
}
