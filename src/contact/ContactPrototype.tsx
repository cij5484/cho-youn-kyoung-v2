import { useEffect, useRef, useState } from 'react'
import { MoonWater } from '../moon-water/MoonWater.tsx'
import './contact.css'
import { useText } from '../english/use-english.ts'

const email = 'cykguri@naver.com'

export default function ContactPrototype() {
  const t = useText()
  const emailLink = useRef<HTMLAnchorElement>(null)
  const alive = useRef(false)
  const reset = useRef<number | undefined>(undefined)
  const [copy, setCopy] = useState<'idle' | 'pending' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.clearTimeout(reset.current)
    }
  }, [])

  const copyEmail = async () => {
    window.clearTimeout(reset.current)
    setCopy('pending')
    try {
      await navigator.clipboard.writeText(email)
      if (!alive.current) return
      setCopy('copied')
      reset.current = window.setTimeout(() => setCopy('idle'), 2000)
    } catch {
      if (!alive.current) return
      setCopy('failed')
      const range = document.createRange()
      range.selectNodeContents(emailLink.current!)
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(range)
      emailLink.current?.focus({ preventScroll: true })
    }
  }

  return <article className="contact-page" aria-labelledby="contact-title">
    <MoonWater/>
    <header className="contact-heading">
      <h1 id="contact-title">{t('공연 · 협업 문의', 'Performances · Collaborations')}</h1>
    </header>

    <section className="contact-details" aria-label={t('연락처', 'Contact details')}>
      <address><a ref={emailLink} className="contact-email" href={`mailto:${email}`}>{email}</a></address>
      <div className="contact-actions">
        <button type="button" onClick={() => void copyEmail()} disabled={copy === 'pending'} aria-busy={copy === 'pending'}>
          {copy === 'copied' ? t('복사 완료', 'Copied') : copy === 'pending' ? t('복사 중', 'Copying') : t('이메일 복사', 'Copy email')}
        </button>
      </div>
      <p className="contact-copy-status" role="status" aria-live="polite">
        {copy === 'copied' ? t('이메일 주소를 복사했습니다.', 'Email address copied.') : copy === 'failed' ? t('복사할 수 없습니다. 선택된 이메일 주소를 직접 복사해 주세요.', 'Copying is not available. Please copy the selected address yourself.') : '\u00a0'}
      </p>
    </section>

    <footer className="contact-footer">
      <a href="https://www.instagram.com/cho.younkyoung/" target="_blank" rel="noopener noreferrer" aria-label={t('Instagram — 새 창', 'Instagram — new window')}>INSTAGRAM</a>
    </footer>
  </article>
}
