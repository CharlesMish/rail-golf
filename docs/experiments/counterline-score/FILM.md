# Recorded Film: performance-rate interpretation

Foundation: PR #95, `e722e9950d86e0943daaff033e20366db6d959c1`. Work branch: `research/counterline-score-20261129`. The owner-positive four-view Film remains a replay of immutable captured trajectories, with no Havok instance and no new projectile.

## Clock contract

A derived Score instance carries `playbackRate`, defaulting to 1 for historical Chamber and Musical Intent instances. Its start and end are on the same nonnegative playback clock used by audio. The Film requests captured trajectory time `(playbackTime − instance.start) × playbackRate`, clamped to the source's original terminal time. The original points, contact cuts, world, source pitches and acoustic sidecar remain unchanged.

An impact flashes at `instance.start + originalImpactTime / playbackRate`. Its presentation flash remains 0.12 seconds in playback time; the original impact timestamp remains available as provenance. The age calculation uses the same addition/division order as the audio planner so a contact reached at its exact scheduled timestamp is not lost through floating-point subtraction. Captions identify a rate-adjusted replay and show its launch-relative playback time. Tuning/transposition captions continue to use the admitted audio interpretation.

Natural sound decay is unchanged. A shorter flight therefore does not imply proportionately shorter resonator tails. The audio planner rechecks attack overlap after rate transformation. Film neither fabricates contacts nor changes sport-oriented redirect recognition.

## Measured headless checks

`node --test tests/chamber-film.test.mjs tests/counterline-score-film.test.mjs` passes **16/16** checks: nine existing tests and seven new tests. The actual owner composition is retained in `public/counterline-score/after-the-rain-owner-original.json`. Its five sources, seven instances and 25 admitted audio attacks remain intact at the original rate. Complete physical playback lasts 21.108333333 s, followed by the existing 2.4-second tail allowance; musical pre-roll is 3.733333333 s.

The integrated rate check isolates the owner's new seven-impact Rain Court capture, puts its first qualifying impact at musical zero, and repeats it after its complete replayed flight plus a 0.5-second gap. This is a test arrangement, not an alteration of the owner's original composition or a new recorded physical performance.

| Rate | Preserved approach / pre-roll | One replayed flight | Two-flight physical duration | Complete audio duration | Attacks / maximum overlap |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.80× | 3.302083333 s | 16.145833333 s | 32.791666667 s | 35.191666667 s | 14 / 2 |
| 1.00× | 2.641666667 s | 12.916666667 s | 26.333333333 s | 28.733333333 s | 14 / 2 |
| 1.25× | 2.113333333 s | 10.333333333 s | 21.166666667 s | 23.566666667 s | 14 / 3 |

The checks compare every recorded sample through both repetitions at all three rates, every admitted audio event against its Film flash, preserved negative musical pre-roll, exact consecutive-flight boundaries, source byte equality, and unchanged oscillator pitches and resonator envelopes. The 1.25× example increases the measured rolling attack overlap from two to three, illustrating why the unchanged 36-attack budget must be checked after rate interpretation. Invalid zero, negative and nonfinite rates fail explicitly. Historical omitted-rate playback and explicit 1× playback produce matching activity, samples and flashes.

The existing tests continue to cover contact-bracket stepping, sample-center authority, terminal flashes, all five original instrument camera bounds, display/collision box correspondence and repeated NullEngine geometry cleanup. Focused ESLint checks pass. These are engineering checks; they do not establish rendered quality, listening quality or device performance.

## Resource boundary and future panels

The existing four-panel constant now drives the Film's camera allocation, panel state, rendering iteration and caption count. More than four parts fail clearly at the renderer boundary instead of producing a partially displayed film. This removes duplicated allocation counts without raising the resource limit. The current two-by-two layout, four accent colors, audio attack budget, scene resolution cap and composition part admission remain unchanged. Six or nine parts require separate layout, GPU and audio evidence before admission.

## Export disposition

No new audiovisual export is claimed by this lane. It records **zero newly rendered frames and zero encoded video frames**. Uniform-rate support supplies a consistent pose/event clock for a later actual export, while the shared audio exporter supplies the same derived attack times with complete natural tails. A working video exporter still needs real rendered frames, bounded capture/encoding, container timestamps and end-to-end audiovisual inspection. The integrated browser report distinguishes any newly available rendering evidence from these headless checks.
