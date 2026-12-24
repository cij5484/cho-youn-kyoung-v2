import { recitals } from '../about/recitals.ts'

// English follows what is printed on the albums and posters where they carry English:
// Cho Youn Kyoung, Haegeum Sanjo / Jeongak, Ji Young-hee Ryu, Yeongsan / Pyeongjo Hoesang, Sanjo-gil, E-UM SOUND, Joeun Music, Designdrag.
// Everything else is a translation of the Korean facts on this site and in the booklets.

export const englishWorks: Record<string, { title: string; venue?: string }> = {
  'album:ji-young-hee-ryu-haegeum-sanjo-2026': { title: 'Haegeum Sanjo – Ji Young-hee Ryu' },
  'album:yeongsan-hoesang-2026': { title: 'Haegeum Jeongak – Yeongsan Hoesang' },
  'album:pyeongjo-hoesang-2026': { title: 'Haegeum Jeongak – Pyeongjo Hoesang' },
  'album:han-beom-su-haegeum-sanjo-2020': { title: 'Haegeum Sanjo – Han Beom-su Ryu' },
  'performance:haegeum-jeongak-2026-09-22': { title: 'Unwinding, Weaving', venue: 'Yejidang Hall, Busan National Gugak Center' },
  'performance:sanjo-gil-2026-08-16': { title: 'Sanjo-gil, Two', venue: 'Goun Hall, Haeundae Cultural Center' },
  'performance:haegeum-2026-08-02': { title: 'Haegeum, Across the Ages', venue: 'Hyangsa Art Center' },
}

/** A catalogue record with its English title and venue. */
export const inEnglishRecord = <T extends { id: string }>(record: T, english: boolean): T => english ? { ...record, ...englishWorks[record.id] } : record

export interface EnglishAlbum {
  title: string; subtitle: string; note: string
  tracks: string[]; credits: { role: string; name: string }[]
}
const suite = ['Sangnyeongsan', 'Jungnyeongsan', 'Seryeongsan', 'Garakdeori', 'Sanghyeon-dodeuri', 'Hahyeon-dodeuri', 'Yeombul-dodeuri', 'Taryeong', 'Gunak']
const performers = [{ role: 'Haegeum', name: 'Cho Youn Kyoung' }, { role: 'Janggu', name: 'Lee Young-seop' }, { role: 'Producer', name: 'Cho Youn Kyoung' }]
const release = [{ role: 'Distribution', name: 'Joeun Music' }, { role: 'Design', name: 'Soul.P' }]
const recording = { role: 'Recording · Mixing · Mastering', name: 'E-UM SOUND' }

export const englishAlbums: Record<string, EnglishAlbum> = {
  'ji-young-hee-ryu-haegeum-sanjo-2026': {
    title: 'Cho Youn Kyoung Haegeum Sanjo – Ji Young-hee Ryu', subtitle: 'Ji Young-hee Ryu',
    note: 'Ji Young-hee (1909–1979) shaped this school of haegeum sanjo from the musical traditions of Gyeonggi Province. The long sanjo follows the recordings Ji left behind; the short sanjo carries the sound of the instrument today. Each is played on a different haegeum.',
    tracks: ['Jinyang', 'Jungmori', 'Jungjungmori', 'Gutgeori', 'Jajinmori', 'Short Sanjo'],
    credits: [...performers, { role: 'Recording · Mixing · Mastering', name: 'Tteolginamu' }, ...release],
  },
  'yeongsan-hoesang-2026': {
    title: 'Cho Youn Kyoung Haegeum Jeongak – Yeongsan Hoesang', subtitle: 'Yeongsan Hoesang',
    note: 'Yeongsan Hoesang is a suite of nine movements, handed down from the private music rooms of the late Joseon dynasty and usually played by an ensemble. Here the whole suite is heard on haegeum and janggu alone.',
    tracks: suite, credits: [...performers, recording, ...release],
  },
  'pyeongjo-hoesang-2026': {
    title: 'Cho Youn Kyoung Haegeum Jeongak – Pyeongjo Hoesang', subtitle: 'Pyeongjo Hoesang',
    note: 'Pyeongjo Hoesang grew out of Yeongsan Hoesang and has eight movements. With only haegeum and janggu, the line the haegeum carries inside the ensemble comes to the front.',
    tracks: suite.filter(title => title !== 'Hahyeon-dodeuri'), credits: [...performers, recording, ...release],
  },
  'han-beom-su-haegeum-sanjo-2020': {
    title: 'Cho Youn Kyoung Haegeum Sanjo – Han Beom-su Ryu', subtitle: 'Han Beom-su Ryu',
    note: 'Han Beom-su (1911–1984), a master of the daegeum and the tungso, received melodies from Kim Gyeong-seon and added many of his own to complete this sanjo. Recorded in June 2019, it is Cho Youn Kyoung’s first album.',
    tracks: ['Daseureum', 'Long Sanjo – Jinyang', 'Long Sanjo – Jungmori', 'Long Sanjo – Jungjungmori', 'Long Sanjo – Jajinmori', 'Short Sanjo'],
    credits: [{ role: 'Producer', name: 'Cho Youn Kyoung' }, recording, { role: 'Photography', name: 'Han Sang-kyun · Urbangraystudio' }, { role: 'Design', name: 'Designdrag' }],
  },
}

export const englishBiography = [
  'Cho Youn Kyoung is a player of the haegeum, Korea’s two-stringed bowed instrument, performing jeongak, sanjo and new music, and has given solo recitals since 2009.',
] as const

export const englishCareer = [
  { title: 'Present', items: [
    'Member of the instrumental ensemble, Busan National Gugak Center',
    'Certified trainee (isuja) of Jongmyo Jeryeak, the royal ancestral ritual music, National Intangible Heritage of Korea',
    'Member of the ensemble new.生 (Sae.saeng)',
  ] },
  { title: 'Education', items: [
    'Gukak National Middle School',
    'National High School of Traditional Korean Arts (then Seoul Gugak Arts High School)',
    'B.A. in Korean traditional music, College of Music, Hanyang University',
    'M.A. in Korean traditional music, Graduate School, Hanyang University',
    'Doctor of Musical Arts (D.M.A.), Hanyang University',
  ] },
  { title: 'Award', items: ['Gold Prize, Haegeum, 27th Onnara Gugak Competition'] },
  { title: 'Previously', items: [
    'Principal player of the instrumental ensemble, Busan National Gugak Center',
    'Adjunct professor, Hanyang University',
    'Lecturer, Pusan National University',
    'Adjunct professor, Busan Arts College',
    'Lecturer, Busan Arts Middle School and High School',
  ] },
] as const

const recitalTitles = [
  'Song of the Bow', 'Song of the Bow II', 'Pyeon', 'Transition — A Changing View of the Old', 'Cho Youn Kyoung’s Haegeum V',
  'Transition II — A Changing View of the Old', 'Cho Youn Kyoung’s Haegeum VII: New Music Series — Five Composers',
  'Sanjo-gil, One — Ji Young-hee Ryu Haegeum Sanjo', 'Haegeum, Across the Ages', 'Sanjo-gil, Two', 'Unwinding, Weaving',
]
export const englishRecitals = recitals.map((item, index) => ({ ...item, title: recitalTitles[index] }))

export function albumInEnglish<T extends { slug: string; title: string; subtitle: string; tracks: { title: string }[]; credits: { role: string; name: string }[] }>(album: T, english: boolean): T {
  if (!english) return album
  const { title, subtitle, tracks, credits } = englishAlbums[album.slug]
  return { ...album, title, subtitle, credits, tracks: album.tracks.map((track, index) => ({ ...track, title: tracks[index] })) }
}
