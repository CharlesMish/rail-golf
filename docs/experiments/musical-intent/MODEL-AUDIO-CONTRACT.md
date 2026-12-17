# Musical intent: reversible interpretation and full physical time

Foundation: `1605088c9d13642a78e2d2fd6851e74391ae188c` (Chamber Studio director handoff), branch `research/intent-core-20261129`. This lane changes no world, launch, projectile, simulation, contact ledger, captured trajectory, source pitch, captured acoustic sidecar or historical storage key.

## Three additive documents

`rail-golf-musical-intent` version 1 keeps the original Chamber source and part types. Clips add `anchor: launch | impact` and `tuningId: string | null` to the existing start/repetition/interval fields. Complete original sources remain self-contained in every saved arrangement. A separate list holds tuning snapshots used by that arrangement.

`rail-golf-surface-tuning` version 1 binds a named set of `{piece, midi}` assignments to the **exact canonical physical world identity**. The identity is reconstructed and checked by the original Worldcraft validator; arbitrary objects masquerading as an identity are refused. Geometry, voiced object IDs, station, environment, rules, catalog and physics therefore constrain compatibility. Renaming a world or changing the recorded build does not invalidate otherwise identical geometry. This deliberately conservative boundary does not guess whether a changed world is “similar enough.”

Only voiced timber/metal objects are tunable; targets and their bell/thunk roles are excluded. An assignment affects every recorded contact on that object, across compatible captured phrases. Unassigned surfaces retain their original pitches. Tuning applies to **derived audio events**, followed by the existing whole-part transposition. Captured gain, acoustic voice, normal speed, strike interpretation, event order and timing remain original. Source note/Hz fields and acoustic sidecars are untouched and remain independently exportable.

Surface tuning supports integer MIDI 48–72 (C3–C5), including chromatic notes, then the existing ±12 part transpose. These are bounded interpretation controls, not new authored physical voices or a synthesis replacement. Their lowest/highest resulting fundamentals are C2/C6; owner listening is still needed at register extremes. There are at most 24 tunings with 24 surface assignments each. A/B comparison disables surface tuning only; it retains placement, gain, pan and whole-part transpose so the comparison has one variable.

`rail-golf-musical-intent-library` version 1 keeps 24 reusable tuning snapshots, eight saved arrangements and one draft under its own key. The original Chamber Phrase Library continues to own discoverable physical captures. A strict `rail-golf-musical-intent-workspace` version 1 wrapper exports both the Intent library and up to 24 unplaced Chamber phrases. All envelopes retain the 3.6 MB bound. A combined workspace can exceed this bound even when each separate library is valid; export must then fail explicitly and offer individual arrangement/Phrase Library exports, never truncate. `assertIntentSourceCompatibility` checks physical provenance across the two stored collections without imposing this combined export bound on ordinary storage. Invalid, corrupt, oversized, stale or quota-failed saves do not replace existing bytes. The single-key expected-bytes guard is optimistic, not a cross-tab transaction. The UI's two-library save cannot be atomic across keys; portable workspace export is the complete independent recovery artifact.

Historical Chamber compositions/libraries, original Worldcraft Keeps, Counterline recordings/pairs/ensembles and Contact Loops pass through the unchanged Chamber import validators. Old compositions become new interpretations with launch placement and no tuning; the old document is never rewritten. Saved arrangement tuning snapshots are independent of subsequently edited reusable presets.

## What “first impact” means

The deterministic anchor is the **first impact whose captured acoustic interpretation has gain ≥ 0.02**, evaluated through `counterlineRecordedImpacts`, before part level or mute. A muted part keeps its placement. This criterion is not a guarantee of human audibility: the shared engine has minimum partial envelopes, timbre and playback conditions matter, and another contribution may mask an attack. The interface should say “first qualifying impact” and explain the threshold.

Earlier quiet contacts remain in playback, at their original times and gains. Zero-gain contacts remain in their historical source but do not schedule audio, matching the existing engine. A phrase with no qualifying impact cannot use impact placement; it can still use launch placement and preserve every quiet contribution. There is no silent fallback to a different anchor and no quantization.

For each clip, `musicalLaunch = start − anchorTime` for impact placement, otherwise `start`. The complete arrangement receives one `preRoll = max(0, −minimum musicalLaunch)`. Its derived physical launch is `musicalLaunch + preRoll`; the visual musical clock is `physicalTime − preRoll`. A note placed at musical zero therefore retains its whole incoming flight, which appears in pre-roll. Other parts move by the same offset. Quiet contacts may occur at negative musical time and remain present.

Repetitions add the exact original repeat interval to the complete launch and all impacts. No path samples or contact intervals are cropped, shifted independently or stretched. Physical overlap within one part and the unchanged 120-second duration ceiling are checked **after** this translation. If pre-roll makes the physical timeline exceed the ceiling, the arrangement is refused rather than truncated.

`compileIntentComposition` returns the original-source Chamber v1 physical composition, expanded instances, duration, pre-roll and placement summaries. Existing Performance Film can consume this derived composition directly. Film always replays recorded paths; it does not simulate or infer retuned trajectories. The original-film marker pitch labels remain source provenance unless a separate interpretation overlay is deliberately supplied.

## Shared audio lifecycle

`intentAudioPlan` first obtains the original Chamber plan, including captured acoustic interpretation, muted/zero-gain filtering and complete 36-attack admission check. It replaces only assigned derived Hz/note fields. A narrow, code-owned `planCompiler` option lets the existing Chamber live/offline controllers consume this plan. Imported documents cannot supply executable code. Historical callers use the unchanged default planner.

One AudioContext, 100 ms startup buffer, 80 ms look-ahead, 20 ms scheduler checks, 8 ms lateness bound, 120 ms pending-attack interruption bound, common final limiter, source ledger and 2.4-second tail are unchanged. The 36-attack bound is not raised, gain reductions do not evade it, and notes are never silently discarded. Stop, backgrounding, page exit, suspension and disposal stop playback; loading or saving never starts sound.

WAV export schedules the same interpreted events through the same acoustic engine and stereo routes at 44,100 Hz. Frame zero is complete physical playback zero, so pre-roll is present in the file; the startup buffer is not. The report retains pre-roll, exact frames/rate, physical duration, tails, peak/RMS/clipping and source counts. The export snapshots both audio plan and report before awaiting rendering, so editing while an offline render is pending cannot relabel its time origin. Cancellation discards the completed buffer; OfflineAudioContext CPU work cannot be portably aborted.

## Verification boundary

New tests exercise repeated surface identity, byte-identical source/acoustic preservation, original/retuned A/B, canonical-world compatibility, unsupported maps, interpreted gain and quiet-only anchors, global negative musical pre-roll, repeats, translated overlap and duration, old imports, full workspace exports, bounded storage, stale/corrupt/quota behavior, shared real-time clock scheduling, edits during playback/export, complete attack-budget refusal, repeated cleanup, interruption and offline/WAV event parity. Existing Chamber model and audio tests pass unchanged.

AudioContext doubles verify exact schedules, graph routing, serialization and cleanup. Their zero-filled buffers are **not** acoustic or clipping measurements. This lane alone makes no listening, rendered-WebGL, phone-performance or musical-enjoyment claim. Actual browser audio/export/film evidence belongs to the integrated report.
