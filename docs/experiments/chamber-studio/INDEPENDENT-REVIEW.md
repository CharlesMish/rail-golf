# Chamber Studio — independent review

Review authority: `9179453a28abe92d1cd20bd3e0483fe88effa5ae` (unchanged PR93 final handoff). This review lane did not author the composition, audio, film, or discovery implementations.

## Starting evidence and compatibility

The owner's `counterline-ensemble (2).json` is the requested performance, not a replacement simulation. The existing `validateCounterlineEnsemble` accepts it and produces identical JSON structure. Its three snapshots identify owner-played build `e5a984d25d`. [The source receipt](owner-source-verification.json) records the original file SHA-256, source identities, capture dates, actual note times and durations. Those numerical details are technical evidence, not the ordinary play invitation.

Exchange retains D–E–G–E–G over 3.6916667 seconds of flight; Hairpin retains G–E–E–G–A over 6.3833333 seconds, including its 25 ms opening pair; Antiphonal Arc retains D–A–C–A–E over 4.2083333 seconds. Each has five musical impacts and six contact-ledger entries. All three include captured face speeds with the `normal-speed` / `tuned-even` profile. The latter applies its even response to all contacts, while its specialized timbre applies only to timber banks. Source validation establishes supported structure and cross-consistency; it does not independently establish a new physics result or subjective listening quality.

The baseline TypeScript check passes. Lint has zero errors and five inherited warnings. A direct pre-build node run passed 721 of 723 tests; its two built-route tests could not load the not-yet-created `dist/server/index.js`. After the production build passed, the two affected files passed all 14 of their tests. No test was changed or disabled. The complete 723 baseline test cases therefore passed across these runs; final integrated verification must run the canonical `npm test` sequence. The Foundry validator also passes its 16 entries / 75 probes.

## Review criteria for integration

- Physical records, acoustic sidecars, source identities and old export formats must remain unchanged. Arrangement gain, pan, pitch and entrances are separate derived metadata.
- A source copied into a composition must remain available after deletion from the library or four-Keep shelf. Failed saves, corrupt reads and stale-tab writes must preserve original bytes and keep the current edit exportable.
- Historical missing acoustic metadata must remain explicit; do not infer old timbre from today's instrument registry.
- Individual audition and film are recorded playback. Restore is a silent setup load followed by a separately committed physical shot. In particular, do not replace Arc's historical path with a new simulation.
- The shared voice's longest scheduled source is 2.32 seconds; the existing 36-attack / 2.4-second envelope is a defensible starting budget. Evaluate expanded repetitions before starting audio. Four independently limited buses would not preserve the original common limiter; all panned parts must enter one final stereo bus.
- Stereo WAV must interleave both channels and use the real shared acoustic engine. The historical `audioBufferToWav` is mono; silently reusing it would discard panning.
- Stop, navigation, suspension and hidden-page transitions must cancel asynchronous preparation as well as active playback. Loading a composition stays silent.
- Film must use actual sampled centers, not reinterpret surface-contact points as projectile centers. Interpolation cannot claim a reconstructed 120 Hz path from the roughly 40 Hz capture. Preserve Hairpin's close impacts independently.

## Integrated data, bridge and acoustic review

The reviewer read the composition model, historical import paths, bridge and audio implementation independently of their authors. The integrated model/bridge/audio tests pass **35/35** at `0a019bf` (with the separately authored UI still uncommitted). A later complete build and test run remains required.

The example `Room for answers` preserves all three owner physical records and acoustic sidecars exactly under independent deep comparison with the uploaded ensemble. It contains eleven phrase instances over 21.475 seconds of physical timelines. Its fourth part is explicitly transposed down twelve semitones in arrangement metadata; the captured E4 record remains E4.

The reviewer independently re-fired that new Descending source through actual Havok. With research fixture metadata held fixed, the complete regenerated physical recording and acoustic sidecar match `workshop-fourth-phrase.json` exactly: one E4 at 0.800 seconds, first-ground termination at 1.675 seconds. The compact serialized recording SHA-256 is `427f7aef704400c1fffed88abf4c80295ab70d924951c883708ff65f8c2a87c8`. No owner historical path was substituted or regenerated for the example.

Source fingerprints cover the entire validated physical recording and captured acoustics; names remain editable outside identity. Conflicting physical IDs are also compared using complete canonical history. Compositions own source copies. Old ensemble imports preserve gain, mute, source order and acoustic sidecars; old unknown acoustic interpretation stays explicitly unknown. A valid historical Contact Loops arrangement can extend past the new Studio's 120-second limit. After review, that case now imports its unchanged sources with an explicit warning, rather than trimming repetitions or rejecting all useful material.

The discovery bridge is opt-in on its separate route. It validates a one-use session request, restores a setup silently, and acknowledges only the same successfully loaded request. The existing live player still requires manual Fire. A completed capture can enter the new 24-phrase library independently of the old four-Keep capacity; tested original shelf bytes remain untouched.

The additive audio routing preserves the old three-argument synthesis call. Four panners feed one final shared limiter. Planning checks the complete expanded arrangement before scheduling any source; a dense four-copy Hairpin case refuses all forty attacks, while muting one part admits the remaining thirty without dropping notes. Stereo WAV uses the shared engine and a separate correctly interleaved PCM16 serializer, leaving historical mono export intact. Review identified a pending-unlock visibility gap; the author fixed it and added tests covering Stop, hidden page, navigation and disposal before async preparation completes.

## Final review disposition

Final integrated verification is complete at `f6d9b6783c671508045c50b6cfbec647a1c4a91d`: production build and 768/768 tests pass, TypeScript passes, lint has zero errors and the five inherited warnings, and Foundry passes 16 entries / 75 actual-Havok probes. [The final report](FINAL-VERIFICATION.md) and [machine-readable receipt](final-verification.json) retain the tested tree and exact preservation audit.

Review requests concerning asynchronous hidden-page preparation, stereo encoding, the shared limiter, overlong historical loops, synchronous persistence during playback, repeated-group editing clarity and isolated film failures are resolved in the audited source. No blocking source finding remains for the experimental owner audition.

Actual rendered WebGL inspection and subjective listening remain explicit boundaries. The director's browser audio/download evidence is separate from the reviewer's headless/source checks; a mathematically framed camera and intact recorded path are not a rendered approval.
