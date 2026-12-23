import assert from 'node:assert/strict'
import test from 'node:test'
import { bowing } from '../src/strings/bowing.ts'
import features from '../src/sound/assets/hanbeomsu-jungjungmori.features.json' with { type: 'json' }
import type { AudioFeatureData } from '../src/audio/features.ts'
import { bowAt, envelopeWidth, playState } from '../src/strings/response.ts'

const steps = Array.from({ length: 51 }, (_, index) => index / 50)

test('a string stays narrow at both ends and at rest', () => {
  for (const energy of steps) { assert.equal(envelopeWidth(0, energy), 0); assert.equal(envelopeWidth(1, energy), 0) }
  for (const position of steps) assert.equal(envelopeWidth(position, 0), 0)
})

test('the blur is symmetric and widest in the middle', () => {
  for (const position of steps) {
    assert.ok(Math.abs(envelopeWidth(position, .7) - envelopeWidth(1 - position, .7)) < 1e-12)
    if (position !== .5) assert.ok(envelopeWidth(position, .7) < envelopeWidth(.5, .7))
  }
})

test('louder is wider, up to a limit, and out-of-range input is safe', () => {
  for (let index = 1; index < steps.length; index++) assert.ok(envelopeWidth(.5, steps[index]) > envelopeWidth(.5, steps[index - 1]))
  assert.equal(envelopeWidth(.5, 9), envelopeWidth(.5, 1))
  assert.ok(envelopeWidth(.5, 1) <= 2)
  assert.equal(envelopeWidth(.5, -1), 0)
  assert.equal(envelopeWidth(-.2, 1), 0); assert.equal(envelopeWidth(1.2, 1), 0)
})

test('bowing runs forward inside the 18 second excerpt', () => {
  assert.ok(bowing.length > 1)
  assert.ok(bowing[0].time >= 0 && bowing[bowing.length - 1].time < 18)
  for (let index = 1; index < bowing.length; index++) assert.ok(bowing[index].time > bowing[index - 1].time)
})

test('the bow never jumps, and slows into each turn', () => {
  let last = bowAt(0).travel
  for (let time = 0; time < 18; time += 1 / 60) {
    const { travel } = bowAt(time)
    assert.ok(travel >= -1e-9 && travel <= 4 + 1e-9 && Math.abs(travel - last) < .65, `${time} ${travel} ${last}`)
    last = travel
  }
  for (const { time } of bowing.slice(1)) assert.ok(Math.abs(bowAt(time + .01).travel - bowAt(time - .01).travel) < .08, `turn at ${time}`)
  for (const time of [-1, 99, NaN]) assert.ok(Number.isFinite(bowAt(time).travel))
})

test('the strings follow the recording and fall silent outside it', () => {
  const data = features as unknown as AudioFeatureData, loud = Array.from({ length: 360 }, (_, index) => playState(data, index / 20).energy)
  assert.ok(loud.every(value => value >= 0 && value <= 1))
  assert.ok(Math.max(...loud) > .9 && Math.min(...loud.slice(4, -4)) < .45) // soft and strong notes really differ
  assert.equal(playState(data, 18.5).energy, 0); assert.equal(playState(data, -1).energy, 0); assert.equal(playState(data, NaN).energy, 0)
})
