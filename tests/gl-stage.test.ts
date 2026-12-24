import assert from 'node:assert/strict'
import test from 'node:test'
import { createRatioStepper } from '../src/gl/stage.ts'

const run = (step: (ms: number) => number, ms: number, frames: number) => { let ratio = 0; for (let i = 0; i < frames; i++) ratio = step(ms); return ratio }

test('sharpness starts at 1, climbs only while frames are calm and never passes the screen or 1.5', () => {
  const step = createRatioStepper(3)
  assert.equal(step(16.7), 1)
  assert.equal(run(step, 16.7, 1000), 1.5)
  assert.equal(run(createRatioStepper(1), 8.3, 1000), 1)
  assert.equal(run(createRatioStepper(1.25), 8.3, 1000), 1.25)
})

test('slow frames lower it to .75 at most, and two falls end climbing for the visit', () => {
  const step = createRatioStepper(2)
  assert.equal(run(step, 16.7, 1000), 1.5)
  assert.equal(run(step, 40, 30), 1.25)
  assert.equal(run(step, 16.7, 1000), 1.5, 'one fall may be a passing stall')
  assert.equal(run(step, 40, 30), 1.25)
  assert.equal(run(step, 8.3, 1000), 1.25)
  assert.equal(run(step, 200, 1000), .75)
})

test('a single long gap does not lower it', () => {
  const step = createRatioStepper(1)
  run(step, 16.7, 20); step(400)
  assert.equal(run(step, 16.7, 40), 1)
})

test('a scene that flares up now and then climbs again only after a long calm', () => {
  const step = createRatioStepper(1, 46)
  assert.equal(run(step, 40, 30), .75)
  assert.equal(run(step, 16.7, 1200), .75)
  assert.equal(run(step, 16.7, 300), 1)
})
