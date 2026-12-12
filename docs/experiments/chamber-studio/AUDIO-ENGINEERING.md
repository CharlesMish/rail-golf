# Chamber audio: engineering boundary

Starting authority: `9179453a28abe92d1cd20bd3e0483fe88effa5ae` (PR #93 final handoff). This lane depends on the additive Chamber composition model. It changes no physical runtime, instrument, historical recording, acoustic sidecar, or old player default.

## Playback contract

`chamberAudioPlan` validates the composition, expands whole-phrase repetitions, applies its captured acoustic interpretation, then copies impacts into arrangement time. An explicit part transpose multiplies pitch by `2 ** (semitones / 12)`; it never rewrites the source pitch or history. Original internal contact intervals, including coincident attacks and 25 ms repetitions, remain intact. Part gain and mute apply to this derived arrangement only.

The controller uses one AudioContext, a 100 ms startup buffer, 20 ms scheduler checks and an 80 ms look-ahead. The film clock returns `AudioContext.currentTime - audibleOrigin`; the startup buffer is excluded. A scheduler interruption over 120 ms **while attacks remain unscheduled**, or an attack over 8 ms late, stops the entire playback explicitly. It does not quietly omit notes or catch up with a burst. Once all attacks are on the audio clock, delayed UI work cannot move their timing: already-scheduled tails finish naturally and a delayed cleanup check reports completion. Completion is never reported with unscheduled attacks. Suspension, page hiding, navigation, Stop and disposal also invalidate pending audio preparation. Nothing resumes automatically.

An active playback is a validated snapshot. Editing a part or source selection should stop it before another explicit Play. All scheduled source nodes are tracked independently by part and retired on completion or interruption; the context and stereo routing nodes are closed/disconnected. The library and saved compositions are not audio contexts and do not autoplay when restored.

## One shared synth and one final limiter

The only shared-engine addition is optional routing: the existing three-argument `scheduleImpact(context, when, impact)` still follows its original path. Chamber passes a fourth output node. Each part's StereoPannerNode feeds **the same original final resonance limiter input**. Oscillators, partial ratios, strike colour, deterministic noise, envelopes, acoustic interpretation, and the limiter curve remain unchanged. This avoids four separately limited voices being summed after their limiters.

The unchanged limit is **36 attacks in any half-open 2.4-second window**. The longest supported source stops at 2.32 seconds; each attack starts at most six source nodes, so this bound implies at most 216 overlapping resonant source nodes. Four part panners and the existing two-node final bus are additional fixed routing costs. Muted and zero-gain parts consume no attacks. Nonzero quieter parts still count; lowering a gain does not hide a resource overflow.

The complete arrangement is checked before playback or export. Four copies of the existing actual-Havok dense Hairpin fixture require 40 attacks and are refused. Muting one part admits all 30 remaining attacks. There is no voice stealing or silent note dropping. Default part gain is 0.25, with the existing 0.45 maximum; owner listening remains necessary for balance.

## WAV and measurement

Offline export invokes the **same `scheduleImpact` engine** and stereo routing at 44,100 Hz. File frame zero is composition time zero; the live unlock buffer is not written as leading silence. The file retains the longest physical flight and a full 2.4-second tail. The returned report includes per-channel RMS/peak, float peak, clipped-sample count, frames, duration, attacks, overlapping attacks, source-node starts and render time.

Unlike the rolling live scheduler, OfflineAudioContext pre-schedules all accepted attacks. Its allocated node graph can therefore exceed the 216 simultaneously sounding source bound; the returned total `sourceNodes` makes that cost visible. At the model's 120-second maximum, the 122.4-second stereo float buffer is about 43.2 MB and the PCM16 WAV about 21.6 MB, before graph and temporary allocation overhead. These are payload calculations, not measured process-memory or tablet results. Short exports should be tested before treating maximum-length renders as a mobile feature.

Chamber has its own stereo PCM16 interleaving serializer. The existing historic mono WAV helper remains unchanged. WAV cancellation discards the result and releases nodes after render completion; OfflineAudioContext has no portable operation that aborts the CPU render itself. UI must not advertise instant render cancellation.

`measureChamberAudio` supports actual browser offline measurement. `measureChamberClock` is an explicit **audible** diagnostic using real browser AudioContext/rAF and reports schedule targets/observations, frame intervals and source cleanup. Such measurements are not listening judgements or proof of tablet performance.

## Lane verification

Focused tests cover immutable unquantized derivation, semitone limits, the four-Hairpin refusal and muted admission, the exact 36/37 boundary, ordinary scheduling variation, completion tails, unlock cancellation, suspension/background/interruption, repeated context cleanup, default shared-synth compatibility, one final limiter, stereo PCM interleaving, offline scheduling parity and cancellation. Existing resonance and Counterline ensemble tests, including actual-Havok solo/duet/trio physical equivalence, pass unchanged.

Unit-test AudioContext doubles establish control flow, routing and exact scheduled values. Their zero-filled output is **not** an audio measurement. Actual rendered audio, real browser clock results and listening findings belong in the integrated verification report; this lane alone does not claim those checks.
