import { appRoute } from '../album-detail/album-navigation.ts'
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { globalPlayback, useGlobalPlayback } from './global-playback.ts'
import { AudioSignature } from './AudioSignature.tsx'
import './global-player.css'
import { albumInEnglish } from '../english/english.ts'
import { inEnglish } from '../english/paths.ts'
import { useEnglish, useText } from '../english/use-english.ts'

const two = (n: number) => String(n).padStart(2, '0')
const clock = (n: number) => `${Math.floor(n / 60)}:${two(Math.floor(n % 60))}`

export function GlobalAudioPlayer() {
  const t = useText(), en = useEnglish()
  const { album: record, index: track, playing, seconds: time, duration, volume, error } = useGlobalPlayback(), album = record && albumInEnglish(record, en)
  const [volumeOpen, setVolumeOpen] = useState(false)
  const volumeControl = useRef<HTMLDivElement>(null)
  const navigate = useNavigate(), go = useEffectEvent((href: string) => navigate(href))
  useEffect(() => globalPlayback.mount(), [])
  useEffect(() => {
    // Existing cover handoffs and Router links preventDefault first; preserve them.
    const click = (event: MouseEvent) => {
      if (!globalPlayback.snapshot().album || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]')
      if (!link || link.hasAttribute('download') || link.target && link.target !== '_self') return
      const url = new URL(link.href)
      if (url.origin !== location.origin || url.pathname === location.pathname) return
      const route = appRoute(url.href)
      if (!route) return
      event.preventDefault(); go(route)
    }
    document.addEventListener('click', click)
    return () => document.removeEventListener('click', click)
  }, [])
  useEffect(() => {
    if (!volumeOpen) return
    const dismiss = (event: globalThis.PointerEvent) => { if (!volumeControl.current?.contains(event.target as Node)) setVolumeOpen(false) }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [volumeOpen])
  return <><AudioSignature/>{createPortal(<>
    {album && <aside className="album-mini-player" data-playing={playing} aria-label={t('앨범 플레이어', 'Album player')}>
      <button onClick={() => globalPlayback.toggle()} aria-label={playing ? t('일시 정지', 'Pause') : t('재생', 'Play')}>{playing ? 'Ⅱ' : '▶'}</button>
      <Link to={inEnglish(`/album/${album.slug}/`, en)} className="album-mini-title" aria-label={t(`${album.subtitle} 앨범 보기`, `View album, ${album.subtitle}`)}><span>{album.subtitle}</span><strong>{two(track + 1)} {album.tracks[track].title}</strong></Link>
      <div className="album-mini-seek">
      <div ref={volumeControl} className="album-volume" onPointerEnter={event => { if (event.pointerType === 'mouse' && !event.currentTarget.querySelector('.album-volume-open')?.getClientRects().length) setVolumeOpen(true) }}
        onPointerLeave={event => { if (event.pointerType === 'mouse' && !event.buttons && !event.currentTarget.querySelector('.album-volume-open')?.getClientRects().length && !event.currentTarget.contains(document.activeElement)) setVolumeOpen(false) }}
        onFocus={event => { if (!event.currentTarget.contains(event.relatedTarget) && event.target.matches(':focus-visible')) setVolumeOpen(true) }}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setVolumeOpen(false) }}
        onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setVolumeOpen(false); volumeControl.current?.querySelector('button')?.focus() } }}>
        <button aria-label={volume === 0 ? t('음소거 해제', 'Unmute') : t(`음소거, 현재 음량 ${Math.round(volume * 100)}%`, `Mute, volume ${Math.round(volume * 100)}%`)} onClick={() => globalPlayback.toggleMute()}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 5 6 9H3v6h3l5 4Z"/>
            {volume === 0 ? <path d="m16 9 5 6m0-6-5 6"/> : <><path d="M15 8a6 6 0 0 1 0 8"/>{volume > .5 && <path d="M18 5a10 10 0 0 1 0 14"/>}</>}
          </svg>
        </button>
        <button className="album-volume-open" aria-label={t('음량 조절 열기', 'Open volume control')} aria-expanded={volumeOpen} aria-controls="album-volume-panel" onClick={() => setVolumeOpen(true)}>{t('음량', 'Volume')}</button>
        {volumeOpen && <div id="album-volume-panel" className="album-volume-panel" style={{ '--volume-fill': `${volume * 100}%` } as CSSProperties}>
          <input type="range" min="0" max="1" step=".01" value={volume} aria-label={t('음량', 'Volume')} aria-orientation="vertical" aria-valuetext={`${Math.round(volume * 100)}%`}
            onChange={event => globalPlayback.volume(Number(event.target.value))}/>
        </div>}
      </div>
      <input type="range" min="0" max={duration || 1} step=".1" value={Math.min(time, duration || 1)} disabled={!duration} data-global-audio-progress aria-label={t('재생 위치', 'Playback position')} aria-valuetext={clock(time)}
        style={{ '--seek-fill': `${duration > 0 ? Math.min(100, time / duration * 100) : 0}%` } as CSSProperties}
        onChange={event => globalPlayback.seek(Number(event.target.value))}/>
      </div>
      <span className="album-mini-time">{clock(time)} / {clock(duration)}</span><button onClick={() => globalPlayback.next()} aria-label={t('다음 트랙', 'Next track')}>→</button>
      <button onClick={() => { globalPlayback.close(); setVolumeOpen(false) }} aria-label={t('플레이어 닫기', 'Close player')}>×</button>
      {error && <p className="global-audio-error" role="status">{t(error, 'This track could not be played. Please try again.')}</p>}
    </aside>}
  </>, document.body)}</>
}
