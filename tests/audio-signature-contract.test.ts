import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const renderer = readFileSync(new URL('../src/audio/AudioSignature.tsx', import.meta.url), 'utf8')
const compact = renderer.replace(/\s+/g, ' ')

test('audio signature has no pitch-to-position dependency', () => {
  assert.doesNotMatch(renderer, /pitchMidi|pitchConfidence|pitchHeight|pitchWeight|pitchInfluence/)
  assert.doesNotMatch(renderer, /freePoint/)
  assert.ok(compact.includes('y: .5 - Math.cos(sweep) * .2 * bowPreset.verticalRange * bowRange,'))
})

test('authored energy damping, player bounds and continuous handoff remain intact', () => {
  assert.ok(compact.includes('const bowPreset = tuningPresets.HOME_SIGNATURE'))
  assert.ok(compact.includes('bowSweep += travel'))
  assert.ok(compact.includes('bowPhrase += travel * (bowPreset.horizontalActivity + .04 * response.haegeum)'))
  assert.ok(compact.includes('orbit.advance(dt * 1.5, false)'))
  assert.doesNotMatch(renderer, /snapshot\(\)\.playing/)
  assert.ok(compact.includes('Math.cos(beatPhase * 3) * interactionTuning.janggu.radius * (width <= 600 ? 2 : 1)'))
  assert.ok(compact.includes('Math.sin(beatPhase * 3) * interactionTuning.janggu.depth'))
  assert.ok(compact.includes('signal.janggu * interactionTuning.janggu.jumpHeight) / (halfHeight * 3)'))
  assert.ok(compact.includes('Math.tanh(verticalBias + (projected.y - .5) * verticalRange + vibration) * halfHeight'))
  assert.ok(compact.includes('cy + (projectedY - cy) * (width <= 600 ? .28 : 1)'))
  assert.doesNotMatch(renderer, /projectedY < cy|box.height \/ 2 - 20/)
  assert.ok(compact.includes('point[position] = target[position] + target[velocity] * dt + (delta + step) * decay'))
  assert.ok(compact.includes("if (!points || mode === 'page') { copy(page); shown = 1 }"))
  assert.ok(compact.includes("mode === 'return' && page ? page : playerTargets(now, dt)"))
  assert.match(renderer, /signatureAudioHandoff\.setActive\(false\); mode = 'tail'/)
})

test('a page without its own pair keeps both points inside the player bar', () => {
  // The page alone decides: no invented starting position outside the bar.
  assert.match(renderer, /page = signatureAudioHandoff\.getPagePair\(\)/)
  assert.doesNotMatch(renderer, /ambient\(|getPagePair\([^)]/)
  assert.ok(compact.includes("else if (!page && mode !== 'docked') { copy(playerTargets(now, 0)); shown = 0 signatureAudioHandoff.setActive(true); mode = 'docked' }"))
  // Stop fades in place, a quick restart resumes there, and a pair lost mid-flight ends at once.
  assert.ok(compact.includes("else if (!page && mode === 'docked') mode = 'leave'"))
  assert.ok(compact.includes("if (mode === 'leave') mode = 'docked'"))
  assert.ok(compact.includes("else if (!page && mode !== 'leave') release()"))
  assert.ok(compact.includes("if (mode === 'leave' && (!playerBox || shown <= 0)) release()"))
  // Letting go gives HOME its own points back, and the fade really runs down.
  assert.ok(compact.includes("function release() { signatureAudioHandoff.setActive(false); mode = 'page'; points = null"))
  assert.ok(compact.includes("shown = Math.max(0, Math.min(1, shown + (mode === 'leave' ? -dt : dt) / .25))"))
  // Both in-bar states are clipped to the bar and share the fade.
  assert.ok(compact.includes("if ((mode === 'docked' || mode === 'leave') && playerBox) {"))
  assert.ok(compact.includes('context.rect(playerBox.left + 3, playerBox.top + 3, playerBox.width - 6, playerBox.height - 6); context.clip()'))
  assert.match(renderer, /globalAlpha = .*\* shown\n/)
})
