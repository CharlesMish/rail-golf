# Verification — Acoustic Foundry

Development checkpoint, 2026-12-08. Final publication and check receipt will be recorded separately.

## Evidence boundaries

The implementation and its verification were performed in one director session, with separately written validation tests, not by an independent human listening panel. No new physics is simulated by the acoustic layer. All seven instruments, their collision code and captures are unchanged. Existing full repository and Foundry checks are run as regression checks; they do not imply acoustic quality.

Eight focused tests cover immutable sources/derived timings, exact Original plan compatibility, strict additive records and legacy imports, real-versus-missing dynamics, C1–C8 register bounds, actual scheduler graph counts using Web Audio doubles, full-tail resource rejection, level matching, common live/offline adapter, cancellation and full scheduler cleanup. The doubles produce silence; their graph/scheduling claims are not listening or PCM evidence.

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
