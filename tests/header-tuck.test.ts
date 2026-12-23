import assert from 'node:assert/strict'
import test from 'node:test'
import { isPastEvent } from '../src/content/event-day.ts'
import { createHeaderTuck } from '../src/navigation/header-tuck.ts'

test('header hides on deliberate downward reading and returns on upward intent or at the top', () => {
  const track = createHeaderTuck()
  assert.equal(track(60), false)
  assert.equal(track(200), true)
  assert.equal(track(190), true, 'scene snapping jitter must not flicker the header')
  assert.equal(track(170), false)
  assert.equal(track(180), false)
  assert.equal(track(400), true)
  assert.equal(track(0), false)
})
test('a recital stays current through its own Korean day', () => {
  assert.equal(isPastEvent('2026-09-22', new Date('2026-09-22T14:59:00Z')), false)
  assert.equal(isPastEvent('2026-09-22', new Date('2026-09-22T15:00:00Z')), true)
})
