# Browser verification — Counterline: Score & Timing

Local integrated audition, Chrome cloud browser, ordinary 100% zoom. This is actual rendered HTML/CSS and actual Web Audio evidence. It is not owner listening, physical-phone performance, or WebGL Film verification. Final hosted check is recorded in the director handoff.

## Arrangement interaction

The original owner composition loaded as seven performances / 25 attacks, including the new seven-impact Rain Court capture. Its submitted JSON is separately preserved byte-for-byte. The screenshot supplied by the owner was inspected as context for the former dot-only timeline.

- Eastern Reply entrance 11.250 produced an immediate inline conflict and disabled Apply. Its preview showed launch 10.175 and preceding landing 10.275; stored position remained 11.500.
- Fit after previous flight previewed entrance 11.350 / launch 10.275. Apply committed it. Undo restored 11.500; Redo restored 11.350. No other phrases moved.
- A native pointer drag 39 px at 38 px/s moved that entrance by 39/38 s. A subsequent leftward drop that overlapped Rain Court was rejected with inline feedback; the committed clip stayed in place.
- At 120 BPM, explicit half-beat Snap changed pending 11.350 to 11.250 even with automatic snapping off. The conflict remained visible; it was not silently repaired or committed.
- Pending rate 0.80 followed by Fit produced 11.618750 / launch 10.275 and retained the proposed rate. Rate, fit and exact numeric editing therefore use the same physical-time boundary.
- A focused move handle accepted ArrowRight and moved by 0.010 s in free placement. The large Earlier/Later controls provide the same bounded action.
- Original-rate comparison displayed the original 3.733 s pre-roll and disabled arrangement editing. Selected-rate editing remains separate. If restoring1× would overlap, the UI explicitly labels the retained selected-rate display and disables interpreted playback/export.
- Save, reload and reopening recovered the arrangement silently. Undo history is visit-local. A downloaded Score JSON retained all five original physical/acoustic source objects, tuning snapshots and part settings exactly; the only tested change was a clip rate.

Portrait 390×844 and landscape 844×390 were inspected through the explicit CSS viewport comparator; desktop was also inspected directly and at 1280×620. The page and selected-phrase editor scroll; fields and buttons fit the portrait width. The timeline intentionally has its own horizontal scroll. These are CSS viewport tests with mouse/keyboard, not touch-hardware or device emulation. Portrait selection and vertical scrolling were exercised. A physical-phone touch drag remains an owner check.

## Actual browser audio

Both renders used the real OfflineAudioContext and unchanged shared resonance engine, 44.1 kHz stereo PCM16 WAV. Full pre-roll, original pitches, uniformly derived attack times and the 2.4 s natural-tail allowance were retained. No listening assessment is claimed.

| Test interpretation | Higher reply 1.25× after a free drag | Foundation 0.80×, owner placement restored |
| --- | ---: | ---: |
| Frames/channel | 1,036,718 | 1,115,087 |
| WAV duration(s) | 23.5083446712 | 25.2854195011 |
| Complete replay duration(s) | 21.1083333333 | 22.8854166667 |
| Pre-roll(s) | 3.7333333333 | 4.6666666667 |
| Attacks / maximum overlap | 25 / 8 | 25 / 8 |
| Total source nodes | 117 | 117 |
| Peak float amplitude | 0.2000907958 | 0.2000907958 |
| Clipped samples | 0 | 0 |
| Offline render CPU wall time(ms) | 184.8 | 225.8 |

Downloaded WAV headers independently matched frames, channels and sample rate. The two measured SHA256s were `09d2fd2127cf1288a30f08b95442958f9749f141dd796567b054468e4ef7ad28` and `69ec3cccffb2d3226f00bda5f6d9557b7e136c0b72b81755627a773a586f44fa`. Browser-context PCM need not be bit-identical on another device.

The 0.80× foundation arrangement also completed through the live scheduler: 25/25 attacks scheduled at their exact AudioContext targets, maximum target/scheduled difference 0 s, zero late events, 117 finished nodes, zero active nodes, zero pending attacks, context released. Complete playback elapsed 25.2854166667 s with the unchanged 100 ms startup buffer. These are scheduling and cleanup measurements, not acoustic-output latency measurements.

## Rendering/export boundary

Both the preserved baseline and the new audition report `WebGL not supported`. Film pose/time/caption correspondence is covered by deterministic recorded-data tests; no rendered Film, GPU timing, video frame capture or encoded audiovisual export is claimed. This session does not advertise a video-export button. Existing four-view Film remains available on supported browsers. No new geometry or physical simulation was introduced.
