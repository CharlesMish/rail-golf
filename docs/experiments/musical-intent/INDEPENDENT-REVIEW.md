# Independent review: Musical Intent & Tuning Lab

Review foundation: `1605088c9d13642a78e2d2fd6851e74391ae188c`, the final Chamber Studio handoff. The owner-played runtime `761b6067344170703d667277ef0a2bee8d36bd2f` is its ancestor. The review worktree is `research/intent-review-20261129`; it did not author the new model, audio interpreter, collection interface, instrument geometry or export implementation.

This report separates direct review measurements from the author lanes' submitted measurements. Final integrated automated checks and rendered/audio results belong to the final verification receipt; this initial checkpoint does not claim them.

## Primary contract review

The selected model preserves whole validated physical recordings and acoustic sidecars. Surface tuning is a separate versioned interpretation, bound to the exact canonical Worldcraft identity and physical object ID. That identity excludes display names and document IDs, so harmless renaming does not prevent reuse. It includes geometry, object IDs, voices, launch station, environment, rules and physics contract: a changed instrument does not silently inherit a previous tuning.

A tuning maps a physical surface to one bounded MIDI pitch. Repeated visits to that surface share the assignment. Existing whole-part transposition applies afterward. The captured notes, frequencies, contact times, face-speed data and sampled trajectory remain untouched. The comparison action disables surface tuning while retaining arrangement placement, pan, gain and whole-part transposition. It should be labeled **Original surface pitches**, rather than implying that all arrangement processing has been removed.

The first-impact placement criterion is the first impact whose captured acoustic interpretation has gain at least 0.02, before part level or mute. It is a stable engineering criterion, not a guarantee of perceptual audibility. The shared synthesizer floors positive-gain partials at a small amplitude; simply testing gain greater than zero would not solve nearly silent entrances. Earlier quiet contacts remain in playback and film. A source with no qualifying impact must use launch placement or produce an explicit refusal.

Musical placement derives each full launch time, then a common pre-roll makes the earliest launch nonnegative. The physical film and audio share that translated clock. Musical zero is an offset on that clock, not a crop point. Physical flight overlaps and the complete 120-second bound must be checked after translation. Repetitions retain the same internal intervals. Mute, source replacement and original-pitch comparison must not shift the pre-roll unexpectedly.

Two early review findings prompted clarification and validation improvements before integration:

- Surface extraction initially listed pitched bell targets even though tunings accept physical objects only. The helper and audio interpretation now consistently restrict tuning to object roles. An initial review concern about target/object string-ID aliases was disproved by the existing Worldcraft validators, which already reject those collisions; no audio corruption was demonstrated.
- An imported tuning initially accepted a loosely shaped JSON identity. It now reconstructs a validated Worldcraft document and requires exact canonical identity correspondence.

The existing 36-attack / 2.4-second admission budget, one shared limiter, source independence and historical default scheduler remain appropriate. Pitch interpretation changes neither attack count nor node count. Unsupported density must still fail before any note is scheduled. File export should use the same interpreted event plan and common clock as playback.

## Independently measured instrument review

The review ran the unchanged authoritative instrument validator from the Chamber foundation against each author's proposed JSON. It selected three representative families per world, added four centers displaced by one degree of yaw or elevation around each, then tested all eight ordinary immediate neighbors of each center: origin ±0.5 m, yaw/elevation ±0.5°, power ±1 percentage point. These are 135 actual-Havok shots per instrument. They are chosen sensitivity samples, not estimates of human discovery frequency.

All 15 centers for each instrument retained their intended physical piece sequence. Fourteen centers per instrument retained it at all eight immediate neighbors. The remaining Rain Court center had six of eight; the remaining Reply Benches center had seven of eight. Exact timings, gains, endings and path hashes are in the separate numerical receipts, rather than the owner-facing invitation.

| Study | Distinct contribution supported by review | Boundary | Admission judgment |
| --- | --- | --- | --- |
| Rain Court | Broad high arcs can lead to a delayed single receiving strike or a spaced timber-to-metal answer. All three families survive wider ordinary aiming changes. | The distant east single at the upper-elevation edge can become silent after an additional elevation increase or power reduction. Longer cross-court routes remain fragile author findings. | Admit as a high-arc study; the useful contribution is anticipation and sparse descent, not a longer contact chain. |
| Reply Benches | A compact bay supports timber punctuation, timber-to-metal return, and metal-to-timber-to-the-same-metal answers. Surface tuning has a particularly clear physical meaning here. | At the upper-elevation edge of the returning two-note family, increasing power loses the metal continuation. An author's separate outward two-note boundary can acquire extra returns. | Admit as a controlled order/return study. Do not claim superiority to Descending Resonance's existing accessible single note. |

The authored Rain Court packet additionally reports exact full physical hashes across fresh, repeated-reset and original-five-instruments-switching histories for its three core families. Removing the far eastern receiver removes the answer's second hit and the direct far single, while preserving the west foundation. Its reported vertical incoming velocities and top contact normals support a deliberate descending relationship. These are author-lane measurements, reviewed separately from the 135 direct review shots.

The authored Reply Benches packet reports exact full physical hashes across fresh/reset/all-five-original-switch histories for four families. Removing the horizontal receivers reduces the timber-to-metal return to one hit and removes the metal-to-timber-to-metal figure. A sparse one-note Descending control remains equally robust in its measured neighbors. Those author results support a new order/return relationship, not an instrument ranking.

Neither study requires a new geometry schema, changed physics or synthesis engine. Rain Court uses four separated stock ramp colliders; Reply Benches uses separated stock banks and plates. There is no segmented curved seam to hide or excuse. The geometries remain small enough for an experimental audition without imposing a new generic authoring feature.

### Direct review resource measurements

| Runtime-only NullEngine scope | Static bodies | Idle dynamic bodies | Meshes | Materials | Cleanup |
| --- | ---: | ---: | ---: | ---: | --- |
| Rain Court | 6 | 0 | 6 | 7 | Zero bodies, meshes and materials after disposal |
| Reply Benches | 6 | 0 | 8 | 9 | Zero bodies, meshes and materials after disposal |

Each shot adds exactly one live dynamic projectile, and every reset returns to the initial counts. These counts exclude launcher, presentation, trails and shadows. NullEngine CPU timings are not rendered frame-rate or phone-performance evidence. Camera readability, visible flight continuity and listening remain separate browser/owner checks.

## Reproduction and evidence boundaries

`review-instruments.mjs` accepts an instrument JSON, its original probe JSON, an output path and three comma-separated family IDs. It reuses the unchanged actual-Havok validator and records all ordinary neighboring settings without modifying an instrument. The committed receipts include exact instrument and authority-file hashes:

- `review-rain-court.json`: definition SHA-256 `163853adbf135c672f5956b15cb8df9de585813c1836965248f1ff85786044e7`.
- `review-reply-benches.json`: definition SHA-256 `99b125b053589103569913038b2b6af3af3642eba44d3c02eb747666d566ac2f`.

The review does not infer musical enjoyment from coverage, counts or successful validation. The owner has already found Chamber Studio and its recorded film enjoyable. The new question is whether hearing an intended surface relationship and placing its entrance sends the player back to discover a useful next phrase. Both studies are provisional additions for that question; the original five remain valuable and unchanged.

## Integrated UI and persistence review

Direct review of the new Studio and editors found and prompted the following changes:

- Untouched tuning rows now retain an explicit **Original (pitch)** choice. The first draft initialized all contacted rows to C4; saving a change to one row could therefore retune the others unintentionally. Unassigned surfaces now remain unassigned.
- Source summaries, first-impact anchors and tuning surface lists are cached outside the playback clock render path. A direct Node reproduction of the previous render work—24 phrase summaries/anchors plus 128 instance summaries—took 568 ms cold and 269–302 ms warm. This exceeds the unchanged 120 ms scheduler guard even before React or graphics work. The corrected UI uses memoized metadata; these CPU measurements are not a claim about rendered frame rate.
- Synchronous validation and persistence stop playback before processing histories. Existing preparation-generation checks continue to invalidate stale asynchronous work.
- A successful write to one memory collection cannot hide a failure in the other. Import and collection warnings retain storage failures rather than replacing them. The most-recent-phrase banner disappears when that phrase is removed.
- Cross-library source checking compares the shared Phrase Library against the Intent draft and saved compositions, including same physical line IDs with different capture data. Whole-workspace export validates its transfer envelope before download. A session larger than that envelope is explicitly directed to separate composition and original-phrase exports, rather than producing an import that its own validator will reject.
- Film captions use an additive mapping from admitted interpreted audio events. The trajectory, contact flashes and stored history remain original. This avoids presenting an original D/E/G caption as the C/D/A interpretation being heard; silent historical contacts remain explicitly labeled as captured pitches.

The two persistent libraries still use separate single-key writes. They do not become an atomic cross-tab transaction through these checks. A failure may leave only one collection persisted; both in-page states remain exportable and the failure is reported. The owner should export before changing preview origins or devices.

An independent focused run passed 32 tests across the new model/audio, collection bridge and existing recorded film suites. It covered immutable captures, original/retuned A/B, first-impact pre-roll, overlap after alignment, quiet and muted sources, old-format imports, bounded memory, interruption, voice cleanup, stereo WAV, and recorded path sampling. This was an integration-stage check, not the final frozen repository-wide result. Additional final checks and exact release authorities are recorded by the director after all lane commits and UI fixes.

The browser's renewed inability to initialize WebGL remains a verification limit. No deterministic audiovisual exporter should be advertised as complete without actual rendered pixels, encoded output and verified synchronization. The export lane's clock/frame schedule proof is useful, but intentionally stops at that boundary. Existing owner enjoyment evidence for the Chamber film remains relevant; it does not establish the new instrument cameras or new tuning captions in rendered use.
