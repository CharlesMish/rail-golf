# Listening & Articulation — verification boundaries

Runtime under test: `d7d51dbbccc4fd22c9d0f1a7e13645f864cdbd1e`.
This report separates donor inspection, actual Havok regression, deterministic plan accounting, actual browser audio, and owner listening. No new independent reviewer or subjective listening panel is claimed.

## Automated checks

- TypeScript passed.
- Production build passed. Exact published runtime also passed GitHub **verify** and Cloudflare **Workers Builds**.
- Full repository suite: **922/922 passed**, no failures or skips, using `node --test --test-concurrency=2 tests/*.test.mjs` after the production build.
- Lint: **0 errors, 6 existing warnings** (five repository warnings and one unchanged donor warning). An initial run was killed while the development server was running; the retry after stopping that server passed.
- Existing Foundry validator: **75 actual Havok shots across 16 worlds** passed.
- PR100 six shortlist probe files independently rerun: **374 shots**. Central trajectory hashes matched their submitted evidence; runtime reset and disposal assertions passed. Details and source hashes are in [physics-regression.json](physics-regression.json).

| PR100 instrument | Shots |
| --- | ---: |
| Plain Song | 45 |
| Exchange Departure | 88 |
| Clap Wicket | 54 |
| Open Span | 63 |
| Far Bells | 45 |
| Rain Step | 79 |

The six new focused tests cover exact Rosewood preset correspondence; preserved Marimba attack and modal data; damping and retirement bounds over C1–C8 and three strike strengths; independent partial cleanup at 44.1/48 kHz using graph doubles; unchanged resource admission; immutable source/score records; independent saved and draft voice snapshots; portable workspace round trips; and corrupt/concurrent local-storage preservation. The graph-double checks are not actual browser PCM tests.

The acoustic work introduces no geometry, projectile, gravity, collision or first-ground changes. PR100 physical data and history are preserved. The only shared discovery change is an additional return destination. These regressions support unchanged physical authority; they do not establish rendered device performance or enjoyment.

## Planned cost comparison

Same genuine six-world captured composition, 28 attacks, maximum 7 overlapping attacks under the existing window, 24.608333 s physical extent. Each row assigns the indicated voice to every part.

| Voice | Total sources | Conservative peak sources | Conservative peak voice graph nodes | Full output seconds | Nominal source-seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 134 | 33 | 113 | 27.008333 | 321.600 (upper bound) |
| Concert Marimba | 288 | 215 | 535 | 40.136654 | 3627.866 |
| Hard Rosewood | 292 | 205 | 510 | 37.661125 | 3105.479 |
| Damped Marimba | 288 | 93 | 240 | 27.947187 | 567.169 |

All-Bronze remains rejected: 473 simultaneous sources, 1002 graph nodes, 54.4 s. The actual hosted UI displayed that refusal and disabled B playback. No sources were stolen and no tails were shortened to admit it.

The limits remain 36 attacks / 2.4 s, 256 concurrent sources, 800 conservative voice graph nodes, 4096 total sources, 180 s output. Admission counts each voice's sources for its longest lifetime, even when individual branches retire earlier. The new articulation reduces nominal source occupancy by **84.4%** in this example; this is not a measured 84.4% CPU saving.

Accounting correction: the initial checkpoint counted natural strike-buffer sources for the full voice duration. The corrected aggregate uses the buffer's own natural duration, reducing the natural comparison from 4011.177 to 3627.866 source-seconds. Earlier approximately 86% commentary is superseded by 84.4%. Natural register rows retain their explicitly labelled conservative upper bounds. See [plan-evidence.json](plan-evidence.json) and the reproducible [measurement script](../../../scripts/acoustic-listening/measure.mjs).

Damped Marimba has the same attack, strike excitation, modal frequencies and initial amplitudes as the natural voice. Damping begins after 60 ms, scales smoothly by register, and retires each partial only after its conservative envelope is below its allotted residual threshold. At speed 16, full C3/C4/C5 source lifetimes are 4.351221 / 3.909164 / 3.500620 seconds. This is deliberately longer than the intended one-to-two-second useful resonance: no two-second hard cutoff is imposed.

## Actual hosted browser audio

Actual Chrome AudioContext and OfflineAudioContext were exercised at the pinned runtime. Numeric reports were inspected; no subjective listening or loopback recording was performed.

### Live scheduling and cleanup

All-damped six-part study:

- 28/28 attacks scheduled at their target audio times; no late events logged.
- Common origin included the existing 100 ms scheduling buffer.
- 288/288 sources ended naturally; zero sources needed interruption cleanup and zero remained active.
- Complete output: 27.947186716447067 s. Pending queue zero, controller inactive, context released at completion.
- Starting from the Film transport and stopping from the main transport used the same controller.
- A further pre-roll stop started zero sources, released the context and did not restart automatically.
- Reload was silent and retained all six damped assignments.

The full natural Rosewood run reached the browser's completion state including acoustic tails. Its downloaded detailed source ledger was not recovered after the workspace interruption, so this report does not claim a separately counted 292/292 browser cleanup result.

These observations verify scheduler targets and lifecycle in this browser. They do not measure speaker latency, perceived synchronization, operating-system audio dropouts or physical-device performance. Browser focus/suspension behavior retains prior handling and automated coverage; no new device suspension trial is claimed.

### Offline render and WAV

Stereo, 44.1 kHz, same complete captured composition:

| Voice | Float peak | RMS L / R | Frames | Clipped samples | Observed render time |
| --- | ---: | --- | ---: | ---: | --- |
| Concert Marimba | .0563839003 | .0070873114 / .0056110662 | 1,770,027 | 0 | 2294.8 ms; repeated 2401.2 ms |
| Hard Rosewood | .0669356734 | .0068471113 / .0054123865 | 1,660,856 | 0 | 1996.8 ms |
| Damped Marimba | .0563715026 | .0040835578 / .0032724459 | 1,232,471 | 0 | 1067.0 ms |

Single-run timings are environment observations, not benchmark guarantees. These low peaks reflect the existing composition's mixing and master gain; no gain ceiling was increased.

Matched A/B attenuated Marimba to .9352747773 against Rosewood and .4830601830 against damped Marimba, leaving B at 1 in both cases. Matching uses integrated stereo energy over a common full-tail window, not perceived loudness. It neither boosts individual notes nor changes their captured dynamics.

The downloaded damped matched WAV was actually inspected: stereo PCM16, 44.1 kHz, 1,232,471 frames, 27.94718820861678 s, peak .0563659668, zero clipped samples. Playback and export invoke the same adapter; no sample-exact live loopback comparison was performed.

The complete A/B PCM buffers occupy about 24.02 MB for natural/damped and 27.45 MB for natural/Rosewood before graph overhead or WAV copies. Offline rendering remains serialized. Cancellation discards the result but cannot abort browser rendering work already underway.

### Register and strike calibration

27 synthetic calibration cases (three voices × MIDI 48/60/72 × face-speed inputs 4/16/28), each rendered twice:

- No clipped samples.
- Largest peak: .2629207969 for natural/damped Marimba; .3424176872 for Rosewood.
- Maximum repeated-render PCM difference: 1.909211277961731e-6. Recall was close, not bit-identical.
- Final 10 ms peak was zero for all completed buffers.
- Maximum fraction of energy after 2 s: natural Marimba .0697235027; Rosewood .0385354455; damped Marimba 3.7609344193e-7.
- Damped/natural first-60-ms energy ratios ranged from .9999999238 to 1.0000001728, consistent with the preserved attack at browser numerical precision.

These strike inputs are labelled synthetic calibration, not fabricated historical face speeds. Actual captured events use measured face speed when available; historical sources without it retain the documented stored-gain/fixed-colour fallback.

A sparse two-note Rain Court solo A/B also rendered successfully. Its detailed report was not recovered; no additional sparse metrics are asserted.

## Persistence and usability observations

Actual hosted HTML controls verified:

- Part voice selection; Undo to Original; Redo to Rosewood.
- Save while Rosewood, change draft to damped, reopen saved composition restores Rosewood.
- Six damped assignments survive a silent reload.
- “Audition current studio draft” transfers the local interpretation directly without JSON.
- Changing a voice invalidates the previous matched comparison.
- Whole-workspace and acoustic-interpretation JSON downloads completed.
- Six PR100 choices and their return-to-studio links were visible.

The browser file-picker import check stalled and lost its connection. **UI import was not verified.** Automated strict validation and round-trip tests passed. Desktop controls were operated at ordinary browser settings; no new touch, mobile landscape, keyboard-completion or short-viewport visual sign-off is claimed.

**WebGL initialization failed.** The Film displayed its explicit unavailable notice while audio and editing remained usable. No rendered Film, new instrument rendering, FPS, shadow, GPU-memory or physical-phone claim is made. Actual firing through the hosted discovery UI was consequently unavailable; physical validation above used actual Havok under NullEngine.

## Evidence retention and reproduction

The runtime, tests, contract, owner guide, initial plan metrics and physics regression were published before the stalled browser operation. The subsequent research workspace was replaced. Full local browser downloads and logs were lost; [browser-evidence.json](browser-evidence.json) is a clearly labelled condensed transcription of the measurements already inspected, not a raw trace.

Reproduce the engineering checks with the repository's Node 22+ setup:

```sh
npm run typecheck
npm run lint
npm run build
node --test --test-concurrency=2 tests/*.test.mjs
node scripts/acoustic-listening/measure.mjs
```

The last script reconstructs nominal source occupancy from published source; its restored handoff copy passed Node syntax checking, but was not re-executed after workspace replacement. It is an evidence utility, not a runtime change. Use the pinned audition's diagnostics and report download to reproduce actual browser audio; use its Reference A and per-part B assignments for the comparisons above. Run existing Foundry/probe validators using their documented manifests; the committed physics report identifies the runtime source hashes and case counts.

Remaining acceptance requires owner listening: whether Rosewood contributes useful definition, whether damping creates welcome space without losing body, and whether mixed voices retain expression across the owner's own arrangements.
