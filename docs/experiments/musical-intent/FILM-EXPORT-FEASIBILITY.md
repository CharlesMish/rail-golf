# Performance Film export: bounded feasibility result

The owner's successful four-view Film playtest is positive rendered and experiential evidence. The existing Film is preserved. **This session does not establish a working audiovisual exporter.** A fresh research-browser check again reported `WebGL not supported` after loading the actual *Room for answers* composition. No rendered frames, encoded performance movie or end-to-end audiovisual synchronization result can be claimed here.

The useful result is a reproducible clock and captured-path check, plus a precise next proof. There is no new export button, renderer replacement, dependency, physical simulation or fake-picture movie.

## Source authority

- Lane origin: `1605088c9d13642a78e2d2fd6851e74391ae188c`, the final Chamber Studio handoff.
- Branch: `research/intent-export-20261129`.
- The control is the unchanged `public/chamber-studio/room-for-answers.json`, containing the historical owner Exchange, Hairpin and Antiphonal Arc recordings and the measured Descending response.
- The control's audio receipt is the **previous session's actual browser** `docs/experiments/chamber-studio/offline-initial.json`. Reusing that receipt does not mean audio was freshly rendered by this lane.
- [The raw control result](film-export-control.json) records composition, source and receipt hashes. No original records were edited.

## Measured control

| Check | Result | What it establishes |
| --- | --- | --- |
| Physical arrangement | Four parts, 11 recorded instances, 21.475 seconds | The existing composition and its complete flights remain intact |
| Existing offline audio | Stereo 44,100 Hz, 1,052,888 frames, 23.875011338 seconds | A precise existing audio-file duration, including the 2.4-second tail |
| Planned visual sampling | 717 requested frames at 30 fps; frame `n` requests `n / 30` directly | No cumulative render-delta clock drift |
| Visual range | First request 0 s; last request 23.866666667 s; final frame ends at 23.9 s | The complete sound is retained; the final still image can extend 24.989 ms beyond it |
| Repeated sampling | Three identical pose digests; 2,868 path queries per pass; unchanged source/compiled-plan bytes | Deterministic requests to the existing recorded-path sampler |
| Sampler cost | About 20 ms for all three passes in this run | CPU bookkeeping only; not a render or device benchmark |
| Encoder availability | FFmpeg 7.1.5; H.264/AAC and VP9/Opus encoders installed | Possible local encoding tools; no encoded audiovisual proof |
| Actual picture/encoding checks | Zero rendered frames, zero encoded frames | WebGL remains the blocking boundary |

The paths retain their original samples: 149 Exchange, 257 Hairpin, 170 Arc and 68 Descending samples, with a maximum interval of approximately 25 ms. The unchanged sampler interpolates captured centers only across free-flight brackets. Collision brackets step between captured centers instead of inventing a smoothed rebound. At 30 fps a 25 ms-separated pair may share one picture; it remains two independent audio attacks. More video frames would not add missing physical samples.

Nine existing Film tests pass, including all five original instruments' camera fits, matching display geometry, zero physics, contact-bracket behavior, immutable source histories and repeated NullEngine cleanup. Those checks do not establish new rendered appearance, draw calls, frame rate or export memory use.

Five deliberately altered input-copy checks also fail as intended: a 100 ms tail crop, a written-in 100 ms live buffer, a mismatched physical duration, a missing captured timestamp and pre-roll beyond the physical arrangement. The concise rejection receipt is [film-export-negative.json](film-export-negative.json). These are validation negatives, not media measurements. TypeScript and the new script's lint check pass.

## Reproduce the clock/path check

From the repository root:

```sh
node scripts/intent/measure-film-export.mjs
node --test tests/chamber-film.test.mjs
```

The script also accepts three paths: a Chamber or Musical Intent composition, its corresponding actual offline-render receipt, and an output report. For Musical Intent it calls the established intent compiler before sampling. It checks that the audio and Film agree on physical duration and launch pre-roll. It refuses an empty composition, mismatched duration, cropped tails, a written-in 100 ms live startup buffer, missing timed trajectories, or more than 30 seconds including tails. The short limit is for this proof, not a new restriction on Studio compositions.

The receipt is supplied evidence, not cryptographic verification that a WAV was rendered correctly. A future integrated export must create the PCM and report together using `renderIntentAudio`, rather than accepting an unrelated receipt as export authority. A matching duration alone cannot establish matching notes or timbre.

## Musical entrance alignment and the export clock

Frame zero and audio sample zero must both mean **compiled physical time zero**. When an impact is placed at musical zero, the complete launch pre-roll appears before that musical origin. The conversion is `musicalTime = physicalTime - preRoll`. Do not crop the lead-in, shift only the audio, or show a negative-time frame as the start of a conventional media file.

The audio should be produced once through `renderIntentAudio` and its shared resonance engine, with the chosen reversible tuning. The Film continues to read the immutable source trajectories and normalized physical placements. It must not use a newly simulated shot, original unshifted placements or retuned source copies. The 100 ms live browser preparation buffer belongs to interactive playback only; it is absent from offline media.

## The next actual short export proof

Use a WebGL-capable environment to export a short, four-view composition at a fixed even resolution such as 1280×720. Render each frame explicitly at `n / 30`, from the same compiled plan used by the offline sound. Capture real pixels immediately after rendering, with an intentional drawing-buffer/readback strategy and backpressure. Verify that shaders and geometry are ready before accepting the first frame. Abort clearly on context loss, cancellation or an unsupported source; do not omit a pane or silently skip frames.

Mux the complete shared-engine PCM with those pictures. Inspect encoded packet timestamps, decoded frame count, decoded audio duration and codec priming/padding. A successful file must retain every planned frame, every audio sample through the natural tail and the intended common zero; codec delay must be accounted for rather than guessed. Inspect a short contact visually and audibly against the same event's timestamp. Measure render/readback/encode time, peak memory and repeated cleanup. Keep only a bounded number of raw frames in memory; 717 uncompressed 1280×720 RGBA frames would be about **2.64 GB**, before any other allocation.

`canvas.captureStream()` plus `MediaRecorder` may be a useful later real-time option, but it is not evidence of deterministic frame export under throttling. The installed local FFmpeg is an encoding opportunity, not a hosted browser capability. A browser-native encoder/container choice remains a separate decision after a real short proof succeeds.

**Disposition:** preserve the owner-approved Film and finish the musical-intent work. Do not add an unverified video-download promise to this audition. Revisit this small export proof in an environment that can render the existing four instrument views.
