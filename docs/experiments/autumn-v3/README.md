# Autumn Court · A view across the garden

Open `/autumn-court` and choose **Gallery ridge** to see the two new junctions head on. At **Inner crossing**, sweep left for the tower or right for the long gallery. The higher terraces make especially good return paths. As before, the first touch on the garden floor ends the shot.

**About the yard** links to the previous four-station version at `/autumn-court/original`. That version still opens its own shelf on the same browser origin. The original two-station study remains at `/lab/tile-court`. A new preview hostname has separate browser storage.

## Gallery ridge, same camera

Both views are 1400 × 870 captures of the ordinary game in the local production build, with the same centre stop, aim and power.

**Earlier court**

![The middle and upper balconies balanced on narrow peaks](before.webp)

**Revised court**

![Wide timber supports below each balcony meet the two tiled roofs](after.webp)

## Physical contract

This is a new layout, `playgrounds-tile-court-v3`, with its own shelf. No lines are migrated. Roll back by restoring the previous default route and retaining the v3 route separately for its recordings. The earlier layouts keep their own geometry, station angles and validation.

- The two intermediate roofs used to narrow toward 68 cm crowns. New square seats 8.6 m and 6.4 m wide meet the storeys above. Solid wall extensions carry the balconies, with dark slats and vermilion posts painted directly onto those surfaces. The summit, finial and all balcony heights stay in place.
- Render meshes, Havok static meshes, camera clearance and the Film geometry export use the same indexed triangles. On each revised roof all 480 outer triangles, including the raised corners, fascia and outer underside, match v2 exactly. Close strikes near the new joints can change the line.
- The west inner stones spanned x −17.39 to −13.03 m, z 49.56 to 53.35 m and y −0.41 to 1.68 m. Every vertex was below the plinth top at 2.8 m and inside its footprint. Their body and the five rings centred at (−15, 51) are gone. The opposite stone garden stays.
- The physical track stays at −70°, including all three stops and brass markers. Only Inner crossing’s aiming centre moves to −15°. Relative to its former forward direction the new 140° fan runs from −15° to +125°. Saved station evidence records and validates both angles.
- The standalone Havok harness counts 50 static bodies, 55 meshes, 49 shadow casters and 73,912 triangles, down from 51, 56, 50 and 75,036. Both fixtures have three materials. These are scene counts, not frame-rate measurements.

## What the change buys

A fixed Inner crossing centre-stop sweep used 29 yaw values, 14 elevations and three power levels per version. The columns about architecture count only first-ground finishes with qualified redirects. They overlap and do not measure musical attacks.

| Layout | Shots | Floor | Exit | Settled | Gallery | Gallery first | Gate first | Tower roof | Two or more roofs | Two or more tower roofs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| v2 | 1,218 | 652 | 564 | 2 | 55 | 0 | 61 | 130 | 60 | 16 |
| v3 | 1,218 | 691 | 523 | 4 | 164 | 82 | 0 | 122 | 72 | 17 |

Neither grid timed out. These samples show the tradeoff clearly. Inner crossing gains direct approaches to the gallery and loses much of the reverse approach to the gate. Gallery ridge and the earlier layout remain available. The roof and fan changes are measured together. The counts describe this grid and do not estimate player success rates.

## Verification

```sh
node --test --test-concurrency=1 tests/autumn-v3.test.mjs tests/autumn-court.test.mjs tests/tile-court.test.mjs
node scripts/playgrounds/autumn-v3-scan.mjs
```

All 12 tests passed. Coverage includes closed roof seams, clear sight lines in 852 Inner crossing setups, four 120 Hz path and event matches at equivalent absolute aim, real two-tier and cross-court journeys, a ground-only shot, a clean exit, camera following, silent recall, foreign shelf rejection and forged track orientation.

Scripted Chromium with SwiftShader on a local production build showed the gallery and tower from both layouts. A shot from Inner crossing redirected from gallery roof to great hall to the third landing and reached the floor at 3.775 s. Keep, reload and restore returned the same station, aim and power. Both directions of the historical route link worked with emulated touch at 390 × 844. The local server served WASM with a fallback MIME type, so Havok used ArrayBuffer loading. This check did not measure physical handset performance or subjective listening.
