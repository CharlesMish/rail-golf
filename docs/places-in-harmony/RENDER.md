# The mill beyond the fence

In Timber, look past the sawmill in Survey. A sunlit meadow recedes into cooler folds of pasture and small stands of firs. The mill fence still tells you where the game ends. The first two rings sit below grade. All rising triangles stay outside one common edge by more than the ball radius. The [seam test](../../tests/harmony-landscape.test.mjs) checks that the meadow joins all the way round, including the corners. It shares the old scenery batch without picking, bodies, shadow casters or extra draws.

![Timber Survey from the previous build on the left and the new meadow on the right](evidence/meadow.webp)

## What got cheaper

The [previous investigation](../release/art-of-the-line/MEASURE.md) found that Exchange had fewer draws than Open Lines but much longer software frame times. Reducing filtering on the whole scene also softened important cues. I kept the 2048² sign, masonry, track and ramp atlas at 4× anisotropy with mipmaps. The distant panorama follows the eye and never shrinks with distance like the marks on the ramp. Only that painting switches from mipmapped 4096 × 768 to bilinear 3072 × 576 without mipmaps.

At four bytes per texel the panorama falls from about 16 to 6.75 MiB. The two painted textures together fall from about **37.33 to 28.08 MiB per yard**. The source canvas also shrinks from 12 to 6.75 MiB. These are texture storage estimates. They exclude driver overhead, copies and other allocations. Peak GPU memory was not measured.

## Matched scenes

[Source samples](evidence/render-source.json) · [Candidate samples](evidence/render-candidate.json)

| World | Meshes | Materials | Vertices | Casters | Address / Survey draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| Exchange | 38 | 30 | 10,697 | 29 | 60 / 62 |
| Timber | 109 | 32 | 52,957 → 58,045 | 57 | 297 / 275 |

Only the Timber vertex count changed in this table. Both retain 1024² shadow maps. The comparison uses two disposable production builds of `5f35df14275885e10c44f1ef30125fb137205b30`, with only `lib/line-landscape.js` changed on the second. This holds viewport, cameras, UI and equipment constant while the shooting dock evolves separately. Use [art-compare-stage.mjs](../../scripts/release/art-compare-stage.mjs) then [art-compare.mjs](../../scripts/release/art-compare.mjs) against the local server. The instrumentation stays out of the release.

| View | Median interval, ms | Median JS submission, ms |
| --- | ---: | ---: |
| Exchange address | 69.45 → 135.05 | 2.50 → 2.25 |
| Exchange Survey | 74.05 → 149.45 | 1.95 → 2.45 |
| Timber address | 320.30 → 527.35 | 5.75 → 10.55 |
| Timber Survey | 219.65 → 1915.15 | 4.65 → 9.70 |

Each view used 16 intervals in Chromium 158 with SwiftShader at 1024 × 640 during other work on the same machine. During two attempts, disposable Chromium tabs crashed under load, including when two captures ran together. Timber Survey and flight were retried separately with 6 warm-up frames instead of 25 and 9 settle frames before release. Survey stopped slightly earlier in its easing (under 0.16 m on each axis). The later run was slower.

In an [Exchange opening repeat](evidence/exchange-repeat.json) the very same source view moved from 69.45 to 207.45 ms. The candidate reached 348.30 ms, with 2.20 ms median JS submission against 3.05 ms for the source in that pair. Both repeats overlapped other captures. The smaller sky has a clear storage benefit. Neither comparison establishes a frame-rate improvement, and the slower intervals warrant an isolated check. Test the full-width yard on a phone and a hardware GPU before promotion. The game still offers `?look=classic` on the two traditional yard routes.

## Which work dominates?

One [diagnostic pass](evidence/exchange-probe.csv) isolated single effects at the same Exchange opening, restoring all other settings at each step. Each sample includes a one-pixel synchronous WebGL readback after rendering to force completion. Five frames settled, then eight were measured. The readback itself costs time, so compare only within this pass.

| Setting | Median completion, ms |
| --- | ---: |
| Normal | 191.4 |
| Sky hidden | 182.2 |
| Building and ground atlas detached | 179.6 |
| Atlas anisotropy at 1× | 166.4 |
| Shadows disabled | 164.6 |
| Normal again | 219.1 |

The two normal readings differ by more than the difference between the opening reading and any single trial. This does not isolate a dominant cause. I retained shadows and crisp track markings and would prioritise hardware profiling over another quality cut.

Both real 80% releases also matched ball centres at 0.600 s and 0.633 s using the capture clock. The full-history checks live in [art-flight.test.mjs](../../tests/art-flight.test.mjs). These are scripted checks, with no new device testing or first-time human play implied.

## Final integrated comparison on both pinned sites

I followed up the instrumented runs with [a sequential browser comparison](evidence/hosted-frames.json) after the concurrent builds and tests had ended. This includes the new dock and its change to the launch camera. Chromium 158 with SwiftShader, DPR 1, one foreground page, default Forecourt, 24 warm-up frames then 24 animation-frame intervals, in this order.

| Build | Window | Canvas | Median ms | 90th percentile ms |
| --- | --- | --- | ---: | ---: |
| #117 | 1300 × 600 | 960 × 600 | 66.7 | 99.9 |
| #120 | 960 × 600 | 960 × 600 | 66.7 | 166.7 |
| #120 | 1300 × 600 | 1300 × 600 | 100.0 | 183.2 |
| #117 repeat | 1300 × 600 | 960 × 600 | 66.7 | 116.8 |

The sidebar previously occupied 340 px here. The full stage shades roughly 35% more pixels in the same window. Equal canvas medians match but high intervals are worse, and the full-width median was 50% longer than the earlier build's in this sample. These short measurements include browser scheduling. Camera framing differs. No hardware speedup or causal attribution follows. On a laptop and tablet, compare sustained time on the same track, then consecutive shots while watching the charge response. If it stutters, try an explicit resolution option before reducing the legibility of track and roof materials.
