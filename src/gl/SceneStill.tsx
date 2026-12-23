import './scene-still.css'

/** A scene at rest, photographed by scripts/capture-scene-stills.mjs. It stands under the canvas until that is drawn, and in its place where it cannot be. */
export function SceneStill({ wide, tall }: { wide: string; tall: string }) {
  return <picture className="scene-still"><source media="(max-aspect-ratio:4/5)" srcSet={tall} /><img src={wide} alt="" decoding="async" loading="lazy" /></picture>
}
