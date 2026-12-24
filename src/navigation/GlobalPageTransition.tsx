import { useEffect, useEffectEvent, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { mountPageTransition } from './page-transition.ts'
import './page-transition.css'
import { useText } from '../english/use-english.ts'

export function GlobalPageTransition() {
  const t = useText(), location = useLocation(), navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  const controller = useRef<ReturnType<typeof mountPageTransition> | null>(null)
  const go = useEffectEvent((path: string) => navigate(path))
  const current = useEffectEvent(() => location.pathname)
  useEffect(() => {
    if (import.meta.env.MODE !== 'development-preview' && import.meta.env.MODE !== 'public-site' && (!import.meta.env.DEV || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname))) return
    controller.current = mountPageTransition(dialog.current!, go, current)
    return () => { controller.current?.destroy(); controller.current = null }
  }, [])
  useEffect(() => { controller.current?.arrived() }, [location.key])
  return <dialog ref={dialog} className="global-page-transition" aria-label={t('페이지 이동', 'Changing page')} data-phase="idle">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path data-transition-path/>
    </svg>
  </dialog>
}
