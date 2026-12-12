# Places in Harmony

[Open the pinned audition](https://e025d4e9-rail-golf.charlesmish.workers.dev/) · [First round](FIRST-ROUND.md) · [Hear Through the railway](evidence/through-the-railway.mp3)

![The entry in the hosted candidate](evidence/start.webp)

## What I would share

Keep the two big entrances and Counterline as the core. The most consequential change is the space around the launcher. At the same 1,360 × 800 browser size the track now occupies the whole window. The station, rail, Survey and release are together at the foot of the scene. Use the right-hand panels for the notebook, saved lines, fine adjustments and other places. The short landscape layout shifts the dock to the side to leave a sight line. Timber keeps its own established challenge interface.

[Previous Forecourt](evidence/before.webp) and [current Forecourt](evidence/dock.webp) use the same default setup. The camera pitch and field of view differ so the carriage clears the controls. Both are real browser views. The camera does not supply launch direction.

![The original sidebar above and the integrated dock below](evidence/exchange-comparison.webp)

The Timber meadow carries the mill out to the foothills, beyond the playable fence. We kept the existing yard materials. The landing cards are WebP captures of the actual Babylon scenery, including oblique camera studies. The earlier screen and the current one can be compared in [the landscape report](RENDER.md). [Counterline at dusk](COUNTERLINE.md) carries the new equipment into instrument discovery. The older dart is a per-visit option. The contact sphere and the shared launcher audio are unchanged.

## One place, four approaches

[Play Autumn Court](https://e025d4e9-rail-golf.charlesmish.workers.dev/autumn-court) · [Standalone edition](https://354cdf0f-rail-golf.charlesmish.workers.dev/autumn-court) · [Study, sweep and reproducible evidence](../experiments/autumn-court/README.md)

| Inside the gate | From the gallery |
| --- | --- |
| ![Inner crossing](evidence/cross.webp) | ![Gallery ridge](evidence/ridge.webp) |

The strongest addition was a different starting height. Inner crossing opens up the underside of the eaves. Gallery ridge looks back over the court. The stream and forest extend the view beyond the termination planes. All 51 physical bodies, the roof triangles and bounds are unchanged. The new station set has a new physical layout and its own four Keeps.

On the same 546 centre shots per station, **14** lines from Stone path, **14** from Maple walk, **45** from Inner crossing and **39** from Gallery ridge redirected on at least two distinct roofs and reached ground. The higher station also had 370 exits. These are sweep counts. They cannot predict an individual player's success rate or promise a cascade. [Scripted touch visit](evidence/court-visit.webp) includes the resulting path and a silent restore. [The opening view](evidence/court.webp) still faces the gate. The original [v1 study](https://e025d4e9-rail-golf.charlesmish.workers.dev/lab/tile-court) remains at its historical address.

## One journey, two answers

[Start with the example](https://e025d4e9-rail-golf.charlesmish.workers.dev/counterline/journeys) · [Make a journey](https://e025d4e9-rail-golf.charlesmish.workers.dev/counterline/resonance) · [Recording](RECORDING.md) · [Audio and recovery](JOURNEYS.md) · [Film](FILM.md)

![Through the railway playing with Ricochet Hall and Answering Bow](evidence/through-the-railway.webp)

A physical line can now be the lead. The recording follows the real gables, ramp and canopy. It retains the complete measured path and both sounding and silent contacts. Film draws the physical geometry, with separate views for the two replies. It deliberately leaves out cosmetic scenery. An unobstructed crossing can score without making a note. A returning surface may ring again.

The example plays Concert Marimba against Ricochet Hall and Answering Bow. Its 13.65 s lead has 1,639 centres, 25 contacts and 12 pitches. With the replies the render contains 17 attacks, 194 voice sources and 464 voice graph nodes. The 29.923 s stereo export includes the natural tails. The [portable flight](evidence/exchange-journey.json) is a real touch launch on the pinned build. Pitches are derived from measured impact dynamics and the existing pitch map. The older strike list alone cannot recreate a flight.

**Scope.** This is a small, separate editor. It reads compatible pitched phrases from the same-origin collection. It never inserts a building into Worldcraft, changes a historical voice or writes an architectural record to the six-part Studio. Mix edits are temporary. Export WAV before leaving. The journey shelf stores up to eight individual leads with a size ceiling. Back up the JSON before changing hosts. Exact re-simulation may reject a file after solver drift. Avoid editing from two tabs at the same time. Live overloads are reported. Full mixes that exceed admission are refused before rendering. I left another pitched yard for later so the first bridge can be assessed on its own.

## Authority and release

| Source | Commit |
| --- | --- |
| Production, unchanged | `4a2be20984da4e50d7f87f37e59d7d61ff384e2c` |
| Common ancestor of the three sources, #114 | `1d1619b8043a0b93f4849b69f056f3935248e3a5` |
| Owner-played Art of the Line | `bc14ba3ff96bc10c1f6500c8ef92c570b3d1f86a` |
| First parent, #117 | `5f35df14275885e10c44f1ef30125fb137205b30` |
| Resonance parent, #115 | `4c1a6c3f8575a2f2c63fe366485ee8a45bdc9825` |
| Original court, #118 | `a3c2bbccd0e7d1358bcacc132cfc563a426907ae` |
| Court parent, [#119](https://github.com/CharlesMish/rail-golf/pull/119) | `cb6806888ef006859e251ae7027257db2dba9fb0` |
| Three-parent integration | `635a531b1e10e7f7f386c4ad6b4f6f9f35ea5485` |
| Pinned [#120](https://github.com/CharlesMish/rail-golf/pull/120) runtime | `fd3a4424cb29c3bf716dda4cbef3490011399a44` |

The initial integration linked a lab address. The existing public-entry regression caught it. The pinned version gives Resonance a public route and adds positive route tests while keeping the archive exclusion. The old [Resonance URL](https://e025d4e9-rail-golf.charlesmish.workers.dev/lab/yard-music) still serves the same instrument. The audition link above is version-specific. Documentation commits after that runtime are outside the build being recommended.

## Release evidence

- The pinned [integration CI](https://github.com/CharlesMish/rail-golf/actions/runs/49040688835) and local suite passed **1,067 tests** with no skips. The production build and typecheck passed. Lint had six existing warnings and zero errors. [Standalone court CI](https://github.com/CharlesMish/rail-golf/actions/runs/49040110961) passed 1,008 tests.
- All [40 HTTP checks](evidence/http.json) returned 200. They include the deployed build identity, deep links, archive paths, matching binary assets and the unchanged production home. The [six-width landing check](evidence/desktop-and-touch.json) found zero scenes, audio contexts, local keys or Babylon/Havok requests. The same script exercised Keep, blocked storage, notebook clearing, recall, station selection, canopy isolation and return on a local production build.
- [Hosted touch and navigation](evidence/after.json) covered Forecourt, Freight, Survey, switching the dart, hold cancellation on blur, Score at 320 px, return to the landing and all three new court views. A Gallery ridge launch gave a 5.90 s first-ground finish, then Keep, reload and restore. The new paths are covered by [rendered HTML checks](../../tests/rendered-html.test.mjs). The independent [hosted musical run](evidence/journeys.json) completed recording through accompaniment, playback, Stop, export, deletion and portable recovery.
- The inherited [trajectory suite](../../tests/art-flight.test.mjs) retained 29 complete 120 Hz histories against the same digests used by #117, covering 18,221 steps and 1,191 callbacks. New comparisons cover the [four-station court](../../tests/autumn-court.test.mjs), [Exchange observer](../../tests/yard-recording.test.mjs) and [20 Counterline openings](../../tests/counterline-finish.test.mjs). The shared launcher's only audio adapter addition from Resonance is read access to its unlocked clock. Across nine paired inputs in [48 kHz offline measurements](evidence/launcher.json) the maximum sample difference was below 0.00000003. The script labels the current adapters “Open Lines”. These are measurements of the shared cues, without a human listening claim.
- [Frame timings and texture costs](RENDER.md) warrant a hardware gate. The panorama saves an estimated 9.25 MiB per yard. At equal 960 × 600 canvas size both openings gave a 66.7 ms median in sequential software Chromium. At a 1,300 px window width the new full-width stage measured 100 ms compared to 66.7 ms with the previous sidebar. Some loaded software tabs crashed, and the unchanged Counterline timing guard interrupted several trials. These scripted sessions do not establish real-device stability.
- The [hosted Score run](evidence/scoring.json) checked Exchange at 475 and Timber at 1,125 against their existing rule identities, then verified that an interrupted line has no final score, a completed zero can be kept, and an unknown preference or failed write leaves prior data intact. [Source browser metadata](evidence/before.json) accompanies the older Forecourt view.

## Release decision and fallback

1. Keep the new presentation, dock, central navigation and optional scoring together for owner review. Test successive launches, cancellation, mute, camera changes and saved lines on laptop and tablet. Verify the public subdomain’s historical records there before switching any traffic. Browser data stays on its original host.
2. Keep Autumn Court and Journeys explicitly marked as auditions. Test individual replies and offsets by ear. The two established yards can be shared independently after approval, with the auditions omitted from navigation if needed. Leave their routes and storage in place.
3. No production branch, domain or website change was made. For a complete fallback use [the owner-played #117 pin](https://d3432109-rail-golf.charlesmish.workers.dev/). For a texture or equipment comparison append `?look=classic` to a traditional yard or Counterline discovery. This preserves the current layout and dock. Use `/exchange-yard?layout=forms` for the canopy layout. Keep every storage key intact. The [original release contract](../release/place-to-begin/RELEASE.md) remains the publication checklist.
