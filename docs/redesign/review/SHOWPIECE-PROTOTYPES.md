# Showpiece prototypes: silk and ink

Status: **PROTOTYPE / awaiting the user's choice.** Lab only (`labs/showpiece`, `npm run dev:showpiece`, port 4189).
No page imports it. The user asked for a showy, original three.js production (2026-12-23), excluded the enlarged
strings, liked both proposals and had both built. Neither has been approved for a page.

| | Silk (`#silk`) | Ink (`#ink`) |
|---|---|---|
| Scroll | cloth is gathered to the left, the photograph appears | instrument → landscape → name |
| Hand | pushes and drags the cloth | stirs the grains; they drift back |
| Work per frame | cloth on the processor (98×49 threads, phone 40×68), smoothed on the graphics chip | 120,000 grains, phone 66,000, placed on the graphics chip |
| Sources | `haegeum-playing.webp` (photograph) | `scripts/ink/sheets` packed in `assets/shapes.webp`; instrument measured from `haegeum-editorial-ai.webp` (generated) |

- Loudness comes from stored analysis of 지영희류 중중모리. Nothing is played.
- Both use `src/gl/stage.ts`: they stop when hidden and lower their resolution when a device is slow.
- With reduced motion the cloth and the ink stay still and follow the scroll only.
- `?at=5` starts later and `?from=.5` opens half way down, for photographs. The number at the top right is frames a second.

Measured in the cloud container only: one cloth step about 5.4 ms (desktop) and 3.2 ms (phone layout).
**Not measured:** a real graphics card, a real phone, Safari. Decide on a page only after that.
