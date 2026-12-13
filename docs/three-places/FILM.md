# Three views of a journey

Pick any of the three examples in **Journeys**. The pale line shows the whole trip. Mint follows the ball, with dashes where a building hides it. The caption names the last sounding surface and its note. Amber marks the replies. While stopped, **Scrub silently** lets you look at a turn or choose where to bring in a reply. Play starts from the beginning.

## What the drawing preserves

The drawing accepts a measured or reverified take. The lead, the two possible replies and the score marks share the existing audio clock. The last recorded centre stays put while any remaining sound rings out. The enlarged marker is a reading aid. The scale of the collision sphere stays in the recording.

| Lead | Source for the miniature |
| --- | --- |
| Exchange Yard | The original v1 street and 26 captured solids, including the gables, canopy and loading ramp |
| Timber Courtyard | The v2 Free Play reference, with 34 static bodies and the swept skip pad. Both stations share these parts. The banks, treads and supports, mill, saw, gantry, bell and three inactive landing disks keep their authored transforms. |
| Autumn Court | The v2 reference to the joined court V3. All 50 physical batches use the same 33,742 vertices and 15,532 triangles as the actual meshes, including the upturned corners, roof undersides, terrace steps and solid maples. |

Timber uses a closed component table with a checked SHA-256 digest. Its 35 meshes have 1,384 triangles. A test builds both stations and checks the table against the game. Film shows the original tapered bell mesh. The live game still uses its existing cylinder collider. Autumn uses the court's own indexed geometry. The colours, windows and raking are painted details. The views omit cosmetic scenery. They never ingest an arbitrary mesh.

The viewer follows measured 120 Hz sphere centres. A normal impact flashes at the recorded contact point at the start of the responding step. The trajectory does not resolve the collision more finely than that. Timber's pad and landing plane can trigger between samples. The trace breaks there, and the marker steps from one measured centre to the next. The pad flashes at the swept trigger position. The silent landing adds no note. Replies keep the [existing sparse path rules](../places-in-harmony/FILM.md).

## Checks and limits

Run `node --test tests/journey-film.test.mjs tests/journey-places-film.test.mjs`. Ten checks cover the actual Havok examples, both Timber builds, the swept pad and landing, every indexed Autumn face, all three bundled Counterline replies, offsets, occlusion, narrow framing, rejection of unverified copies and drawing limits.

| Example | Measured centres | Attacks | Last centre |
| --- | ---: | ---: | ---: |
| Timber | 726 | 3 | 6.04 s |
| Exchange | 1,639 | 12 | 13.65 s |
| Autumn | 1,566 | 12 | 13.04 s |

A scripted component check in headless Chromium 158 used the three actual Havok examples with Ricochet Hall at +2.0 s and Answering Bow at +6.4 s. It exercised a controlled playback clock and silent seeks. At 770 px wide the canvases were 752 × 355, 376 × 188 and 375 × 188. At 345 px they were 327 × 212, 164 × 117 and 163 × 116. Each of three 75-frame playback sweeps made zero new static image uploads. Resizing rebuilt the three drawings once each.

The lead backing stays within 1,000 × 600 pixels, each reply within 560 × 600, with pixel ratio capped at 1.4. A 16-bit face index has a hard 65,535-triangle limit per view. Film creates no scene, physics simulation or audio context. At 760 × 360, building the first Autumn drawing took 426 and 695 ms in two runs on the shared runner. A 120-step sweep then averaged 0.29 and 0.22 ms per synchronous lead draw. Opening or resizing a dense court can visibly pause. These timings exclude the solver, other panels, browser presentation and audio. The component check measured neither device frame rate nor audible synchronization.
