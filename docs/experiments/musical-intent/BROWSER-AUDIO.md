# Browser, audio and transfer verification

Research browser, November 29 2026. This measures an actual desktop browser audio engine and CSS layouts. It is not phone hardware evidence or a listening assessment.

## Actual audio

`audio-retuned.json`, `audio-original.json`, `audio-clock.json`, `audio-stop.json` and `audio-pcm-check.json` preserve concise raw receipts. Both actual OfflineAudioContext renders use the same shared resonance synthesis as playback/WAV:

| Measurement | Retuned | Original surface pitches |
| --- | ---: | ---: |
| Sample rate / channels | 44,100 Hz / stereo | same |
| Frames / duration | 1,124,918 / 25.508344671 s | same |
| Pre-roll | 3.733333333 s | same |
| Physical timeline | 23.108333333 s | same |
| Tail allowance | 2.4 s | same |
| Attacks / maximum overlap | 18 / 6 | same |
| Total oscillator nodes | 86 | same |
| Peak float amplitude | 0.165225297 | 0.165225297 |
| Clipped float / PCM samples | 0 / 0 | 0 / 0 |
| Offline render CPU | 159.0 ms | 177.6 ms |

The PCM files differ in 646,635 sample values, while their lengths and original source histories match. Their first nonzero sample is at physical 3.733333333 s, musical zero. Numerical nonzero times are not perceptual loudness measurements. The last nonzero PCM sample is at 19.913310658 s: the final physical flight continues after its short timber note decays. The exporter preserves that complete journey and the standard tail allowance rather than cutting to the last sound.

Actual live playback completed all 18 attacks with each `scheduled` time equal to its audio-clock `target`; no late event was reported. The common origin includes the unchanged 100 ms buffer. All 86 started nodes finished, no nodes remained active, and the context was released after natural completion. Explicit Stop was checked separately. Unit tests cover timer stalls, suspension, hidden documents, stale preparation, repeat interruption and disposal. No device-wide latency or rendered film synchronization measurement is claimed.

## Editing and memory

Browser checks loaded the editable example silently, switched original/retuned interpretation, saved a composition, edited one Reply Benches surface and exported JSON. The export independently validates with exactly one added assignment (`west-bench`, MIDI57); the other contacted surface remains original and all four complete source records deep-equal the original example. This numerical UI check is evidence, not an owner recipe.

Reload retained the draft and reusable tuning without playback. Opening the independently saved example restored its exact original arrangement. The exported whole workspace independently validates with seven physical phrases and one saved composition. The source histories remain independently stored; no retuned physical line was fabricated. The Phrase Library return link worked. WebGL failure prevented a fresh browser shot/collection and actual world/camera switching; the bridge's successful and failed storage paths are covered by the focused tests.

## Viewports

At 100% CSS zoom, desktop 1363×936 and nested CSS viewports 1280×620, 390×844, 844×390 had an independently scrolling main page and equal main client/scroll widths. The timeline itself intentionally scrolls horizontally on small screens. Essential controls and populated library remained reachable. Keyboard Tab from the final surface selector reached Save new tuning & use here in portrait, with the page scrolling to it. These are CSS viewport checks, not emulated or physical phones.

Screenshots: `studio.jpg` and `portrait.jpg`. Minor browser-discovered presentation fixes remove false pending gain edits from floating-point comparison, label initial library hydration as loading, finish the displayed clock exactly, and put timeline marks on musical zero/four-second boundaries. They do not alter physical or audio plans.

## WebGL and AV boundary

The actual browser displayed `WebGL not supported` in both Chamber Film and live discovery. All seven instrument choices appeared, but firing and camera controls correctly remained unavailable. Actual rendered roof/geometry/readability, draw calls, GPU memory, frame timing and revised film captions therefore remain owner-side verification. Existing owner-positive Film evidence remains valuable; it does not certify this revised presentation automatically.

`film-export-intent.json` verifies 766 planned 30-fps sample times, identical repeated captured-pose digests, full pre-roll and natural-tail allowance against the actual WAV receipt. It contains zero rendered/encoded frames. No complete video exporter or audiovisual synchronization success is claimed.

## Pinned preview check

Opened `https://e0eb86bf-rail-golf.charlesmish.workers.dev/lab/musical-intent` at build `e54fc3378a`. The example loads four sources silently; all four unedited part Apply buttons are disabled, and the timeline marks musical zero correctly. `pinned-studio.jpg` records this final hosted state.

Hosted WAV export has the same frame count, sample rate, peak, silence boundaries and zero clipping. A strict byte-equality check failed: seven of 2,249,836 PCM sample values differ by one least significant bit from the local render. This is retained in `audio-hosted.json`; no bit-identical browser audio claim is made. Exact audio scheduling targets and immutable physical source equality are separate verified properties.
