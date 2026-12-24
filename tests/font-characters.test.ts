import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import test from 'node:test'

test('the font files hold every character the site writes', () => {
  const held = new Set(readFileSync('src/fonts/characters.txt', 'utf8')), missing = new Set<string>()
  for (const file of globSync('src/**/*.{ts,tsx,css,json}')) for (const character of readFileSync(file, 'utf8')) {
    if (character.codePointAt(0)! > 31 && !held.has(character)) missing.add(character)
  }
  assert.equal([...missing].join(''), '', 'Run scripts/subset-fonts.py')
})
