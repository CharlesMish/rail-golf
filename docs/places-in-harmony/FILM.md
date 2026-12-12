# Reading the journey

Open [Journeys](https://e025d4e9-rail-golf.charlesmish.workers.dev/counterline/journeys) and press **Play journey**. The yard leads in mint. The two amber replies enter separately. Move one launch a little later and listen for the extra breathing room. Use **Scrub silently** while stopped to inspect the crossings and rebounds. Playback starts from the beginning.

The pale path previews the whole flight. Colour follows the ball. Dashes show where the path passes behind a building or receiver. The round marker magnifies the recorded centre for legibility. In the yard, a ring and the caption identify the struck surface and note. The little ticks above the slider show each part’s attacks, so you can line up a reply with a particular landing. The flight clock stops at the final recorded centre while the music can ring on.

## What the film shows

- [Recording and verification](RECORDING.md) happen before playback. The lead uses the captured street and 26 physical Exchange solids, including all three gables, the inclined ramp and the ten-facet canopy. The drawing omits cosmetic scenery. Each reply uses its own Worldcraft snapshot, including the original curved receiver triangles.
- Three independent orthographic views share one playback clock. One camera fits the receiving faces, rail, muzzle and every centre for each part. The display follows the recorded path even during silence. No music or motion comes from score claims.
- Yard centres include every 120 Hz step. The marker interpolates linearly between consecutive centres. A yard callback is dated at the start of its solver step. A strike ring uses the measured surface point at that timestamp. The next centre gives the solved position. The recording does not resolve the instant of contact inside that step.
- Sparse Counterline recordings use the existing Chamber Film rule. Where an impact lies strictly between samples the marker steps between recorded centres and the trace breaks. A reply ring follows the sampled centre because these musical events lack a measured surface point. An unsupported visual path gets an audio-only label.
- The display creates no WebGL engine, simulation or audio context. Canvas 2D composites the moving trace over a cached depth-tested drawing. Backing sizes cap at 1,000 × 600 pixels for Exchange and 560 × 600 per reply, with a device pixel ratio cap of 1.4. Size changes rebuild the affected drawing. The clock stops requesting frames when playback stops.
- This view belongs to Journeys. It does not write yard records into the Phrase Library or change the six-part Studio format. It does not produce video files.

## Rechecking

Run `node --test tests/journey-film.test.mjs`. Five checks passed. They compare all physical meshes to the actual Exchange scene and all three bundled replies to Chamber Film, exercise all 1,639 centres and 12 strike locations of the 13.65 s example, test fractional reply offsets, and check crop, occlusion, malformed timing and raster limits.

A separate scripted Chromium component check used the measured example, Ricochet Hall at +2.0 s and Answering Bow at +6.4 s. At 6.753 s the panels reported 6, 3 and 0 notes respectively, with D4 on the loading crate. Silent seeking to 12.8 s yielded 12, 3 and 2. The 770 px and 345 px layouts were inspected. This check used a controlled clock, without audio.

At 770 px the component uploaded three static drawings, 752 × 355, 376 × 188 and 375 × 188. In a scripted sweep of 144 callbacks at 0.1 s increments through 14.4 s it uploaded no additional static drawings. On the final pass median synchronous callback time was 0.2 ms, 95th percentile 2.8 ms and maximum 6.7 ms. An earlier pass before a React callback refactor measured 0.1, 0.4 and 13.3 ms respectively. Shared runner load varied between runs. These numbers exclude initial rasterization, asynchronous compositing, presentation and audio. Real-device frame rates, first-paint cost and audible synchronization still need owner review.
