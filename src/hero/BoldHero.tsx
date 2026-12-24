import { useRef, type ReactNode } from 'react'
import { useHeroMotion } from './useHeroMotion.ts'
import { useEnglish, useText } from '../english/use-english.ts'
import initialPortrait from './assets/portrait-initial.webp'
import instrumentPortrait from './assets/portrait-instrument.webp'
import initialSmall from './assets/portrait-initial-640.webp'
import instrumentSmall from './assets/portrait-instrument-640.webp'

const sizes = '(max-width: 639px) 90vw, 80vw'
const Name = () => <><span className="word word-cho">CHO</span><span className="word word-youn">YOUN</span><span className="word word-kyoung">KYOUNG</span></>

// The selected direction has no variant prop, query mode or alternative composition dependency.
export function BoldHero({ continuationId }: { continuationId: string }) {
  const scene = useRef<HTMLElement>(null)
  useHeroMotion(scene)
  return <section ref={scene} className="bold-hero poster-scene" aria-labelledby="artist-name"><HeroPoster continuationId={continuationId} /></section>
}

// Shared poster DOM keeps the approved first frame identical in the continuation Lab.
export function HeroPoster({ continuationId, children }: { continuationId: string; children?: ReactNode }) {
  const t = useText(), lang = useEnglish() ? 'en' : 'ko'
  return <div className="poster-stage">
      <h1 id="artist-name" className="hero-visually-hidden" lang="en">CHO YOUN KYOUNG</h1>
      <div className="poster-type poster-type-back" aria-hidden="true" lang="en"><Name /></div>
      <figure className="portrait-plane" lang={lang} aria-label={t('보라색 한복을 입은 조윤경의 뒷모습에서 해금을 든 모습으로 이어지는 사진', 'Cho Youn Kyoung in a violet hanbok, turning until the haegeum comes into view')}>
        <img className="portrait portrait-initial" src={initialPortrait} srcSet={`${initialSmall} 640w, ${initialPortrait} 1023w`} sizes={sizes} width="1023" height="1537" fetchPriority="high" alt={t('보라색 한복을 입고 뒤돌아 옆얼굴을 보이는 조윤경', 'Cho Youn Kyoung in a violet hanbok, seen from the side and behind')} />
        <div className="portrait-next" aria-hidden="true"><img className="portrait portrait-instrument" src={instrumentPortrait} srcSet={`${instrumentSmall} 640w, ${instrumentPortrait} 1024w`} sizes={sizes} width="1024" height="1536" decoding="async" alt="" /></div>
      </figure>
      <div className="poster-type poster-type-front" aria-hidden="true" lang="en"><Name /></div>
      <div className="poster-lines" aria-hidden="true"><span className="tension-line line-one" /><span className="tension-line line-two" /></div>
      <p className="poster-signature"><span lang={lang}>{t('조윤경', 'Cho Youn Kyoung')}</span><span lang={lang}>{t('해금 연주자', 'Haegeum')}</span></p>
      <a className="poster-scroll" href={`#${continuationId}`} aria-label={t('아래로', 'Down')}><span aria-hidden="true">↓</span></a>
      {children}
    </div>
}
