import { useRef } from 'react'
import { HeroPoster } from '../hero/BoldHero.tsx'
import { useHeroMotion, type HeroContinuation } from '../hero/useHeroMotion.ts'
import { haegeumContinuation } from './choreography.ts'
import { useEnglish, useText } from '../english/use-english.ts'
import { instrumentAssets, sourceDisclosure } from './assets.ts'

const { head, playing, full } = instrumentAssets
const stages = [
  { word: 'LINE', subject: '주아', english: 'Pegs', englishAlt: 'The head and tuning pegs of a haegeum beside Cho Youn Kyoung in a violet hanbok', image: head, crop: 'head' },
  { word: 'TENSION', subject: '유현과 중현', english: 'Two strings', englishAlt: 'The bow meeting the two strings of the haegeum Cho Youn Kyoung is playing', image: playing, crop: 'bow' },
  { word: 'RESONANCE', subject: '울림통', english: 'Sound box', englishAlt: 'The wooden sound box of the haegeum', image: { ...playing, alt: '연주 사진 속 실제 해금 울림통과 목재 표면' }, crop: 'body' },
  { word: 'HAEGEUM', subject: '해금', english: 'Haegeum', englishAlt: 'AI-generated visual reference of a whole haegeum on a beige background. Not a photograph of a real instrument.', image: full, crop: 'full' },
]
const disclosure = sourceDisclosure(full)
// Optional continuation uses the existing native timeline contract; standalone P2F defaults stay frozen.
export function HaegeumExperience({ continuation = haegeumContinuation, continuationId = 'haegeum-end', className = '' }: { continuation?: HeroContinuation; continuationId?: string; className?: string }) {
  const t = useText(), lang = useEnglish() ? 'en' : 'ko'
  const scene = useRef<HTMLElement>(null)
  useHeroMotion(scene, continuation)
  const failed = () => { if (scene.current) scene.current.dataset.instrumentError = 'true' }
  return <section ref={scene} className={`bold-hero poster-scene haegeum-experience${className ? ` ${className}` : ''}`} aria-labelledby="artist-name">
    <HeroPoster continuationId={continuationId}>
      <div className="instrument-keyword keyword-back" aria-hidden="true" lang="en">{stages.map(s => <span key={s.word}>{s.word}</span>)}</div>
      <figure className="instrument-field playing-field" aria-hidden="true"><img className="playing-image" src={playing.src} width={playing.width} height={playing.height} alt="" onError={failed} decoding="async" /></figure>
      <figure className="instrument-field editorial-field" aria-hidden="true"><img className="editorial-image" src={full.src} width={full.width} height={full.height} alt="" onError={failed} decoding="async" /></figure>
      <div className="instrument-keyword keyword-front" aria-hidden="true" lang="en">{stages.map(s => <span key={s.word}>{s.word}</span>)}</div>
      <p className="instrument-index" aria-hidden="true" lang={lang}>{t(stages[0].subject, stages[0].english)}</p>
      {disclosure && <p className="editorial-disclosure" lang="en">{disclosure}</p>}
      <a className="sequence-skip" href={`#${continuationId}`}>{t('건너뛰기', 'Skip')}</a>
    </HeroPoster>
    <div className="instrument-static" lang="en">
      <h2 className="hero-visually-hidden">Haegeum</h2>
      {stages.map(s => <figure key={s.word} className={`static-detail static-${s.crop}`}>
        <figcaption><span className="type-micro" lang={lang}>{t(s.subject, s.english)}</span><h3>{s.word}</h3></figcaption>
        <div className="static-crop"><img src={s.image.src} alt={t(s.image.alt, s.englishAlt)} lang={lang} width={s.image.width} height={s.image.height} /></div>
        {s.crop === 'full' && disclosure && <p className="type-micro">{disclosure}{full.provenance === 'ai-editorial' && full.status === 'provisional' ? ' · PROVISIONAL' : ''}</p>}
      </figure>)}
    </div>
  </section>
}
