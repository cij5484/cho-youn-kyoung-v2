# Silk and ink openings

Status: **IMPLEMENTED on the working branch / not deployed / awaiting the user's visual review.** The user asked for a
showy, original three.js production (2026-12-23), excluded the enlarged strings, liked both prototypes, and then asked
for the silk on HOME and the ink on ALBUMS. The Lab that held them has been removed.

| | Silk (`src/silk`) | Ink (`src/ink`) |
|---|---|---|
| Place | over the first screen of HOME | ahead of the works on `/works/`, the way in to the albums (there is no separate albums page) |
| Scroll | 125svh of extra travel: the cloth is drawn off to the left, the poster below waits | a 300svh section: drop → haegeum → landscape, then the works |
| Hand | pushes and drags the cloth | stirs the grains; they drift back |
| Work per frame | cloth on the processor (98×49 threads, phone 40×68), smoothed on the graphics chip | 120,000 grains, phone 66,000, placed on the graphics chip |

- **The name:** gold lettering and gold borders on the cloth looked dated to the user and are gone. The poster's own
  CHO / YOUN / KYOUNG stands where it always stands; hollows of the cloth lie behind it, the highest folds pass in front.
- **HOME geometry:** `.silk-lead` exists only while the silk does. `openingLead()` in `src/sound/scroll-geometry.ts` is
  the one place that measures it; the poster's timeline, SOUND landing and scene index subtract or add it.
- **Without the openings:** software drawing (`src/gl/capable.ts`), no WebGL2, reduced motion, enlarged text or a load failure gives exactly
  the earlier pages. `/works/` with a query or hash also goes straight to its place.
- `src/works/candidates/works-helix-motion.ts`: a wheel gesture that comes down out of the ink ends at the first work.
- Both rest while the menu or a page transition covers the page.
- Loudness is stored analysis (`src/gl/breath.ts`). Nothing is played. Both use `src/gl/stage.ts`.
- `src/silk/assets/silk-*.webp` stand in until the cloth is drawn: `scripts/capture-scene-stills.mjs <site> silk/assets`.

Measured in the cloud container only: one cloth step about 5.4 ms (desktop) and 3.2 ms (phone layout).
**Not measured:** a real graphics card, a real phone, Safari.

## Lamp on the portrait — prototype for ABOUT, not adopted

`npm run dev:portrait-light` → http://127.0.0.1:4189/labs/portrait-light/ (`labs/portrait-light/`). It stands ahead of the
unchanged ABOUT page there; production does not contain it. The user has not chosen it yet.

- One lamp in a dark hall follows the hand. Her shadow and the instrument's fall on the wall and across the name behind her.
  Scrolling raises the house lights until the untouched photograph stands on the ivory page.
- The photograph is `src/about/assets/portrait-35.webp`, never repainted: only light is multiplied in.
- `figure.webp` (outline, cloth, skin), `relief.webp` (surface direction, height) and `layers.webp` (instrument, body) were worked
  out from that one photograph: a measured face surface (MediaPipe), rounded body parts drawn by hand, and cloth folds read
  from its own light and dark. Another photograph needs its own three files.
- The instrument's shadow is kept off her face on purpose.
- Reduced motion and software drawing leave the page as it is now.
- To settle if adopted: joining it to the first ABOUT photograph, so that name and portrait do not appear twice.
