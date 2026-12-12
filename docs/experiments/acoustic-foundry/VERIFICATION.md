# Verification — Acoustic Foundry

Final report, 2026-12-08. Exact runtime and hosted checks: [publication receipt](PUBLICATION.md).

## Evidence boundaries

The implementation and its verification were performed in one director session, with separately written validation tests, not by an independent human listening panel. No new physics is simulated by the acoustic layer. All seven instruments, their collision code and captures are unchanged. Existing full repository and Foundry checks are run as regression checks; they do not imply acoustic quality.

Nine focused tests cover immutable sources/derived timings, exact Original plan compatibility, strict additive records and legacy imports, real-versus-missing dynamics, C1–C8 register bounds, actual scheduler graph counts using Web Audio doubles, full-tail resource rejection, level matching, common live/offline adapter, cancellation and full scheduler cleanup. The doubles produce silence; their graph/scheduling claims are not listening or PCM evidence.

A synthetic browser calibration separately renders C3/C4/C5 at authored face-speed inputs 4/16/28 twice for each new voice. These inputs are not claimed as captured physical strikes. The UI exposes actual peaks, RMS, complete durations, end silence, repeat differences and wall times. Completion of that study is reported only when obtained from the real browser.

## Actual browser measurements obtained

Chrome OfflineAudioContext, 44.1 kHz stereo, same six-world captured score and its existing mix. New assignments: marimba Exchange/Descending, Husk clap Hairpin, Original Arc/Terraces, bronze Rain Court.

| Metric | Original | New assignment |
| --- | ---: | ---: |
| Musical attacks | 28 | 28 |
| Peak attacks / 2.4 s | 7 | 7 |
| Total scheduled sources | 134 | 222 |
| Maximum running sources (plan) | 33 | 134 |
| Conservative voice graph peak (plan) | 113 | 341 |
| Complete output | 27.008344671201815 s | 52.18721088435374 s |
| Physical arrangement duration | 24.608333333333324 s | same |
| Float peak | 0.15379802882671356 | 0.0987807884812355 |
| Stereo left RMS | 0.005979507544802368 | 0.005868608275545214 |
| Stereo right RMS | 0.005081511163195573 | 0.004271310637043339 |
| Clipped samples | 0 | 0 |
| Offline render, single run | 270.5 ms | 1811.1 ms |

RMS values above use each buffer's own length; A/B matching instead compares total stereo energy over the same zero-padded window. It retained Original at unity and attenuated B by scalar 0.7777348044472742 (about -2.18 dB). The Original peak exactly matches the PR97 recorded browser control.

The first attempted full live run started with the existing 100 ms shared audio clock. The cloud renderer subsequently crashed, coincident with an executor transport interruption. Cause is unproven; that run is NOT claimed as a completed live verification. Further verification must use a stable hosted checkpoint. Offline measurements preceding the failure remain independently observed results.

## Negative cases

Revoicing all six parts as long bronze needs 473 simultaneous sources and 1002 conservative voice graph nodes, despite only seven attacks in the old 2.4-second window. It is explicitly rejected. A repeated bronze arrangement also fails the full-lifetime resource guard. This is why raising the old attack quota would not be a sound integration strategy.

Missing face speed stays unknown; gain is not converted to a fabricated physical measurement. Unknown voice IDs, duplicate assignments, oversized/extra-field records, pitches outside the new-voice range and cancelled renders fail clearly. Matched comparison intentionally attenuates both to silence if either has zero energy; it does not amplify numerical noise.

## Rendering / listening

HTML controls, scrolling, both transport locations, voice selections and the actual A/B render path were observed in the cloud browser. WebGL failed with the explicit existing fallback notice. No rendered Film quality, device output latency, subjective listening, phone frame-rate or perceived loudness claim is made.

## Local regression checkpoint

TypeScript passed. Lint passed with no errors; existing repository warnings and the untouched donor unused-parameter warning remain. Production build passed. Full repository suite passed 910/910, then the additional offline-work exclusion test passed with all nine focused tests. Foundry validator passed all 16 worlds (actual Havok). Subsequent hosted CI checks the final published tree. See `plan-evidence.json` for independently derived event pitches, measured face speeds, full lifetimes, costs and physical/acoustic source hashes; compile timings are Node measurements, not browser frame rate.

## Hosted synthetic calibration — runtime d5da533f28e62001b30801ab95e39487820f3e30

Actual Chrome OfflineAudioContext completed all 27 cases, each rendered twice. Raw export: [browser-calibration.json](browser-calibration.json). No case clipped; largest float peak was 0.2629207968711853. Marimba used 8–14 sources and 11.656–17.639-second complete lifetimes across C3–C5; bronze used 15–19 sources and 22.429–32.454 seconds; Husk used three sources and 0.3147721959272957 seconds. Excitation RMS increased with each tested speed at each register.

Deterministic plans and noise recall do **not** imply bit-identical browser PCM. Maximum repeated-render sample difference was 0.000001911073923110962 for Heartwood and 0.000051499984692782164 for Husk. Heartwood's final 10 ms was zero; the bounded Husk graph had residual below 0.000052 (about -85.8 dBFS) around the stop boundary. Its donor release and 60 ms ending margin are preserved. These findings are reported rather than rounded to exact zeros. The test does not compare live microphone capture against exported audio and does not establish audibility of these differences.

## Hosted live completion, export and interaction

The stable hosted runtime completed the full mixed six-part playback: **28/28 attacks**, target-minus-scheduled error **zero**, no late events, **222/222 sources naturally finished**, zero active sources, zero pending attacks, AudioContext released. Complete duration: **52.187206301363446 seconds**. This supersedes the interrupted local live attempt without erasing it. [browser-playback.json](browser-playback.json) contains the actual exported ledger.

Matched B playback was explicitly started from Film and stopped from the upper transport; both showed the same elapsed state. Matched WAV downloaded as stereo 44.1 kHz, 16 bit, 2,301,456 frames, peak 0.076812744140625 after quantization, zero clipped samples. The JSON export's entire Score object compared exactly equal to the original six-part fixture; only the separate assignments carry revoicing. Save, reload and Load saved restored all assignments silently at zero time. All-bronze selection showed the full-lifetime rejection immediately, disabled assigned playback and retained Original playback.

The existing sextet studio was opened independently. Play beside Film started its original transport; the upper Stop stopped both. A subsequent small UI correction makes the new Film Play button use the exact existing disabled conditions, including an empty composition and density failure. The audition completion label also now takes the exact completed clock value instead of retaining its last animation frame. These changes do not alter the verified synthesis, source plans or rendered PCM.

CSS viewport harness checks at 1280×620, 390×844 and 844×390: controls wrap, the page scrolls to voice assignments, Film and save/export controls, and keyboard Tab from Film Stop reaches Expand film. These are rendered browser CSS sizes, not physical-phone emulation or touch-device testing. WebGL remains unavailable. No human listening or output-device latency verification is claimed.

Final local suite: **911/911 passing**, no skipped tests. Build and TypeScript pass. Foundry: **75/75 actual-Havok shots across 16 worlds**. The hosted runtime's GitHub verify job and Workers preview build both passed. Further documentation-only commits preserve the pinned runtime; see publication receipt.

Final runtime `314bb113701c2391ce3aafc229f6b4abeaab8f39` passed GitHub verify and Workers build. Its acoustic library is byte-identical to the fully measured first runtime. The final pinned page was opened, matched A/B prepared, shared playback stopped without error, and an exported interpretation restored a deliberately changed voice assignment silently.
