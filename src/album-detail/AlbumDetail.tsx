import { appHref } from './album-navigation.ts'
import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from 'react'
import { albums, type AlbumExhibit } from './album-data.ts'
import { globalPlayback, useGlobalPlayback } from '../audio/global-playback.ts'
import { SceneStill } from '../gl/SceneStill.tsx'
import { largest, sized } from '../sized/index.ts'
import './album-detail.css'
const TraySurface = lazy(() => import('./TraySurface.tsx'))
const COVER = '(max-width: 700px) 82vw, 45vw', INNER = '(max-width: 700px) 82vw, 37vw', PAGE = '(max-width: 700px) 67vw, 42vw'

const two = (n: number) => String(n).padStart(2, '0')
const clock = (n: number) => `${two(Math.floor(n / 60))}:${two(Math.floor(n % 60))}`
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function AlbumDetail({ slug }: { slug: string }) {
  const album = albums.find(item => item.slug === slug)
  return album ? <Exhibition album={album}/> : <section className="lab-destination page-frame"><h1>앨범을 찾을 수 없습니다.</h1><a href={appHref('/works/#works-compact-archive')}>WORKS로 돌아가기 ↗</a></section>
}

function Exhibition({ album }: { album: AlbumExhibit }) {
  const root = useRef<HTMLElement>(null), reader = useRef<HTMLDialogElement>(null), land = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false), [back, setBack] = useState(false), [page, setPage] = useState(0)
  const [zoom, setZoom] = useState(false), [lengths, setLengths] = useState<number[]>([])
  const playback = useGlobalPlayback()
  const track = playback.album?.slug === album.slug ? playback.index : null
  const playing = track !== null && playback.playing, error = track !== null ? playback.error : ''
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const sourceReady = album.tracks.some(item => item.audioUrl)
  const sanjo = album.title.includes('산조')
  const pages = album.booklet.length ? album.booklet : [album.front, ...(album.back ? [album.back] : [])]
  const others = albums.filter(item => item.slug !== album.slug)
  const total = album.tracks.reduce((sum, item) => { const [m, s] = item.printedDuration.split(':').map(Number); return sum + (m * 60 + s || 0) }, 0)

  useEffect(() => {
    const owner = root.current!, sections = [...owner.querySelectorAll<HTMLElement>('[data-exhibit-scene]')]
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      const boxes = sections.map(section => section.getBoundingClientRect())
      sections.forEach((section, i) => {
        const p = media.matches ? 1 : Math.max(0, Math.min(1, (innerHeight - boxes[i].top) / (innerHeight + boxes[i].height)))
        section.style.setProperty('--scene-progress', String(p))
      })
      const hero = boxes[0]
      owner.style.setProperty('--album-travel', String(media.matches ? 0 : Math.max(0, Math.min(1, -hero.top / (hero.height - innerHeight)))))
    }
    const request = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(update) }
    const resize = new ResizeObserver(request); resize.observe(owner)
    window.addEventListener('scroll', request, { passive: true }); window.addEventListener('resize', request)
    media.addEventListener('change', request); document.addEventListener('visibilitychange', request)
    update()
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); window.removeEventListener('scroll', request); window.removeEventListener('resize', request)
      media.removeEventListener('change', request); document.removeEventListener('visibilitychange', request)
    }
  }, [])

  useEffect(() => {
    const host = land.current!
    let gone = false, destroy = () => {}
    // The land and its 3D code are only fetched one screen before they are seen.
    const near = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      near.disconnect()
      void import('./album-land.ts').then(module => module.mountAlbumLand(host, album.slug)).then(made => {
        if (gone) { made.destroy(); return }
        destroy = made.destroy; setLengths(made.lengths)
      }).catch(() => { host.dataset.state = 'fallback' })
    }, { rootMargin: '100% 0px' })
    near.observe(host)
    return () => { gone = true; near.disconnect(); destroy() }
  }, [album.slug])

  function play(index: number) { return globalPlayback.play(album, index) }
  function scrollToScene(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth' })
  }
  function showPage(index: number) { setPage(index); reader.current?.showModal() }
  function tiltPaper(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || reduced()) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1))
    const y = Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1))
    event.currentTarget.style.setProperty('--paper-turn', `${x * 12}deg`)
    event.currentTarget.style.setProperty('--paper-lean', `${-y * 9}deg`)
    event.currentTarget.style.setProperty('--paper-x', `${x * 12}px`)
    event.currentTarget.style.setProperty('--paper-y', `${y * 9}px`)
    event.currentTarget.style.setProperty('--paper-light', `${(x + 1) * 50}%`)
  }
  function restPaper(event: PointerEvent<HTMLButtonElement>) {
    for (const key of ['turn', 'lean', 'x', 'y', 'light']) event.currentTarget.style.removeProperty(`--paper-${key}`)
  }

  return <article ref={root} data-detail-route={`/album/${album.slug}`} className="album-exhibition" data-mood={album.mood} data-open={open} lang="ko">
    <nav className="album-chapters" aria-label="앨범 장면">
      <a href="#album-opening"><span>표지</span></a><a href="#album-story"><span>북릿</span></a>
      <a href="#album-listen"><span>수록곡</span></a><a href="#album-credits"><span>참여진</span></a>
    </nav>

    <section className="album-opening" id="album-opening" data-exhibit-scene="opening" aria-labelledby="album-title">
      <div className="album-opening-stage">
        <div className="album-air" aria-hidden="true"/>
        <div className="album-opening-composition">
        <div className="album-opening-top"><a href={appHref('/works/#works-compact-archive')} data-album-return>← 작품</a></div>
        <div className="album-display-word" aria-hidden="true">{sanjo ? 'Sanjo' : 'Jeongak'}</div>
        <div className="album-hero-copy">
          <h1 id="album-title"><span>조윤경 {sanjo ? '해금산조' : '해금정악'}</span>{album.subtitle}</h1>
          <p className="album-edition">{album.year}<span>{album.tracks.length}곡</span>{total > 0 && <span>{clock(total)}</span>}</p>
        </div>

        <div className="exhibit-object-field">
          <div className="exhibit-object-light" aria-hidden="true"/>
          <div className="exhibit-package-camera">
            <div className="exhibit-package" data-back={back} role="group" aria-label={`${album.title} 패키지`} tabIndex={0}
              onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); if (album.back && !open) setBack(!back) } }}
              onPointerDown={event => { if (event.button === 0) pointer.current = { x: event.clientX, y: event.clientY } }}
              onPointerMove={event => {
                if (reduced()) return
                if (event.pointerType !== 'mouse' && !pointer.current) return
                const rect = event.currentTarget.getBoundingClientRect()
                if (pointer.current && event.pointerType !== 'mouse' && Math.abs(event.clientY - pointer.current.y) > Math.abs(event.clientX - pointer.current.x)) return
                const dx = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1))
                const dy = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1))
                event.currentTarget.style.setProperty('--touch-y', `${dx * 9}deg`)
                event.currentTarget.style.setProperty('--touch-x', `${-dy * 5}deg`)
              }}
              onPointerUp={() => { pointer.current = null }} onPointerCancel={() => { pointer.current = null }}
              onPointerLeave={event => { pointer.current = null; event.currentTarget.style.setProperty('--touch-x', '0deg'); event.currentTarget.style.setProperty('--touch-y', '0deg') }}>
              <div className="exhibit-package-base" inert={!open} aria-hidden={!open}>
                <div className="exhibit-package-inside">{album.trayInside && <img {...sized(album.trayInside, INNER)} src={album.trayInside} alt="CD 아래 인쇄면"/>}</div>
                {open && album.trayInside && <Suspense fallback={null}><TraySurface artwork={largest(album.trayInside)}/></Suspense>}
                <button className="exhibit-package-disc" aria-label="트랙 목록으로 이동" tabIndex={open ? 0 : -1} onClick={() => scrollToScene('album-listen')}>
                  {album.disc && <img {...sized(album.disc, INNER, 1200)} src={album.disc} alt="디스크 인쇄면"/>}
                </button>
              </div>
              <div className="exhibit-package-cover">
                <img data-album-cover {...sized(album.front, COVER, 1600)} src={album.front} alt={`${album.title} 음반 표지`} draggable="false" fetchPriority="high"/>
                <div className="exhibit-cover-inner">{album.inside && <img {...sized(album.inside, INNER)} src={album.inside} alt=""/>}</div>
              </div>
              {album.back && <img className="exhibit-package-back" {...sized(album.back, COVER)} src={album.back} alt="음반 뒷면 인쇄물"/>}
            </div>
          </div>
          <div className="exhibit-object-handling">
            {album.back && !open && <button onClick={() => setBack(!back)} aria-label={back ? '표지 앞면 보기' : '표지 뒷면 보기'}>{back ? '앞면' : '뒷면'}</button>}
            {open && <><button onClick={() => showPage(0)}>북릿</button><button onClick={() => scrollToScene('album-listen')}>수록곡</button></>}
          </div>
        </div>
        <div className="album-opening-bottom"><button className="album-open-action" onClick={() => { setBack(false); setOpen(!open) }} aria-expanded={open}>
          <span>{open ? '닫기' : '열어 보기'}</span><span aria-hidden="true">{open ? '−' : '+'}</span>
        </button></div>
        </div>
      </div>
    </section>

    <section className="album-story" id="album-story" data-exhibit-scene="story" aria-labelledby="album-story-title">
      <h2 id="album-story-title">북릿</h2>
      <div className="album-paper-landscape">
        <button className="album-paper-page album-paper-page-back" onPointerMove={tiltPaper} onPointerLeave={restPaper} onPointerCancel={restPaper} onClick={() => showPage(Math.min(1, pages.length - 1))} aria-label="앨범 인쇄물 크게 보기"><img loading="lazy" {...sized(pages[Math.min(1, pages.length - 1)], PAGE)} src={pages[Math.min(1, pages.length - 1)]} alt="앨범 인쇄물"/></button>
        <button className="album-paper-page album-paper-page-front" onPointerMove={tiltPaper} onPointerLeave={restPaper} onPointerCancel={restPaper} onClick={() => showPage(Math.min(3, pages.length - 1))} aria-label="앨범 노트 크게 보기"><img loading="lazy" {...sized(pages[Math.min(3, pages.length - 1)], PAGE)} src={pages[Math.min(3, pages.length - 1)]} alt={album.booklet.length ? '북릿 앨범 노트' : '앨범 표지 인쇄물'}/></button>
        <div className="album-paper-foot"><button onClick={() => showPage(0)}>펼쳐 보기</button></div>
      </div>
    </section>

    <section className="album-listen" id="album-listen" data-exhibit-scene="listen" aria-labelledby="album-listen-title">
      <div ref={land} className="album-land" aria-hidden="true"><SceneStill {...album.land}/></div>
      <div className="album-tracks">
        <h2 id="album-listen-title">수록곡</h2>
        <ol>{album.tracks.map((item, index) => {
          const current = track === index, length = item.printedDuration || (lengths[index] ? clock(lengths[index]) : '')
          return <li key={item.title}><button aria-current={current || undefined} onClick={() => void play(index)} disabled={!item.audioUrl} aria-label={`${two(index + 1)} ${item.title} ${current && playing ? '일시정지' : '재생'}`}>
            <span>{item.title}</span><span className="album-track-time">{current ? `${clock(playback.seconds)} / ${length}` : length}</span>
          </button></li>
        })}</ol>
        <p className="album-listen-note" role="status">{sourceReady ? error : '음원 준비 중'}</p>
      </div>
    </section>

    <section className="album-credits" id="album-credits" data-exhibit-scene="credits" aria-labelledby="album-credits-title">
      <div className="album-credits-grid"><h2 id="album-credits-title">참여진</h2><dl>{album.credits.map(item => <div key={item.role}><dt>{item.role}</dt><dd>{item.name}</dd></div>)}</dl></div>
    </section>

    <section className="album-related" data-exhibit-scene="related" aria-labelledby="album-related-title">
      <div className="album-related-heading"><h2 id="album-related-title">다른 음반</h2></div>
      <div className="album-related-grid">{others.map(item => <a href={appHref(`/album/${item.slug}/`)} data-album-link key={item.slug}><span>{item.year}</span><div><img loading="lazy" {...sized(item.front, '(max-width: 700px) 40vw, 22vw', 1600)} src={item.front} alt={item.title}/></div><h3>{item.subtitle}<span>↗</span></h3></a>)}</div>
      <a className="album-return" href={appHref('/works/#works-compact-archive')} data-album-return><img loading="lazy" {...sized(album.front, '55px', 1600)} src={album.front} alt=""/><span><em>전체 작품</em></span><span aria-hidden="true">↗</span></a>
    </section>

    <dialog className="album-reader" ref={reader} aria-labelledby="album-reader-title" data-zoom={zoom} onClick={event => { if (event.target === event.currentTarget) reader.current?.close() }}>
      <header><h2 id="album-reader-title">{album.subtitle} {album.booklet.length ? '북릿' : '표지'}</h2><button onClick={() => setZoom(!zoom)} aria-label={zoom ? '북릿 화면에 맞추기' : '북릿 확대'}>{zoom ? '전체' : '확대'}</button><button onClick={() => reader.current?.close()} aria-label="북릿 닫기">닫기</button></header>
      <div className="album-reader-sheet"><img loading="lazy" src={pages[page]} alt={`${album.subtitle} 인쇄물 ${page + 1}쪽`}/></div>
      <footer><button disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="이전 쪽">←</button><span aria-live="polite">{two(page + 1)} / {two(pages.length)}</span><button disabled={page === pages.length - 1} onClick={() => setPage(page + 1)} aria-label="다음 쪽">→</button></footer>
    </dialog>
  </article>
}
