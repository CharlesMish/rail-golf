# Browser verification — Musical Placement & Sextet

2026-11-30, Chrome cloud browser, local frozen runtime `cf4ac679b190d8dbc80de267e56645456bd7284f`. HTML/CSS and actual Web Audio evidence; WebGL initialization fails on both the historical control and new route. No rendered physical Film, output-device latency, listening, physical-phone or GPU-rate claim is made.

## Interactive placement

- Two bars at 90 BPM displays `5.333333333333333` seconds; changing units shows eight beats and the same exact seconds.
- Reducing the motif repeat to one bar immediately exposes the complete-flight conflict and disables Apply. The committed arrangement remains unchanged.
- With automatic entrance snapping OFF, explicitly snapping 5.5-second repeat spacing to a half-beat grid produces `5.666666666666667` seconds, leaving the first impact at musical zero.
- Duplicating the motif at the next bar proposes an 8-second musical entrance, correctly conflicts with the preceding full flight, and shows a separate red ghost. Fit copy to nearest grid proposes 9.333 seconds (displayed); Apply adds only that copy, Undo removes it.
- Separate repeats preserves both entrances. Moving the second independent contribution changes only that performance. Two Undo operations restore movement and then the original repeat group.
- Changing reference BPM from 90 to 120 changes the repeat display from 2 to 2.6666666666666665 bars, while physical launches remain -0.758 and 4.575 seconds and flight ends remain 2.933 and 8.267 seconds.
- Saving a sextet and reloading retains six parts and the saved item. Audio remains uncreated, idle, with zero scheduled events. Explicit Stop during pre-roll leaves no active nodes; the pending count is an audit count of unplayed events, not a running queue.
- Original-rate comparison renders the selected 1.25x motif at 1x without changing the stored interpretation. Tuning, original pitch comparison and part controls remain inherited.

Additional hosted/local interaction checks:

- Hairpin placed at bar 3 at 90 BPM previews its first impact at 5.333 s, with launch at 4.542 s and flight end 10.925 s. Its approach is not mistaken for the musical entrance.
- The owner exact-fit comparison rejects an 11.25-second entrance inline. With entrance snapping enabled, **Fit after previous flight** still proposes the exact between-grid boundary `11.349999999999913`, preserving launch `10.275` seconds. Snapping does not silently override exact Fit.
- Keyboard ArrowRight moves the selected contribution and Undo restores it. Browser JSON export is Score v2 with six independent sources; source, tuning and part objects compare exactly equal to the fixture after arrangement edits.

## Actual audio

Raw evidence: [browser-audio-evidence.json](browser-audio-evidence.json). OfflineAudioContext uses the existing shared acoustic engine at 44.1 kHz, stereo.

| Measurement | Four-bar quartet | Six-world sextet |
| --- | ---: | ---: |
| Rendered duration, full pre-roll and tails | 21.508344671201815 s | 27.008344671201815 s |
| Frames | 948518 | 1191068 |
| Attacks / peak 2.4 s overlap | 25 / 8 | 28 / 7 |
| Source nodes | 117 | 134 |
| Float peak | 0.20009079575538635 | 0.15379802882671356 |
| Clipped samples | 0 | 0 |
| Offline render wall time, single run | 184.7 ms | 345.4 ms |

These are different arrangements, not a controlled part-count performance benchmark. WAV duration rounds up to a complete sample. Source timing and rate expectations are additionally verified in automated tests.

Full live sextet playback ran for 27.008333333333322 seconds, including natural tails. All 28 attacks used the exact target audio-context time (maximum scheduled-minus-target error zero); none were late. All 134 nodes finished naturally; all six routes report zero active voices, no pending attacks, and no retained AudioContext. The common scheduling delay remains 100 ms. This establishes scheduling behavior, not loudspeaker onset or perceived synchrony.

Changing the motif to 1.25x retains 28 attacks and overlap seven. Its complete arrangement duration remains unchanged because a different part ends later. WAV has zero clipped samples; switching the original-rate comparison restores the 1x receipt and original channel RMS. No source capture is rewritten.

An earlier development reload interrupted playback after 20 attacks: active nodes were cleaned and no stale playback resumed. The final natural-completion run was made after code freeze. Automated fake-clock tests cover suspension and interruption deterministically; real device suspension is unverified.

## Layout and usability boundary

Inspected the ordinary desktop view at browser zoom 100% and the code-owned CSS viewport harness at 1280x620, 390x844 and 844x390. Portrait placement fields, repeat controls, Apply/Discard, fit operations and receipts wrap and remain reachable through scrolling. Short landscape and desktop views retain scrolling through all six part controls. Timeline horizontal navigation stays in its own scroller. These are CSS sizes, not touch-hardware or phone performance emulation.

The physical six-view Film displays an explicit WebGL-unavailable notice. Its fallback labels distinguish upcoming physical launch from musical entrance. A separate NullEngine study checks six cameras, clock/path correspondence, four/six switching and disposal; it cannot establish actual rendering quality. Owner-side landscape/portrait framing and listening remain necessary.
