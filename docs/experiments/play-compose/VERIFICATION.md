# Play & Compose — integration verification

## Conclusion and boundaries

The integrated workflow is verified through both actual Havok/NullEngine tests and a local Chromium/SwiftShader UI run. The latter discovered a new Answering Bow phrase with drag and Space, collected it, arranged it, tuned its surfaces, assigned Rosewood, saved, rendered the curved Film, completed playback, restored the original setup silently, exported a workspace and imported it back through the UI with exact data equality.

This is engineering and rendered software-browser evidence. No subjective listening or physical-phone performance claim is made. The hosted research browser could not initialize WebGL and later timed out; the rendered checks below use a local production build. Claude's slower-device watchdog concern remains open. No scheduling threshold was relaxed.

## Source audit

See [PUBLICATION.md](PUBLICATION.md) for exact parent/runtime SHAs and the pinned preview. PR103 and PR109 have a real two-parent integration checkpoint; PR109 contains PR107 and PR108. The common ancestor is PR100. The only textual merge conflict was the discovery component, but the audit found an additional semantic issue: Listening Studio's prefix-based restore routing did not recognize Claude's new collection path. The integrated route mapper covers all 18 main instruments and two research comparisons.

The acoustic scheduler, voice implementations and acoustic store are unchanged from PR103. The curved receiver, physical runtime, recorded Film geometry and live ensemble watchdog are unchanged from PR109. Routes parameterize the existing studio/audition rather than adding another playback engine. The direct-control component still has exact controls, set-power and timed-charge modes, cancellation and its prior-path comparison.

## Automated checks

- Full repository suite: **952/952 passed**, zero failures, cancellations or skips. Run after the production build with `node --test --test-concurrency=2 tests/*.test.mjs`.
- TypeScript passed. Production build passed. Lint: zero errors, six existing warnings.
- Exact published runtime: GitHub `verify` and Cloudflare Workers build succeeded.
- Four new integration tests passed, then passed again after correcting the test's direct-control helper argument from a world entry to its actual world. This correction changes no application code or expected physical output.
- Foundry validator: **75 actual Havok shots / 16 worlds**, passed.
- Claude collection regression: **432 actual Havok shots**, including ordinary neighbors and negative probes, compared with the supplied evidence.

| Instrument | Shots | Central and neighboring paths |
| --- | ---: | --- |
| Answering Bow | 72 | exact hash match |
| Ricochet Hall | 63 | exact hash match |
| Open Span, Far Floor | 99 | exact hash match |
| Cloister | 90 | exact hash match |
| Rain Garden | 108 | exact hash match |

Surface identities, pitches and timestamps match exactly. The largest gain difference was 1.3877787807814457e-16. The new comparison script allows only a 1e-14 gain tolerance for floating-point evaluation differences; paths, surfaces, pitch and time remain exact. No earlier test, engine rule or acoustic coefficient was weakened. Negative cases remain in [collection-regression.json](collection-regression.json); a reproduced silent miss is not counted as a musical success.

The integration test takes a fresh Answering Bow Havok capture through the actual capture/library bridge, surface tuning, 0.9× playback rate, octave transposition, all three preferred voices, save/load, portable workspace validation, silent restore and re-fire. The physical path and performance reproduce exactly. Voice changes retain original sources and measured face-speed provenance. Film uses the bow's actual triangle data, has no physical body, samples original flight time at the selected musical rate, and disposes all meshes/materials. The pinned older world validator rejects the curved record; an unknown future geometry contract also fails closed. Owner After the rain imports with Original assignments. Dense all-Bronze negative remains refused by the unchanged acoustic limits.

## Actual rendered workflow

Local production build, Chromium 158 headless with SwiftShader, no audio device. Its footer is `df50debd60-dirty`: the pre-publication merge checkout used to build the candidate. That local merge has the same tree as published integration `fc63cc0`; local feature commit `f2d883c` and published runtime `7d2d23b` have the identical tree `8d63afc7091b06039a701be9ff6abec5c9d18bb5`. The runtime files have not changed since that build. Final handoff changes only evidence, guides and test utilities. This is not a claim that the hosted binary itself was rendered by this fallback.

Observed at 900 × 650:

1. Answering Bow loaded with WebGL. A real pointer drag moved yaw from 4° to 5°. Holding/releasing Space in Set power mode fired a genuine shot at 55%.
2. It ended on first ground and recorded D4 then A4 (approximately 0.817 and 1.392 seconds). These are a newly discovered neighboring shot, separate from the shipped opening capture.
3. Add phrase to Library collected it. Returning to the integrated studio showed the confirmation, latest phrase and library count 1.
4. Use latest phrase → Place phrase retained 0.817 s negative launch pre-roll. The contacted bow/east surfaces were tuned to C4/G4 and the part assigned Hard Rosewood. The source record still contains D4/A4.
5. Save composition preserved the interpretation. Film visibly rendered the curved bow and the recorded flight. Playback reached its complete natural-tail state (12.90 s).
6. Restore setup returned to `/lab/play-compose/discover`, selected Answering Bow, restored yaw 5° / elevation 16° / power 55%, and displayed its silent-restoration state. No fresh shot was launched.
7. Export whole workspace produced a real downloaded JSON. After clearing only this isolated test browser's generated data, pasting that file through Import pasted JSON restored the exact studio object and exact phrase array. The UI reported a silent load. This verifies the paste-import path; the operating-system file picker was not exercised.
8. The separately identified Bow and answer study loaded with three acoustic assignments. Film showed the bow, hall and far-floor structures. Playback was observed at 1.40 s and completed at 15.56 s with natural tails.
9. Starting from the Film Play button and stopping from the top Stop button returned both views to Stopped at 0.06 s. They control one transport.
10. The integrated matched-audition page loaded the current studio draft directly, retained all three voices and completed matched A/B rendering. Return/discovery links stayed in `/lab/play-compose`.

Evidence: [browser-capture.json](browser-capture.json), [browser-roundtrip.json](browser-roundtrip.json), [browser-film.json](browser-film.json), [browser-acoustic-measurements.json](browser-acoustic-measurements.json). The captured test workspace contains genuine physical samples, not a predicted path. It is retained as technical evidence, not another recommended composition.

![Recorded curved Film, software rendering](study-film-software.png)

At 390 × 844, discovery had no horizontal page overflow; Fire, Set power, Stop and Overview were visible and accessible. The restored bow and launch direction were visible. At 844 × 390, Film Play/Stop could be scrolled into view and stayed within the page width. These are viewport checks, not physical touch-device verification. A complete keyboard-only journey and all phone orientations are not signed off.

![Portrait discovery, software rendering](discovery-phone-software.png)

A two-second idle Film requestAnimationFrame sample at 900 × 650 gave 121 samples, median 16.7 ms, p90 16.7 ms, maximum 16.8 ms. This narrow idle observation is not an active six-view benchmark and does not contradict Claude's reported first-shot interruptions at larger software-rendered sizes. Watchdog behavior still needs real-device observation.

## Acoustic output and budgets

Bow and answer contains three independent real captures, eight attacks, maximum three overlapping attacks, and 10.641667 seconds of physical arrangement. Voices are natural Marimba, Hard Rosewood and damped Marimba. Full output is 15.558664 seconds, 81 total/conservative peak sources and 205 conservative peak graph nodes. No limit changes: 36 attacks / 2.4 s; 256 concurrent sources; 800 conservative graph nodes; 4096 total sources; 180 seconds full acoustic output. The composition retains its existing musical-duration limit separately.

Actual OfflineAudioContext, stereo 44.1 kHz, integrated study:

| Interpretation | Frames | Duration | Float peak | Clipped samples | One observed render |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 575138 | 13.041678 s | .1083845794 | 0 | 209.3 ms |
| Assigned palette | 686138 | 15.558685 s | .0448231064 | 0 | 462.9 ms |

Matching retained Original at gain 1 and attenuated assigned voices to .9069467677 (about −0.85 dB). It is whole-render energy matching, not perceived loudness normalization. These timings are single software-browser observations, not device guarantees. Both PCM buffers together occupy about 10.09 MB before graph, application and export copies.

A separately downloaded unattenuated study WAV was inspected: stereo PCM16 / 44100 Hz, 686138 frames, 15.558684807256236 seconds, peak .0447998046875, zero clipped samples. SHA256 is in [wav-evidence.json](wav-evidence.json). The WAV file itself is not committed. Live and offline use the existing same adapter; there is no microphone/loopback comparison or sample-exact live-output claim.

Full natural completion was observed for the new Rosewood phrase and three-part study. This pass did not separately instrument every browser oscillator's disposal; graph/ledger cleanup, interruption and admission are covered by existing acoustic tests plus the physical/Film cleanup assertions. Prior PR103 measured source-cleanup evidence remains separately attributed in its reports.

## Physical resource observations

NullEngine runtime-only measurements, excluding presentation, launcher, trails and shadows:

| Instrument | Static bodies | Dynamic bodies at rest | Meshes | Materials | One build CPU sample |
| --- | ---: | ---: | ---: | ---: | ---: |
| Answering Bow | 7 | 0 | 7 | 7 | 37.28 ms |
| Ricochet Hall | 8 | 0 | 8 | 7 | 5.80 ms |
| Far Floor | 6 | 0 | 7 | 8 | 6.10 ms |
| Cloister | 10 | 0 | 12 | 9 | 6.85 ms |
| Rain Garden | 11 | 0 | 14 | 10 | 3.56 ms |

All reported bodies, meshes and materials returned to zero after runtime/scene disposal. These are the existing Claude structures, not new geometry costs introduced by integration. No new GPU memory or shadow/draw-call comparison is claimed.

## Reproduction

Use the repository's Node 22+ setup, then:

```sh
npm run typecheck
npm run lint
npm run build
node --test --test-concurrency=2 tests/*.test.mjs
node scripts/play-compose/validate-collection.mjs
```

`make-study.mjs` records fresh actual Havok captures and writes new build provenance; do not casually overwrite the shipped example when reproducing validation. The four integration tests re-fire its source setup without replacing the fixture. Numerical recipes are in capture/probe evidence, kept separate from the owner guide.

The rendered fallback used the standard production server and external browser automation; it introduced no test hook into the shipped application. The retained browser JSON, screenshots and downloaded measurements are the evidence. No subjective musical approval is implied.
