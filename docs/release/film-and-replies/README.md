# Film and replies

A draft on top of Three Places, Many Voices (#122 at `52f4169595824c3c714033b07e2b4a52c561c933`). The previous [audition](https://1d7b565f-rail-golf.charlesmish.workers.dev/) remains available.

## A first duet

1. From any yard choose **Play as music**. Hold Space and release in **Timed hold**, or choose **Set power** to repeat a strength. MAX overrides either. A musical opening starts with its authored power so it can be tried with a tap.
2. **Collect** a line you like. Open **Journeys** from the game. A personal take starts solo. The three examples still suggest accompaniment.
3. **Import file** at the top opens a lead or a whole arrangement. In **Reply 1**, pick a collected journey or a Counterline phrase. **Import** beside the reply adds a journey file without changing the lead. Try placing its first note just after the lead goes quiet. The slider sets launch time, so the first bounce comes later. Reply 2 works the same way.
4. Press **Play journey**. Drag the Film timeline while stopped to explore the flights silently. Change voices, try the lower octave, or choose Silent.
5. **Save arrangement** keeps a new copy in this browser. **Download arrangement** carries all sources and settings between previews. **Download journey** carries just the lead. The phrase collection and six-part Studio remain independent. For instrument files, use **Import phrases** and then **Import JSON** in Studio.
6. **Export Film** saves a 1280 × 720 movie with stereo sound. Leave the tab visible. **Cancel** stops an unfinished export. Browsers with suitable WebCodecs encoders can produce MP4 (H.264/AAC) or WebM (VP9 or VP8/Opus). If unsupported, try desktop Chrome or Edge. WAV and arrangement downloads remain available. Save before leaving the page.

## Compatibility

- No physics, scoring, voice preset, timing, launcher sound or challenge changes. Timber permits one adjacent floating-point value in a single nonzero derived aim component to accommodate a measured browser/Node discrepancy. Station, setup, muzzle, launch velocity, every centre, every contact, strikes and termination still have to reproduce exactly. Exchange and Autumn retain exact aim checks.
- Journeys replays every embedded architectural source in Havok before authorizing playback. A v2 arrangement contains at least one architectural reply. A mix of just the lead and instrument replies still writes v1. Raw takes retain their original versions. Independent takes, including repeat appearances of one take, keep their own time origins. Reply levels and panning are musical mix decisions. Full source, node and overlap limits still apply across all parts. Two very dense leads can be too much even when staggered. No partial performance is exported.
- IndexedDB keeps the v1 collection separate from the new ensembles-v2 key in one transaction. A stale tab cannot replace either. Both count toward the same 32 entries and 16 MB. Files have a 4 MB ceiling. The previous Exchange shelf remains read-only. No migration or eviction. Back up before switching hosts. A prior build cannot see new v2 mixes. To roll back, use the previous preview with its own data or import original journey files there.
- Film uses the same projected architecture, occlusion-aware path and measured timeline as the editor. A fixed frame clock samples the recorded motion at 30 fps. The cursor and stereo peak envelope extend through the complete decay. No screen or microphone permission. Local encoding is limited to 60 seconds including tails and requires a drawable source in each active panel. A historical audio-only reply can still play in the editor. A shorter or silent reply may be needed for video.

## Verification

Run the production build, typecheck, lint and Node suite. With a built server running, set RAIL_URL and CHROMIUM_PATH and run `node scripts/yard-music/film-export.mjs`. This uses real bundled flights, two disposable browser profiles, both reply entry paths, a portable round trip, cancellation and a final WAV and movie download. The original `scripts/yard-music/three-places-editor.mjs` covers historical and phrase-only workflows. No personal recordings are bundled.

Before promotion, check a real touch device, listen on speakers and headphones, open the file in the intended sharing app, and test native MP4 encoding on a supporting platform. The scripted Chromium audition produced WebM. This is a review build.
