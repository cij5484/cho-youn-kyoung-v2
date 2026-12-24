import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atmosphericCatalog } from '../src/works/candidates/atmospheric-catalog.ts'
import { englishAlbums, englishBiography, englishCareer, englishRecitals, englishWorks } from '../src/english/english.ts'
import { inEnglish, koreanPath } from '../src/english/paths.ts'
import { recitals } from '../src/about/recitals.ts'

test('every catalogue record and recital has its English', () => {
  assert.deepEqual(Object.keys(englishWorks).sort(), atmosphericCatalog.map(record => record.id).sort())
  for (const record of atmosphericCatalog) assert.equal(Boolean(englishWorks[record.id].venue), Boolean(record.venue), record.id)
  assert.deepEqual(Object.keys(englishAlbums).map(slug => `album:${slug}`).sort(), atmosphericCatalog.filter(record => record.type === 'album').map(record => record.id).sort())
  assert.deepEqual(Object.values(englishAlbums).map(album => album.tracks.length), [6, 9, 8, 6])
  assert.equal(englishRecitals.length, recitals.length)
  assert.ok(englishRecitals.every(item => item.title))
  assert.doesNotMatch(JSON.stringify([englishWorks, englishAlbums, englishBiography, englishCareer, englishRecitals]), /[가-힣]/)
})

test('only written pages take the English path, and it comes off again', () => {
  for (const [path, english] of [['/', '/en/'], ['/about/', '/en/about/'], ['/works/#works-compact-archive', '/en/works/#works-compact-archive'], ['/works?type=albums', '/en/works?type=albums'],
    ['/album/yeongsan-hoesang-2026/', '/en/album/yeongsan-hoesang-2026/'], ['/media/', '/media/'], ['/performance/sanjo-gil-2026-08-16/', '/performance/sanjo-gil-2026-08-16/']]) {
    assert.equal(inEnglish(path, true), english); assert.equal(inEnglish(path, false), path); assert.equal(koreanPath(english), path)
  }
  assert.equal(koreanPath('/en'), '/'); assert.equal(koreanPath('/english'), '/english')
})
