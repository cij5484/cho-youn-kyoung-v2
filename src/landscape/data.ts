/** Made by scripts/audio/pack-landscape.mjs. The four channels are base64, one byte per fifth of a second. */
export interface PackedTrack {
  trackId: string; sourceSha256: string; duration: number
  /** Mean seconds from one clear note to the next. */
  pulse: number
  energy: string; onsets: string; flux: string; phrase: string
}
export interface PackedAlbum { version: 'landscape/1'; hz: 5; tracks: PackedTrack[] }

const files: Record<string, () => Promise<{ default: unknown }>> = {
  'han-beom-su-haegeum-sanjo-2020': () => import('./data/hanbeomsu.json'),
  'ji-young-hee-ryu-haegeum-sanjo-2026': () => import('./data/jiyounghee.json'),
  'pyeongjo-hoesang-2026': () => import('./data/pyeongjo.json'),
  'yeongsan-hoesang-2026': () => import('./data/yeongsan.json'),
}

/** null when the album has no landscape; a failed download rejects. */
export async function loadLandscape(slug: string): Promise<PackedAlbum | null> {
  return Object.hasOwn(files, slug) ? (await files[slug]()).default as PackedAlbum : null
}
