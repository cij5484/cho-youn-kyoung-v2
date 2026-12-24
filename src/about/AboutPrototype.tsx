import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { mobilePortraitHero, aboutText } from './about-data'
import { useEnglish } from '../english/use-english.ts'
import { inEnglish } from '../english/paths.ts'
import { mountPortraitFlow } from './about-motion'
import { PortraitGallery } from './PortraitGallery'
import './about.css'

export default function AboutPrototype() {
  const en = useEnglish(), { portraits, biography, careerGroups, recitals, discography } = aboutText(en)
  const story = useRef<HTMLElement>(null)
  const [gallery, setGallery] = useState<{ index: number; origin: HTMLButtonElement } | null>(null)
  const closeGallery = useCallback(() => setGallery(null), [])
  useLayoutEffect(() => {
    // The previous page's scroll position would otherwise play the photos backwards on arrival.
    if (!location.hash) scrollTo(0, 0)
    return mountPortraitFlow(story.current!)
  }, [])
  // A deep link arrives before this lazy page exists, so the browser could not find the section itself.
  useEffect(() => { if (location.hash === '#about-career') document.getElementById('about-career')!.scrollIntoView() }, [])

  const photo = (index: number) => {
    const portrait = portraits[index]
    return <figure className="about-portrait" key={portrait.src} style={{ '--portrait-aspect': portrait.aspect } as CSSProperties}>
      <button type="button" className="about-open" aria-label={en ? `Enlarge photograph ${index + 1}` : `사진 ${index + 1} 크게 보기`} onClick={event => setGallery({ index, origin: event.currentTarget })}>
        <picture>
          {index === 0 && <source media="(max-width: 699px)" srcSet={mobilePortraitHero}/>}
          <img src={index === 0 ? portrait.src : portrait.thumbnail} alt={portrait.alt} width={Math.round(portrait.aspect * 600)} height="600" decoding="async" fetchPriority={index === 0 ? 'high' : 'auto'}/>
        </picture>
      </button>
    </figure>
  }

  return <article className="about-page" aria-labelledby="about-title">
    <section className="about-scroll" ref={story} data-motion="static" data-gallery={gallery ? "true" : undefined} aria-label={en ? 'Portraits and biography' : '초상과 약력'}>
      <div className="about-stage">
        <div className="about-topline"><a href="#about-career">{en ? 'Biography' : '약력'}</a></div>
        <header className="about-intro">
          <p className="about-kicker">{en ? 'Haegeum' : '해금 연주자'}</p>
          <h1 id="about-title">Cho Youn<br/>Kyoung</h1>
          <p className="about-intro-role">{en ? <>Busan National<br/>Gugak Center</> : <>국립부산국악원 기악단 단원<br/>음악학박사</>}</p>
        </header>
        <div className="about-portraits" aria-label={en ? 'Portraits of Cho Youn Kyoung' : '조윤경의 초상 사진'}>
          {photo(0)}
          <div className="about-portrait-row">{portraits.slice(1).map((_, index) => photo(index + 1))}</div>
        </div>
      </div>
      <div className="about-chapters">
        <section className="about-chapter about-biography" id="about-career" aria-labelledby="about-bio-title">
          <h2 id="about-bio-title">{en ? 'Cho Youn Kyoung' : '조윤경'}</h2>
          {biography.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <div className="about-career-groups">{careerGroups.map(group => <section key={group.title}><h3>{group.title}</h3><ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul></section>)}</div>
        </section>
        <section className="about-chapter about-record-list" aria-labelledby="about-recitals-title">
          <h2 id="about-recitals-title">{en ? 'Recitals' : '독주회'}</h2>
          <ol>{[...recitals].reverse().map((item, index, all) => <li key={`${item.year}-${item.title}`}><span data-same={item.year === all[index - 1]?.year || undefined}>{item.year}</span>{'href' in item ? <Link to={item.href} hrefLang={en ? 'ko' : undefined}>{item.title}</Link> : <span>{item.title}</span>}</li>)}</ol>
        </section>
        <section className="about-chapter about-record-list" aria-labelledby="about-albums-title">
          <h2 id="about-albums-title">{en ? 'Albums' : '음반'}</h2>
          <ol>{discography.map((item, index, all) => <li key={item.title}><span data-same={item.year === all[index - 1]?.year || undefined}>{item.year}</span><Link to={inEnglish(item.href, en)}>{item.title}</Link></li>)}</ol>
        </section>
      </div>
    </section>
    <footer className="about-contact"><Link to={inEnglish('/contact/', en)}>Contact</Link></footer>
    {gallery && <PortraitGallery selection={gallery} onClose={closeGallery}/>}
  </article>
}
