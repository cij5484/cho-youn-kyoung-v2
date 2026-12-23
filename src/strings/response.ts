import { sampleAudioFeatures, type AudioFeatureData } from '../audio/features.ts'
import { bowing } from './bowing.ts'

/** Widest blur of a loud bowed string, in string diameters. */
const limit = 1.1
const unit = (value: number) => value > 0 ? Math.min(1, value) : 0

/** Extra width of a sounding string, in its own diameters, at a position (0..1) between its two fixed ends. */
export function envelopeWidth(position: number, energy: number): number {
  const place = unit(position)
  // A bowed string's kink runs along a parabola; that parabola is the outline the eye sees.
  return limit * unit(energy) ** .8 * 4 * place * (1 - place)
}

/** Hair used by one stroke, in scene units (the inner string is .6 wide). Strokes alternate, so equal lengths join without a jump. */
const STROKE = 4
/** The bow at a moment of the excerpt. It slows down into every turn instead of bouncing off it. */
export function bowAt(seconds: number) {
  const index = Math.max(0, bowing.filter(stroke => stroke.time <= seconds).length - 1), { time, string, direction } = bowing[index]
  const part = unit((seconds - time) / ((bowing[index + 1]?.time ?? 18) - time)), done = part - .8 * Math.sin(2 * Math.PI * part) / (2 * Math.PI)
  return { string, direction, travel: STROKE * (direction > 0 ? done : 1 - done) }
}

/** Everything the strings do at one moment of the recording. Depends on the moment alone, so seeking and replaying cannot drift. */
export function playState(features: AudioFeatureData, seconds: number) {
  const { energy, phrase } = sampleAudioFeatures(features, seconds), { string, direction, travel } = bowAt(seconds)
  // The stored loudness mostly lies between .4 and .95; the power keeps soft notes slim beside strong ones.
  return { light: 1, energy: energy ** 2.2, phrase, played: string, pull: direction, bowTravel: travel }
}
