import { useEffect, useRef, useState } from 'react'
import hero from '../hero/assets/portrait-initial-640.webp'
import { instrumentAssets } from '../haegeum/assets.ts'
import { artistHanbok, featuredPerformance, homeAlbums, homeImage, selectedWorks } from './content.ts'
import { cancelSceneJump, homeSceneIndex, jumpToScene, type HomeSceneDestination } from './scene-destinations.ts'
import { largest } from '../sized/index.ts'
import './scene-revisit.css'
import { useEnglish, useText } from '../english/use-english.ts'

const english: Record<HomeSceneDestination, { label: string; caption: string }> = {
  hero: { label: 'Opening', caption: 'Opening' }, haegeum: { label: 'Haegeum', caption: 'Haegeum' }, sound: { label: 'Sound', caption: 'Sound' },
  works: { label: 'Works', caption: 'Albums and performances' }, album: { label: 'Albums', caption: 'Albums' },
  performance: { label: 'Performance', caption: 'Unwinding, Weaving' }, artist: { label: 'Artist', caption: 'Cho Youn Kyoung' },
}

const cues: Record<Exclude<HomeSceneDestination, 'sound'>, { src: string; caption: string }> = {
  hero: { src: hero, caption: '처음' },
  haegeum: { src: instrumentAssets.playing.src, caption: '해금' },
  works: { src: largest(homeImage(selectedWorks[4].image).url), caption: '음반과 공연' },
  album: { src: largest(homeAlbums[0].front), caption: '음반' },
  performance: { src: homeImage(featuredPerformance.image).url, caption: '풀고, 엮다' },
  artist: { src: homeImage(artistHanbok).url, caption: '조윤경' },
}
function SceneCue({ scene }: { scene: HomeSceneDestination }) {
  const en = useEnglish()
  const [failed, setFailed] = useState(false)
  const label = homeSceneIndex.find(item => item.id === scene)!
  return <figure className="scene-revisit-preview" data-preview={scene} aria-hidden="true">
    <div className="scene-revisit-preview-plane">
      {scene === 'sound' ? <div className="scene-revisit-sound"><span/><span/></div>
        : failed ? <span className="scene-revisit-fallback">{label.number}</span>
        : <img src={cues[scene].src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)}/>}
    </div>
    <figcaption>{en ? english[scene].caption : scene === 'sound' ? '소리' : cues[scene].caption}</figcaption>
  </figure>
}

/** Local event handlers only; the preview has a fixed place and never follows the cursor. */
export function SceneRevisitIndex() {
  const t = useText()
  const [open, setOpen] = useState(false), [scene, setScene] = useState<HomeSceneDestination>('hero')
  const trigger = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null)
  useEffect(() => () => cancelSceneJump(), [])
  useEffect(() => {
    if (open && matchMedia('(max-width: 639px)').matches) panel.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
  }, [open])
  function close() { setOpen(false); trigger.current?.focus({ preventScroll: true }) }
  function jump(target: HomeSceneDestination) {
    // Keep focus outside a collapsing mobile disclosure until the destination itself receives it.
    setOpen(false)
    if (matchMedia('(max-width: 639px)').matches) trigger.current?.focus({ preventScroll: true })
    jumpToScene(target)
  }
  return <div className="scene-revisit" data-open={open} data-scene-preview={scene} onKeyDown={event => {
    if (event.key === 'Escape' && open) { event.stopPropagation(); close() }
  }}>
    <p className="scene-revisit-heading">{t('다시 보기', 'Look again')}</p>
    <button ref={trigger} className="scene-revisit-trigger" type="button" aria-expanded={open} aria-controls="scene-revisit-panel" onClick={() => open ? close() : setOpen(true)}>
      <span>{t('다시 보기', 'Look again')}</span><span aria-hidden="true">{open ? '−' : '+'}</span>
    </button>
    <div ref={panel} className="scene-revisit-panel" id="scene-revisit-panel">
      <nav className="scene-revisit-list" aria-label={t('홈 장면 다시 보기', 'Return to a scene')}>
        {homeSceneIndex.map(item => <button type="button" key={item.id} data-scene-destination={item.id} onPointerEnter={event => {
          if (event.pointerType === 'mouse' || event.pointerType === 'pen') setScene(item.id)
        }} onFocus={() => setScene(item.id)} onClick={() => jump(item.id)}>
          <span className="scene-revisit-label">{t(item.label, english[item.id].label)}</span><span className="scene-revisit-arrow" aria-hidden="true">↗</span>
        </button>)}
      </nav>
      <SceneCue key={scene} scene={scene}/>
    </div>
  </div>
}
