import bowPortraitThumbnail from './assets/thumbnails/portrait-08.webp'
import monochromePortraitThumbnail from './assets/thumbnails/portrait-16.webp'
import closePortraitThumbnail from './assets/thumbnails/portrait-25.webp'
import yellowPortraitThumbnail from './assets/thumbnails/portrait-32.webp'
import violetPortraitThumbnail from './assets/thumbnails/portrait-35.webp'
import standingPortraitThumbnail from './assets/thumbnails/portrait-11.webp'
import lightHanbokPortraitThumbnail from './assets/thumbnails/portrait-14.webp'
import traditionalPortraitThumbnail from './assets/thumbnails/portrait-20.webp'
import blackHanbokPortraitThumbnail from './assets/thumbnails/portrait-31.webp'
import seatedVioletPortraitThumbnail from './assets/thumbnails/portrait-36.webp'
import backVioletPortraitThumbnail from './assets/thumbnails/portrait-39.webp'
import formalPortraitThumbnail from './assets/thumbnails/artist-portrait-960.webp'
export { default as mobilePortraitHero } from './assets/portrait-hero-mobile.webp'
import bowPortrait from './assets/portrait-08.webp'
import monochromePortrait from './assets/portrait-16.webp'
import closePortrait from './assets/portrait-25.webp'
import yellowPortrait from './assets/portrait-32.webp'
import violetPortrait from './assets/portrait-35.webp'
import standingPortrait from './assets/portrait-11.webp'
import lightHanbokPortrait from './assets/portrait-14.webp'
import traditionalPortrait from './assets/portrait-20.webp'
import blackHanbokPortrait from './assets/portrait-31.webp'
import seatedVioletPortrait from './assets/portrait-36.webp'
import backVioletPortrait from './assets/portrait-39.webp'
import formalPortrait from '../home/assets/artist-portrait-960.webp'
import { englishBiography, englishCareer, englishRecitals, englishWorks } from '../english/english.ts'
import { recitals } from './recitals.ts'
import { atmosphericCatalog } from '../works/candidates/atmospheric-catalog.ts'

// Authentic, already optimized gallery photographs from the operating site's
// src/data/profile.ts / public/assets/artist/gallery. Capture dates are unknown;
// the image order does not assert a photographic chronology.
export const portraits = [
  { src: violetPortrait, thumbnail: violetPortraitThumbnail, alt: '보라색 한복을 입고 해금을 든 조윤경', label: '해금', aspect: 1023 / 1537 },
  { src: closePortrait, thumbnail: closePortraitThumbnail, alt: '해금과 활 너머로 아래를 바라보는 조윤경의 얼굴', label: 'Portrait', aspect: 3 / 2 },
  { src: monochromePortrait, thumbnail: monochromePortraitThumbnail, alt: '한복을 입고 해금과 활을 든 조윤경의 흑백 사진', label: '해금과 활', aspect: 2 / 3 },
  { src: yellowPortrait, thumbnail: yellowPortraitThumbnail, alt: '노란 한복을 입은 조윤경의 얼굴을 가까이 담은 사진', label: 'Portrait', aspect: 3 / 2 },
  { src: bowPortrait, thumbnail: bowPortraitThumbnail, alt: '검은 의상을 입고 바닥에 앉아 활을 가로로 든 조윤경', label: '해금과 활', aspect: 2 / 3 },
  { src: formalPortrait, thumbnail: formalPortraitThumbnail, alt: '검정 정장을 입고 손을 모은 조윤경의 공식 프로필 사진', label: 'Portrait', aspect: 2 / 3 },
  { src: standingPortrait, thumbnail: standingPortraitThumbnail, alt: '검은 의상을 입고 해금과 활을 든 채 서 있는 조윤경의 측면 사진', label: '해금과 활', aspect: 1600 / 2400 },
  { src: lightHanbokPortrait, thumbnail: lightHanbokPortraitThumbnail, alt: '밝은 한복을 입고 해금을 들고 서 있는 조윤경의 전신 사진', label: '해금', aspect: 1569 / 2400 },
  { src: traditionalPortrait, thumbnail: traditionalPortraitThumbnail, alt: '연둣빛 한복을 입고 전통 머리 장식을 한 조윤경', label: 'Portrait', aspect: 1600 / 2400 },
  { src: blackHanbokPortrait, thumbnail: blackHanbokPortraitThumbnail, alt: '검은 한복을 입고 붉은 띠를 두른 조윤경', label: 'Portrait', aspect: 1591 / 2400 },
  { src: seatedVioletPortrait, thumbnail: seatedVioletPortraitThumbnail, alt: '보라색 한복을 입고 앉아 해금과 활을 든 조윤경의 전신 사진', label: '해금과 활', aspect: 1024 / 1536 },
  { src: backVioletPortrait, thumbnail: backVioletPortraitThumbnail, alt: '보라색 한복을 입고 해금과 함께 뒷모습을 보이는 조윤경의 전신 사진', label: '해금', aspect: 1023 / 1537 },
] as const

// Facts: legacy src/data/profile.ts; current role and former principal role:
// docs/redesign/10-ABOUT-MEDIA-CONTACT.md, user-confirmed 2026-09-08.
export const biography = [
  '정악과 산조, 해금 창작곡을 연주한다. 2009년부터 독주회를 이어 오고 있다.',
] as const

export const careerGroups = [
  { title: '현재', items: [
    '국립부산국악원 기악단 단원',
    '국가무형유산 종묘제례악 이수자',
    '우리음악앙상블 새.생(new.生) 동인',
  ] },
  { title: '학력', items: [
    '국립국악학교 졸업',
    '서울국악예술고등학교 졸업 (현 국립전통예술고등학교)',
    '한양대학교 음악대학 국악과 졸업',
    '한양대학교 대학원 국악학과 졸업',
    '한양대학교 음악학박사(D.M.A.)',
  ] },
  { title: '수상', items: [
    '제27회 온나라국악경연대회 해금 부문 금상',
  ] },
  { title: '주요 경력', items: [
    '前 국립부산국악원 기악단 수석',
    '前 한양대학교 겸임교수',
    '前 부산대학교 강사',
    '前 부산예술대학교 겸임교수',
    '前 부산예술중·고등학교 강사',
  ] },
] as const

export { recitals }

export const discography = atmosphericCatalog.filter(record => record.type === 'album').map(record => ({
  year: String(record.year), title: record.title.replace(/^조윤경\s+/, ''), href: `/album/${record.id.slice('album:'.length)}/`,
}))


const englishAlts = [
  'Cho Youn Kyoung in a violet hanbok, holding a haegeum', 'Close portrait, looking down past the haegeum and bow',
  'Black and white portrait in hanbok with haegeum and bow', 'Close portrait in a yellow hanbok',
  'Seated on the floor in black, the bow held level', 'Official portrait in a black suit, hands folded',
  'Standing in black with haegeum and bow, seen from the side', 'Full-length portrait in a pale hanbok with a haegeum',
  'In a light green hanbok with a traditional headpiece', 'In a black hanbok with a red sash',
  'Seated in a violet hanbok with haegeum and bow', 'In a violet hanbok with a haegeum, seen from behind',
]
export const aboutText = (english: boolean) => ({
  portraits: english ? portraits.map((item, index) => ({ ...item, alt: englishAlts[index] })) : portraits,
  biography: english ? englishBiography : biography, careerGroups: english ? englishCareer : careerGroups,
  recitals: english ? englishRecitals : recitals,
  discography: english ? discography.map(item => ({ ...item, title: englishWorks[`album:${item.href.split('/')[2]}`].title })) : discography,
})
