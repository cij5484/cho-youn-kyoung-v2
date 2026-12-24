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

## Moonlit water — on CONTACT

`src/moon-water/`, mounted by `src/contact/ContactPrototype.tsx`. The user saw it as a Lab, liked it, and asked for a smaller mail
address on one line. Live since 2026-12-23.

- The mail address stands on the shore line and is mirrored in the water with the moon, the mountain, the crane and the boat.
  A hand or finger stirs a simulated surface; left alone, a drop falls now and then with the stored loudness. No sound.
- The address is the page's own text, one line at every width from 280 px; the scene reads its place and paints only the reflection.
- It uses pictures the site already has (`src/ink/assets/shapes.webp`, `src/landscape/assets/hanji.webp`).
- `:root[data-moon]` is `rising`, then `risen`. Reduced motion, software drawing or a lost context remove it, and the ivory page is back.
- **Not measured:** a real graphics card, a real phone, Safari.

## Petals — prototype for the end of HOME, not adopted

`npm run dev:petals` → http://127.0.0.1:4189/labs/petals/ (`labs/petals/`), then scroll to the end. Production does not contain it.

- Wind takes the closing name: the ink turns violet, comes away as petals, crosses the paper and settles back into the name.
  It blows by itself every now and then; a hand or finger brushes petals off too. A few stay in the air. No sound.
- The name stays the page's heading and links stay above the petals. Everything is drawn in code; no image is loaded.
- In the Lab it stands in for the wet stains and the small sideways entry of the name. Adoption would replace those two.
- Reduced motion and software drawing keep the present ending.
- **Not measured:** a real graphics card, a real phone, Safari.
