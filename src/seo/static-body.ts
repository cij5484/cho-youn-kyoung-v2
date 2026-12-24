import { aboutText, biography, careerGroups, recitals } from '../about/about-data.ts'
import { albumInEnglish, englishAlbums, englishWorks } from '../english/english.ts'
import { albums } from '../album-detail/album-data.ts'
import media from '../media/media-records.json'
import { performances } from '../performance-detail/performance-data.ts'
import { escapeHtml as e, publicPage } from './metadata.ts'

// Same public facts the rendered pages show, for readers that never run JavaScript
// (search and link-preview robots, a failed script). React replaces it on first render.
const list = (items: readonly string[], tag = 'ul') => items.length ? `<${tag}>${items.map(item => `<li>${item}</li>`).join('')}</${tag}>` : ''
const text = (paragraphs: readonly string[] = []) => paragraphs.map(item => `<p>${e(item)}</p>`).join('')
const section = (title: string, body: string) => body && `<section><h2>${e(title)}</h2>${body}</section>`

function englishBody(path: string, base: string) {
  const link = (to: string, label: string, lang = 'en/') => `<a href="${e(`${base}immersive/${lang}${to}`)}">${e(label)}</a>`
  const { biography, careerGroups, recitals } = aboutText(true), route = path.replace('/immersive/en/', ''), slug = route.split('/')[1]
  const albumList = () => section('Albums', list(albums.map(item => `${link(`album/${item.slug}/`, englishAlbums[item.slug].title)} (${item.year})`)))
  let title = 'Cho Youn Kyoung — Haegeum', body: string
  if (route === '') body = text(biography) + section(careerGroups[0].title, list(careerGroups[0].items.map(e))) + albumList()
  else if (route === 'works/') {
    title = 'Albums and performances'
    body = albumList() + section('Performances', list(performances.map(item => {
      const work = englishWorks[`performance:${item.slug}`]
      return `${link(`performance/${item.slug}/`, work.title, '')} (in Korean) — ${e(`${item.date}, ${work.venue}`)}`
    })))
  } else if (route === 'about/') {
    title = 'Cho Youn Kyoung'
    body = text(biography) + careerGroups.map(group => section(group.title, list(group.items.map(e)))).join('') + section('Recitals', list(recitals.map(item => e(`${item.year} ${item.title}`)))) + albumList()
  } else if (route === 'contact/') {
    title = 'Performances · Collaborations'
    body = '<p><a href="mailto:cykguri@naver.com">cykguri@naver.com</a></p><p><a href="https://www.instagram.com/cho.younkyoung/">Instagram</a></p>'
  } else {
    const item = albumInEnglish(albums.find(album => album.slug === slug)!, true)
    title = item.title
    body = text([englishAlbums[slug].note]) + section('Tracks', list(item.tracks.map(track => e([track.title, track.printedDuration].filter(Boolean).join(' '))), 'ol'))
      + section('Credits', list(item.credits.map(credit => e(`${credit.role}: ${credit.name}`))))
  }
  const nav = list([link('', 'Home'), link('works/', 'Works'), link('about/', 'About'), link('contact/', 'Contact'), link(route, '한국어', '')])
  return `<div class="static-body"><h1>${e(title)}</h1>${body}<nav aria-label="Main menu">${nav}</nav></div>`
}

export function staticBody(path: string, base: string) {
  const page = publicPage(path)
  if (!page) return ''
  if (page.lang === 'en') return englishBody(page.path, base)
  const link = (to: string, label: string) => `<a href="${e(`${base}immersive${to}`)}">${e(label)}</a>`
  const albumList = () => section('음반', list(albums.map(item => `${link(`/album/${item.slug}/`, item.title)} (${item.year})`)))
  const performanceList = () => section('공연', list(performances.map(item => `${link(`/performance/${item.slug}/`, item.title)} — ${e(`${item.subtitle}, ${item.date}, ${item.venue}`)}`)))
  const route = page.path.replace(/^\/immersive/, '') || '/', slug = route.split('/')[2]
  let title = '조윤경 — 해금 연주자', body = ''

  if (route === '/') body = text(biography) + section(careerGroups[0].title, list(careerGroups[0].items.map(e))) + albumList() + performanceList()
  else if (route === '/works/') { title = '작품 — 음반과 공연'; body = albumList() + performanceList() }
  else if (route === '/about/') {
    title = '해금 연주자 조윤경 소개'
    body = text(biography) + careerGroups.map(group => section(group.title, list(group.items.map(e)))).join('')
      + section('독주회', list(recitals.map(item => `${item.year} ${'href' in item ? link(item.href, item.title) : e(item.title)}`))) + albumList()
  } else if (route === '/media/') {
    title = '영상과 언론 보도'
    body = section('영상', list(media.videos.map(item => `<a href="https://www.youtube.com/watch?v=${e(item.youtubeId)}">${e(item.title)}</a> — ${e(item.description)}`)))
      + section('언론 보도', list(media.press.map(item => `<a href="${e(item.url)}">${e(item.title)}</a> — ${e(`${item.outlet}, ${item.publishedDate}`)}`)))
  } else if (route === '/contact/') {
    title = '공연 · 협업 문의'
    body = text([page.description]) + `<p><a href="https://www.instagram.com/cho.younkyoung/">Instagram</a></p>`
  } else if (route.startsWith('/album/')) {
    const item = albums.find(album => album.slug === slug)!
    title = item.title
    body = text([item.summary])
      + section('수록곡', list(item.tracks.map(track => e([track.title, track.printedDuration].filter(Boolean).join(' '))), 'ol'))
      + section('만든 사람들', list(item.credits.map(credit => e(`${credit.role}: ${credit.name}`))))
  } else if (route.startsWith('/performance/')) {
    const item = performances.find(performance => performance.slug === slug)!
    title = item.title
    body = text([item.subtitle, `${item.date} ${item.time}, ${item.venue}${item.address ? ` (${item.address})` : ''}`])
      + section('곡목', list((item.program ?? []).map(work => e([work.title, work.subtitle, work.instrumentation].filter(Boolean).join(' — ')))))
      + section('출연', list((item.performers ?? []).map(person => e(`${person.name} (${person.role})`))))
      + section('글', text(item.artistNote ?? item.fullIntroduction))
  }
  const nav = list([link('/', '홈'), link('/works/', '작품'), link('/about/', '소개'), link('/media/', '영상·보도'), link('/contact/', '문의')])
  return `<div class="static-body"><h1>${e(title)}</h1>${body}<nav aria-label="주요 메뉴">${nav}</nav></div>`
}

/** Hidden while the app starts, so nobody sees a flash; it appears only if scripts never take over. */
export const staticBodyStyle = '<style>.static-body{max-width:42rem;margin:0 auto;padding:4rem 1.25rem;font:1rem/1.8 sans-serif;color:#171715;visibility:hidden;animation:static-body 0s 8s forwards}@keyframes static-body{to{visibility:visible}}</style><noscript><style>.static-body{visibility:visible;animation:none}</style></noscript>'
