/** One kind of thing that stands along the scroll, far or near. World units: a sheet of paper is 118 wide and shows about 80 in height. */
export interface Layer {
  /** Painted parts it takes in turn, by their names in assets/parts.json. */
  parts: string[]
  /** Depth: -172 is the horizon, -14 the line, 10 the near bank. */
  z: number
  /** Height when it is quiet and when it is loud. */
  high: [number, number]
  /** Least distance from one to the next. */
  gap: number
  /** Seconds of music one swell takes in: long for what is far, short for what is near. */
  slow: number
  hears?: 'phrase' | 'energy' | 'onsets'
  /** Swells quieter than this leave the paper empty. */
  least?: number
  /** Something must stand between these two shares of the first sheet. */
  opens?: [number, number]
  /** How often a lower one stands beside it. */
  crowd?: number
  deep?: number; ink?: number; lift?: number
  /** How far the wind moves it; below zero it hangs from its crown. */
  sway?: number
  /** Painted for one direction only: never mirrored. */
  faces?: true
  /** Laid end to end along the whole piece, as this share of its width. */
  row?: number
  wave?: true
}
export interface Scene {
  layers: Layer[]
  mist?: { z: number; high: number; gap: number; ink?: number; lift?: number }[]
  /** Stays under the bow while the land goes by. */
  rides?: { part: string; high: number }
  /** low: on a phone the flock crosses under the mountains instead, no higher than this. */
  flies?: { part: string; count: number; high: number; z: number; lift: number; low?: number }
  /** px on a tall screen; phase 1 is lit from the right, -1 from the left. It crosses the sky once in the piece. */
  moon?: { size: number; phase?: 1 | -1 }
  /** Grey wash of the sky, strokes on the water, rain: 0 to 1. */
  sky?: number; water?: number; rain?: number
  /** Petals, leaves, or snow (ink below zero): px, speed, ink. */
  flakes?: [number, number, number]
  wind?: number
  /** How high loudness lifts the ink line. On water it stays low. */
  line?: number
}

const horizon = (parts: string[], high: [number, number] = [12, 20], more: Partial<Layer> = {}): Layer => ({ parts, z: -170, high, gap: 66, slow: 9, hears: 'phrase', least: .2, opens: [.2, .6], ...more })
const mountains = (parts: string[], high: [number, number], more: Partial<Layer> = {}): Layer => ({ parts, z: -120, high, gap: 50, slow: 5, opens: [.42, .72], deep: 10, ...more })
const middle = (parts: string[], high: [number, number], more: Partial<Layer> = {}): Layer => ({ parts, z: -72, high, gap: 44, slow: 3.4, deep: 12, ...more })
const near = (parts: string[], high: [number, number], more: Partial<Layer> = {}): Layer => ({ parts, z: -26, high, gap: 64, slow: 2.4, deep: 6, ...more })

/**
 * One picture for each piece.
 * Sanjo looks at real places and people the way Jeong Seon and Kim Hong-do painted them; the nine pieces of 영산회상 follow the nine bends of 고산구곡, the eight of 평조회상 the eight views of 소상팔경.
 */
export const scenes: Record<string, Scene> = {
  // 지영희류: a ferry over the wide river, the pine pass, orioles in the willow, dancing cranes, the waterfall, the Diamond Mountains
  'album:jiyounghee:01_jinyang': {
    layers: [horizon(['far-noble', 'far-rolling']), mountains(['ridge-a', 'ridge-b', 'hill-a'], [15, 25], { gap: 74, slow: 7 }), middle(['pines-c', 'houses', 'shore'], [5, 9], { gap: 52, crowd: .3 }), near(['reeds-a', 'sand', 'reeds-b'], [7, 11], { z: 6, gap: 88, sway: .05, least: .45 })],
    mist: [{ z: -96, high: 11, gap: 58 }], rides: { part: 'ferry', high: 7 }, water: 1, line: 1.4, wind: .5,
  },
  'album:jiyounghee:02_jungmori': {
    layers: [horizon(['far-noble', 'far-rolling'], [15, 22]), mountains(['hill-b', 'hill-a', 'ridge-a'], [22, 34], { gap: 64 }), middle(['pines-a', 'pines-b', 'pines-c'], [13, 19], { gap: 34 }), near(['rider', 'pavilion', 'walker'], [6, 7], { z: -20, gap: 74, faces: true, opens: [.3, .5] }), near(['pine'], [36, 44], { gap: 128, least: .5 }), near(['sand', 'reeds-a'], [6, 9], { z: 8, gap: 104, sway: .03 })],
    mist: [{ z: -92, high: 12, gap: 54 }], wind: .4, line: 4,
  },
  'album:jiyounghee:03_jungjungmori': {
    layers: [horizon(['far-rolling', 'far-flat']), mountains(['ridge-b', 'ridge-a'], [12, 19], { gap: 84 }), middle(['shore', 'houses', 'reeds-b'], [5, 8]), near(['willow'], [38, 46], { gap: 58, sway: -.045, opens: [.32, .55] }), near(['sand', 'reeds-a'], [5, 9], { z: 8, gap: 70, sway: .05 })],
    flies: { part: 'bird', count: 2, high: 2.6, z: -40, lift: 22 }, water: .6, line: 2.4, wind: 1,
  },
  'album:jiyounghee:04_gutgeori': {
    layers: [horizon(['far-rolling', 'far-noble']), mountains(['hill-b', 'ridge-a'], [16, 24], { gap: 70 }), middle(['pines-a', 'pines-c'], [12, 18], { gap: 50, opens: [.55, .85] }), near(['crane-a', 'crane-b'], [8, 9], { z: -30, gap: 46, opens: [.3, .5] }), near(['reeds-b', 'reeds-a'], [8, 13], { z: 2, gap: 44, sway: .07 })],
    mist: [{ z: -90, high: 10, gap: 60 }], flies: { part: 'crane', count: 3, high: 8, z: -62, lift: 30, low: 8 }, water: .5, line: 2.4, wind: 1,
  },
  'album:jiyounghee:05_jajinmori': {
    layers: [horizon(['far-noble'], [15, 21]), mountains(['falls'], [48, 58], { z: -62, gap: 104, faces: true, opens: [.36, .6] }), middle(['hill-a', 'cliff'], [22, 32], { z: -88, gap: 70 }), near(['boulders', 'ledge', 'boulders'], [8, 15], { z: -16, gap: 44 }), near(['reeds-a'], [8, 11], { z: 8, gap: 96, sway: .06, opens: [.3, .7] })],
    mist: [{ z: -56, high: 10, gap: 46 }], line: 5, wind: .7,
  },
  'album:jiyounghee:06_short-sanjo': {
    layers: [horizon(['far-noble', 'far-rolling'], [14, 21], { gap: 80 }), mountains(['peak-a', 'dome', 'peak-b'], [34, 48], { z: -92, gap: 66 }), middle(['hill-a', 'ridge-b'], [12, 18], { z: -76, gap: 66 }), near(['pines-c', 'pines-a', 'ledge'], [8, 13], { z: -40, gap: 58 }), near(['boulders', 'reeds-b'], [8, 11], { z: 4, gap: 104, sway: .02, opens: [.25, .7] })],
    mist: [{ z: -84, high: 13, gap: 44 }, { z: -56, high: 9, gap: 56 }], line: 5, wind: .4,
  },

  // 한범수류: an angler before the first sound, Inwang after rain, the cliff over the White Horse River, plum blossom, the pillars in the sea, a grove under the moon
  'album:hanbeomsu:01_daseureum': {
    layers: [horizon(['far-noble'], [17, 24]), mountains(['ridge-a'], [11, 16], { gap: 90 }), near(['reeds-b'], [7, 10], { z: 4, gap: 90, sway: .05, least: .5 })],
    mist: [{ z: -110, high: 12, gap: 46 }], rides: { part: 'angler', high: 6 }, water: 0.35, line: .8, wind: .3,
  },
  'album:hanbeomsu:02_long-sanjo_jinyang': {
    layers: [horizon(['far-noble', 'far-rolling']), mountains(['dome', 'hill-a'], [34, 46], { z: -98, gap: 88, slow: 7 }), middle(['pines-c', 'hill-c', 'pines-a'], [9, 15], { crowd: .5 }), near(['houses', 'pines-b'], [6, 9], { z: -40, gap: 84 }), near(['rocks', 'reeds-b'], [7, 9], { z: 4, gap: 104, sway: .02, opens: [.25, .7] })],
    mist: [{ z: -90, high: 14, gap: 36 }, { z: -58, high: 9, gap: 46 }], line: 4, wind: .4,
  },
  'album:hanbeomsu:03_long-sanjo_jungmori': {
    layers: [horizon(['far-rolling', 'far-noble']), mountains(['ridge-b', 'hill-a'], [14, 22], { gap: 76 }), middle(['tower', 'cliff'], [32, 42], { z: -66, gap: 92, opens: [.45, .7] }), middle(['shore', 'pines-c'], [6, 9], { z: -52, gap: 60 }), near(['rocks', 'reeds-a'], [6, 9], { z: 6, gap: 84, sway: .04 })],
    mist: [{ z: -92, high: 11, gap: 60 }], rides: { part: 'sail', high: 11 }, water: 1, line: 1.4, wind: .6,
  },
  'album:hanbeomsu:04_long-sanjo_jungjungmori': {
    layers: [horizon(['far-rolling', 'far-noble']), mountains(['hill-b', 'ridge-a'], [13, 20], { gap: 80 }), middle(['shore', 'houses'], [6, 8], { z: -58, gap: 70 }), near(['plum', 'plum-young'], [30, 38], { gap: 48, opens: [.36, .6] }), near(['rocks'], [6, 8], { z: 4, gap: 110 })],
    mist: [{ z: -90, high: 10, gap: 58 }], flakes: [3.4, .16, .2], line: 3, wind: .8,
  },
  'album:hanbeomsu:05_long-sanjo_jajinmori': {
    layers: [middle(['pillars-a', 'pillars-b', 'pillars-c'], [24, 44], { z: -84, gap: 46, opens: [.4, .66], crowd: .5 }), middle(['waves-b'], [4, 7], { z: -66, row: .84, gap: 1, wave: true, ink: .7 }), near(['waves-a'], [5, 9], { z: -42, row: .84, gap: 1, wave: true, ink: .85 }), near(['waves-a', 'waves-b'], [6, 11], { z: -4, row: .9, gap: 1, wave: true })],
    flies: { part: 'bird', count: 5, high: 2.4, z: -70, lift: 34 }, line: 3.4, wind: 1,
  },
  'album:hanbeomsu:06_short-sanjo': {
    layers: [horizon(['far-rolling', 'far-noble']), mountains(['hill-a', 'ridge-b', 'hill-b'], [15, 25], { gap: 72, ink: .8 }), middle(['grove-a', 'grove-b'], [22, 31], { z: -52, gap: 46, opens: [.42, .66] }), near(['rocks', 'boulders'], [5, 8], { z: -16, gap: 72 })],
    mist: [{ z: -84, high: 11, gap: 52 }], moon: { size: 64 }, line: 3, wind: .5,
  },

  // 영산회상, the nine bends: the hat rock in the first sun, blossom on the water, the green screen, the pine cliff at dusk, the study by the water, the angler, maples, the rapids in the moonlight, rocks under snow
  'album:yeongsan:01_sangryeongsan': {
    layers: [horizon(['far-noble', 'far-rolling'], [14, 21]), mountains(['hill-a', 'ridge-a', 'hill-c'], [17, 27], { gap: 82, slow: 8 }), middle(['hat'], [20, 25], { z: -58, gap: 130, opens: [.5, .72] }), middle(['pines-c', 'shore'], [5, 8], { z: -50, gap: 74 })],
    mist: [{ z: -100, high: 14, gap: 38 }, { z: -64, high: 9, gap: 50 }], moon: { size: 62 }, water: .4, line: 2, wind: .3,
  },
  'album:yeongsan:02_jungnyeongsan': {
    layers: [horizon(['far-rolling', 'far-flat']), mountains(['ridge-b', 'hill-b'], [14, 23], { gap: 82, slow: 7 }), middle(['azalea', 'shore', 'hill-c'], [9, 14], { gap: 56, opens: [.4, .62] }), near(['azalea', 'rapids-c'], [9, 13], { z: -8, gap: 96 })],
    mist: [{ z: -94, high: 11, gap: 56 }], flakes: [3, .1, .18], water: 0.6, line: 1.6, wind: .4,
  },
  'album:yeongsan:03_seryongsan': {
    layers: [horizon(['far-rolling', 'far-noble']), mountains(['hill-a', 'ridge-a'], [15, 24], { gap: 82 }), middle(['screen'], [19, 25], { gap: 84, opens: [.46, .7] }), near(['umbrella'], [17, 21], { gap: 82, sway: .006 }), near(['rapids-b', 'shore'], [4, 6], { z: 4, gap: 80 })],
    flies: { part: 'bird', count: 3, high: 2.4, z: -46, lift: 24 }, water: .5, line: 2, wind: .7,
  },
  'album:yeongsan:04_garakdeori': {
    layers: [horizon(['far-noble', 'far-flat']), mountains(['ridge-a', 'ridge-b'], [13, 20], { gap: 90 }), middle(['cliff'], [32, 40], { z: -60, gap: 92, opens: [.42, .66] }), middle(['pines-c', 'pines-a'], [7, 13], { z: -48, gap: 58 })],
    mist: [{ z: -90, high: 10, gap: 56 }], moon: { size: 78 }, water: 0.6, line: 1.8, wind: .5,
  },
  'album:yeongsan:05_sanghyeondodeuri': {
    layers: [horizon(['far-rolling', 'far-noble']), mountains(['hill-b', 'hill-c', 'ridge-b'], [15, 24], { gap: 76 }), middle(['study'], [12, 14], { z: -48, gap: 120, faces: true, opens: [.44, .62] }), middle(['shore', 'pines-c'], [5, 8], { z: -58, gap: 66 }), near(['reeds-a', 'rapids-c'], [6, 9], { z: 4, gap: 78, sway: .05 })],
    moon: { size: 44, phase: 1 }, water: 0.45, line: 1.8, wind: .5,
  },
  'album:yeongsan:06_hahyeondodeuri': {
    layers: [horizon(['far-flat', 'far-rolling']), middle(['cliff', 'ledge'], [24, 33], { z: -84, gap: 104, opens: [.55, .8] }), middle(['ridge-b', 'shore'], [7, 12], { z: -100, gap: 88 }), near(['reeds-a', 'reeds-b'], [7, 11], { z: 4, gap: 74, sway: .06 })],
    rides: { part: 'angler', high: 6 }, moon: { size: 40, phase: -1 }, water: 0.8, line: 1, wind: .6,
  },
  'album:yeongsan:07_yeombuldodeuri': {
    layers: [horizon(['far-noble', 'far-rolling']), mountains(['ridge-a', 'hill-a'], [14, 23], { gap: 84 }), middle(['maple-a', 'maple-b'], [24, 33], { gap: 62, opens: [.4, .64] }), near(['maple-b', 'rapids-b'], [8, 14], { z: -10, gap: 88 })],
    mist: [{ z: -90, high: 11, gap: 54 }], flakes: [3.4, .2, .36], line: 2.4, wind: .8,
  },
  'album:yeongsan:08_taryeong': {
    layers: [horizon(['far-rolling', 'far-noble']), mountains(['hill-b', 'hill-a'], [15, 24], { gap: 78, ink: .8 }), middle(['rapids-a'], [8, 11], { z: -54, gap: 58, opens: [.4, .62] }), middle(['pines-a', 'umbrella'], [11, 15], { z: -70, gap: 68 }), near(['rapids-c', 'rapids-b'], [6, 9], { z: -4, gap: 56 })],
    moon: { size: 60 }, water: 0.5, line: 2.6, wind: .6,
  },
  'album:yeongsan:09_gunak': {
    layers: [horizon(['snow-b'], [15, 21], { gap: 92 }), mountains(['snow-a', 'snow-b', 'snow-c'], [26, 38], { gap: 62, opens: [.4, .62] }), middle(['snow-c', 'pines-c'], [10, 15], { gap: 60 }), near(['rapids-b', 'ledge'], [6, 10], { z: -8, gap: 78 })],
    flakes: [2.4, .12, -.9], sky: .075, line: 3, wind: .5,
  },

  // 평조회상, the eight views: a hamlet as the mist lifts, evening snow over the river, night rain, the fishing village, the autumn moon, the temple bell, geese coming down, sails coming home
  'album:pyeongjo:01_sangryeongsan': {
    layers: [horizon(['far-noble', 'far-rolling'], [14, 21]), mountains(['hill-a', 'ridge-a'], [18, 28], { gap: 84, slow: 8 }), middle(['hamlet'], [12, 15], { z: -66, gap: 104, opens: [.44, .64] }), middle(['pines-c', 'bridge'], [6, 8], { z: -46, gap: 78, faces: true }), near(['reeds-b', 'sand'], [7, 9], { z: 6, gap: 104, sway: .03, opens: [.25, .7] })],
    mist: [{ z: -98, high: 15, gap: 34 }, { z: -58, high: 9, gap: 44 }], line: 1.8, wind: .3,
  },
  'album:pyeongjo:02_jungnyeongsan': {
    layers: [horizon(['snow-b'], [14, 20], { gap: 96 }), mountains(['snow-a', 'snow-c'], [20, 30], { gap: 92, slow: 7, opens: [.46, .7] }), middle(['grove-a', 'grove-b'], [9, 13], { z: -56, gap: 88 }), near(['reeds-a'], [6, 9], { z: 4, gap: 98 })],
    rides: { part: 'angler', high: 6 }, flakes: [2.2, .07, -.9], sky: .085, water: .5, line: .8, wind: .2,
  },
  'album:pyeongjo:03_seryongsan': {
    layers: [horizon(['far-rolling', 'far-flat'], [11, 17]), mountains(['ridge-a', 'hill-b'], [13, 20], { gap: 88, ink: .7 }), near(['bamboo-a', 'bamboo-b'], [18, 28], { gap: 48, sway: .035, opens: [.4, .62] }), middle(['awning', 'shore'], [5, 6], { z: -44, gap: 86 })],
    mist: [{ z: -80, high: 14, gap: 42, ink: .6 }], rain: 1, sky: .07, water: .6, line: 1.8, wind: 1,
  },
  'album:pyeongjo:04_garakdeori': {
    layers: [horizon(['far-noble', 'far-flat']), mountains(['ridge-b', 'ridge-a'], [12, 19], { gap: 88 }), middle(['village'], [13, 16], { z: -54, gap: 104, opens: [.42, .62] }), middle(['shore', 'reeds-b'], [5, 7], { z: -40, gap: 66 }), near(['reeds-a', 'sand'], [6, 9], { z: 6, gap: 76, sway: .05 })],
    moon: { size: 74 }, flies: { part: 'goose', count: 2, high: 3, z: -80, lift: 32 }, water: 0.5, line: 1.8, wind: .6,
  },
  'album:pyeongjo:05_sanghyeondodeuri': {
    layers: [horizon(['far-flat', 'far-rolling']), middle(['hall'], [22, 26], { z: -70, gap: 132, faces: true, opens: [.5, .7] }), middle(['ridge-a', 'shore'], [6, 10], { z: -104, gap: 84 }), near(['reeds-b', 'reeds-a'], [6, 9], { z: 6, gap: 84, sway: .05 })],
    moon: { size: 70, phase: 1 }, water: 0.7, line: 1.2, wind: .5,
  },
  'album:pyeongjo:06_yeombuldodeuri': {
    layers: [horizon(['far-noble', 'far-rolling'], [14, 20]), mountains(['hill-a', 'hill-b'], [19, 28], { gap: 78 }), middle(['temple'], [15, 18], { z: -72, gap: 116, opens: [.44, .64] }), middle(['pines-a', 'pines-c'], [9, 14], { z: -56, gap: 58 }), near(['bridge'], [7, 8], { gap: 128, faces: true, opens: [.62, .86] }), near(['reeds-a'], [7, 10], { z: 6, gap: 104, sway: .05 })],
    mist: [{ z: -92, high: 13, gap: 40 }, { z: -62, high: 8, gap: 48 }], line: 2, wind: .3,
  },
  'album:pyeongjo:07_taryeong': {
    layers: [horizon(['far-flat', 'far-rolling'], [9, 15]), middle(['sand', 'shore'], [4, 6], { z: -58, gap: 62 }), near(['geese-rest', 'goose-stand', 'goose-land'], [3.4, 4.6], { z: -36, gap: 24, opens: [.36, .56] }), near(['reeds-a', 'reeds-b'], [13, 20], { z: -10, gap: 50, sway: .06, opens: [.5, .78] })],
    flies: { part: 'goose', count: 7, high: 4.4, z: -62, lift: 32, low: 10 }, water: .6, line: 1.8, wind: .9,
  },
  'album:pyeongjo:08_gunak': {
    layers: [horizon(['far-noble', 'far-rolling'], [14, 22]), mountains(['hill-a', 'ridge-b', 'hill-b'], [15, 24], { gap: 82 }), middle(['sail'], [8, 11], { z: -66, gap: 34, faces: true, least: .2, opens: [.36, .56] }), near(['reeds-a', 'sand'], [6, 9], { z: 6, gap: 92, sway: .05 })],
    rides: { part: 'sail', high: 12 }, flies: { part: 'goose', count: 3, high: 3, z: -90, lift: 36, low: 9 }, water: 1, line: 1.6, wind: .8,
  },
}
