# Rail Golf · The Art of the Line

[Play the combined candidate](https://d3432109-rail-golf.charlesmish.workers.dev/) · [Spoiler-free first round](FIRST-ROUND.md) · [Eight matched pairs](MEASURE.md) · [Flight comparison](PHYSICS.md) · [Score rules and examples](SCORE.md)

![Open Lines and The Art of the Line looking through the railway](evidence/exchange-address.webp)

## Start with the two yards

My first choice is [Timber Free Play](https://d3432109-rail-golf.charlesmish.workers.dev/courtyard/free-play) in Explore, followed by [Exchange Yard](https://d3432109-rail-golf.charlesmish.workers.dev/exchange-yard) with Score switched on. Keep a shot you enjoyed, change one thing and compare the paths. The most interesting test is whether seeing a move named makes you want to try a different one.

The [original challenges](https://d3432109-rail-golf.charlesmish.workers.dev/courtyard) and [canopy layout](https://d3432109-rail-golf.charlesmish.workers.dev/exchange-yard?layout=forms) retain their own activities. [Counterline](https://d3432109-rail-golf.charlesmish.workers.dev/counterline) remains independent. Home keeps its three existing images and does no scene or audio work.

### What changed in the view

The [Meridian Voyager reference](https://github.com/CharlesMish/meridian-voyager/blob/14b49ee7acb0d5919b911b4343bfd4f067df7d92/src/game/world.ts) suggested separating light casing, warm metal and a small bright signal. In Rail Golf the signal needs to face the player as the line turns. A round with an ivory shell, orange seams and a cyan rear lens fits inside the collision sphere. Its orientation follows the velocity. The old nose could visibly enter a wall before collision. A pair of illuminated rails, a turning cradle and enamel pivot caps carry those colours back to the tee. The original charge, launch and impact sounds remain.

![The two carriages at Forecourt](evidence/exchange-launcher.webp)

Timber uses mill lettering, painted bank faces, sawdust, glazed sheds and weathered planks. Exchange has a station clock, arched glazing, iron spans, recessed track markings and numbered freight. The ramp and canopy have separate finishes. The sign, window, track and bolt details are paint on the existing surfaces. Active targets, bank strike strips and lively tread faces keep their game materials. A painted valley and trees beyond the field give the yards a horizon. Fog eases with camera height so Survey stays legible.

The yard cameras and colliders stay in place. No geometry, sound or save change was made to the musical instruments. I kept the new kit in the two physical yards for this review. The older equipment and yard finishes are selectable on the same host via `?look=classic`. That query applies to the current page and leaves the new controls in place.

### A switch for curiosity

Explore is the initial display. Score follows the player between Timber Free Play and the loading-ramp yard. A floating total and a short caption give way to a compact result. Line score expands the receipt. Keep still works at zero. There is no personal-best table or cross-yard total.

![A real crossing in the score view](evidence/score-exchange.webp)

![A real Timber redirect during a shot](evidence/score-timber.webp)

![The end of the Exchange shot](evidence/score-result.webp)

Timber keeps `placeholder-v5`. Exchange's current shot uses `exchange-arcade-v1`. A whole clean crossing can score once even with no bounce. The strongest linked journey can add one bonus. Neither bonus starts RUN or counts toward VARIETY. Contact chatter, notebook ticks and time aloft have no point value. The [accounting review](SCORE.md) includes short passages, misses, repeated contacts, glances, returns and journeys. It contains spoilers.

The display preference is the sole new saved value in the combined build. It writes `rail-golf:line-display:v1` only on selection. Unknown values survive, and failed writes leave the switch usable for the visit. Existing Keep records and notebooks keep their own contracts. The original recording and the displayed evaluation can differ. Restoration always waits for a new launch. A new preview hostname starts with separate browser storage. Use the original host to revisit its local records.

## Exact builds

All four are **drafts**. The pin in each row belongs to the listed runtime commit. This report and comparison assets follow the combined runtime as documentation. The studies each start directly from Open Lines.

| Candidate | Version preview | Source | CI |
| --- | --- | --- | --- |
| [#116](https://github.com/CharlesMish/rail-golf/pull/116) · visual pass | [Yards](https://315ab12f-rail-golf.charlesmish.workers.dev/) | [`aefae6de0fec6ff205658299da346088f3cf15f4`](https://github.com/CharlesMish/rail-golf/commit/aefae6de0fec6ff205658299da346088f3cf15f4) | [1,032 passed](https://github.com/CharlesMish/rail-golf/actions/runs/49030179624/job/150812053769) |
| [#117](https://github.com/CharlesMish/rail-golf/pull/117) · visual pass with optional Score | [Play](https://d3432109-rail-golf.charlesmish.workers.dev/) | [`bc14ba3ff96bc10c1f6500c8ef92c570b3d1f86a`](https://github.com/CharlesMish/rail-golf/commit/bc14ba3ff96bc10c1f6500c8ef92c570b3d1f86a) | [1,037 passed](https://github.com/CharlesMish/rail-golf/actions/runs/49030740115/job/150813935683) |
| [#115](https://github.com/CharlesMish/rail-golf/pull/115) · Resonance | [Music](https://65bc1d7a-rail-golf.charlesmish.workers.dev/lab/yard-music) | [`4c1a6c3f8575a2f2c63fe366485ee8a45bdc9825`](https://github.com/CharlesMish/rail-golf/commit/4c1a6c3f8575a2f2c63fe366485ee8a45bdc9825) | [1,005 passed](https://github.com/CharlesMish/rail-golf/actions/runs/49029748977/job/150810651245) |
| [#118](https://github.com/CharlesMish/rail-golf/pull/118) · Autumn Court | [Architecture](https://5f53dc00-rail-golf.charlesmish.workers.dev/lab/tile-court) | [`a3c2bbccd0e7d1358bcacc132cfc563a426907ae`](https://github.com/CharlesMish/rail-golf/commit/a3c2bbccd0e7d1358bcacc132cfc563a426907ae) | [1,003 passed](https://github.com/CharlesMish/rail-golf/actions/runs/49030289787/job/150812407160) |

The raw art comparison uses #116. #117 adds display controls, a contrast backing for the Timber directions and home link, and a shadow for the alternate plain Exchange ball. It also removes one unused destructured variable. The standard moving round, atlas and camera are the same. The short guide links to the combined build.

## Evidence and limits

- [29 actual Havok comparisons](PHYSICS.md) matched the owner-played Open Lines reference across 18,221 steps and 1,191 raw callbacks, including a stall, target outcomes, both stations, both Exchange layouts and first-ground endings. The visible ball fits the same 0.43 m sphere. No solver, admission or termination rule changed.
- [Render measurements](MEASURE.md) include pose checks and the actual ball centres at 0.600 and 0.633 seconds. At 1024 × 640, Timber opening draws fell from 1,065 to 297. Exchange went from 65 to 60. The two new textures cost roughly 37 MiB with mipmaps before CPU copies. In a separate paired software-rendering run, median opening frame intervals changed from 488 to 282 ms in Timber and 16.7 to 81.1 ms in Exchange. Exchange is materially slower on this renderer. These are small samples on Chromium 158 with SwiftShader.
- The [combined runtime workflow](https://github.com/CharlesMish/rail-golf/actions/runs/49030740115/job/150813935683) passed install, lint with six inherited warnings, typecheck, production build and tests. [HTTP checks](evidence/http.json) cover 23 preview routes, eight byte-identical assets and production's existing build. [Browser checks on the visual pin](evidence/open-lines.json) cover old challenge bytes, previous-line comparison, notebook credit, both layout shelves, blur, mute, interrupted storage and silent restore.
- [Hosted Score](evidence/score.json) followed one shot in each yard from live captions through Keep and examined cancellation, zero points, preference failures and route exclusions. [The local production run](evidence/layouts.json) also exercised touch switching at 320 × 568, 390 × 844, 640 × 360, 844 × 390 and 1280 × 800. These are scripted browser visits with emulated touch. No human or physical phone performance is inferred.
- [Hosted landing and Counterline](evidence/landing-counterline.json) checked six landing sizes with zero canvases, contexts, scene requests or storage keys. One Counterline pairing stopped visibly on display lag. Explicit retry succeeded. Pinning, a companion, Marimba audition, Film, exact 101,658-byte workspace restore, silent setup return, source cleanup and a 686,138-frame stereo WAV passed. The existing interruption guard stayed in place.
- Browser reproduction uses [open-lines.mjs](../../../scripts/release/open-lines.mjs) against #116 and [line-arcade.mjs](../../../scripts/release/line-arcade.mjs) against #117 with `RAIL_URL` and `CHROMIUM_PATH`. Set `LAYOUTS=1` for the five sizes. [first-visit.mjs](../../../scripts/release/first-visit.mjs) ran with `ONLY=landing,music,sample`, a review proxy and an extended browser wait. No runtime test hooks were deployed.

| Timber Free Play | Exchange Yard |
| --- | --- |
| ![Timber on emulated touch](evidence/timber-port.webp) | ![Exchange on emulated touch](evidence/exchange-port.webp) |

## Separate studies

**[Exchange Yard · Resonance](https://65bc1d7a-rail-golf.charlesmish.workers.dev/lab/yard-music)** lets the architecture play. Actual contact speed normal to the surface, location and time drive the sound. Twelve attacks on nine structures form the 13.65-second opening. A returning surface can play again. Try [the recorded duet](https://github.com/CharlesMish/rail-golf/raw/4c1a6c3f8575a2f2c63fe366485ee8a45bdc9825/docs/experiments/yard-music/together.mp3) with Ricochet Hall. The [study notes](https://github.com/CharlesMish/rail-golf/blob/4c1a6c3f8575a2f2c63fe366485ee8a45bdc9825/docs/experiments/yard-music/README.md) explain the 240-source and 760-node study ceilings, full-tail admission, and why a new validated architectural record and Film renderer must precede any import. A local renderer was lost on one navigation. The [hosted repeat](evidence/resonance.json) reached 174 simultaneous scheduled or live sources in the duet and closed the only context with zero remaining. Owner listening is open.

![The hosted take with Ricochet Hall](evidence/resonance.webp)

**[Autumn Court](https://5f53dc00-rail-golf.charlesmish.workers.dev/lab/tile-court)** pairs a low gateway with swept roofs and a more open maple walk. The same triangles serve the visible building solids and static Havok meshes. In a biased 1,323-launch scan, 55 ground finishes involved qualified redirects on multiple roof bodies. The studied two-tier line hit an upper rim from below and then the lower tiles. None of five small variations reproduced that exact sequence. I recommend a playable architectural study. A reliable top-to-top cascade is still unproven. [Evidence and limits](https://github.com/CharlesMish/rail-golf/blob/a3c2bbccd0e7d1358bcacc132cfc563a426907ae/docs/experiments/tile-court/README.md) include the camera tradeoffs. On the hosted pin, touch Survey, an opening shot, Keep, reload and restore returned to Ready with one saved line.

<img src="evidence/court.webp" alt="Autumn Court on emulated touch" width="300">

## Release decision and rollback

1. Take #117 forward for owner play. Keep Explore first and the two independent labs out of the public build. Try aiming through the new silhouettes, tracking a quick turn, reading a caption and repeating a line on a real laptop and phone. Check Exchange pacing and memory when switching yards. Listen for any launcher difference on matched settings. The shared launcher code is unchanged.
2. If the look works and the scoring distracts, #116 stands alone. If the visual cost is too high, compare the classic view on the same origin. The complete owner-played [Open Lines fallback](https://2d04a9e2-rail-golf.charlesmish.workers.dev/) remains at `063fbc1107619ac12e3a367ed4ed27d331d5a3a6`. Its [#114 handoff](https://github.com/CharlesMish/rail-golf/pull/114) at `1d1619b8043a0b93f4849b69f056f3935248e3a5` is the common parent.
3. [A Place to Begin](../place-to-begin/RELEASE.md) at `17d297e8e2682a6f6dfcb8c99ec4fff042cfd2a2` and production `4a2be20984da4e50d7f87f37e59d7d61ff384e2c` remain intact. To decline this experiment, leave the drafts unmerged. A later rollback needs no data migration or deletion. Older builds ignore the new display key.
4. No website edits. [Website draft #80](https://github.com/CharlesMish/cmish.dev/pull/80) remains at `6ba70b6c1d06a38f74d0bcc2883565760a095b62`. Website main advanced independently via #81 to `0b00dd3d476c13a1bec2373045352e1d6310c06d`. Recheck that draft against current Workshop before any separately approved release.
