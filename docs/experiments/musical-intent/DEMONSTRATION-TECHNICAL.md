# After the rain — technical appendix

## Source authority

This is an arrangement of genuine captured Havok performances, not a resimulation or synthetic note sequence. Four tests deep-compare every embedded `line` and `acoustics` object with its final source packet. The original owner Exchange `ChamberPhrase`, including its name and identity, is retained in full. The three newer captures receive descriptive library names outside their unchanged physical/acoustic records.

| Source | Record | Preserved capture build | Source packet |
|---|---|---|---|
| Owner Exchange | `line-098518d0-d44f-406a-8655-af1966e2ffda` | `e5a984d25d` (historical recorded value) | `public/chamber-studio/room-for-answers.json` from PR #94 |
| Reply Benches west | `intent-reply-benches-west-three` | `8543c34ef6d3698a32fe38cc8d4a9e6b4bd6a7f5` | final evidence checkpoint `f844cefbf56f9704b43d222031d9b95641cc6ae8` |
| Reply Benches east | `intent-reply-benches-east-three` | `8543c34ef6d3698a32fe38cc8d4a9e6b4bd6a7f5` | same final evidence checkpoint |
| Rain Court west | `rain-court-west-foundation` | `4397c810ba645f9d7428c0c0527debfcc9c6b3e4` | final evidence checkpoint `3435f333b937e12f885c92d9db49c98d3a59f0ed` |

`demonstration-evidence.json` includes SHA-256 hashes of each serialized `{line,acoustics}` pair and all compiled events. Source pitches, impact intervals, captured gains, acoustic profiles, samples, terminations and world identities are unchanged. The phrase IDs therefore remain the validated identities of their original physical/acoustic data.

## Chosen musical structure

All times in this table are musical seconds. Each clip uses the first captured impact whose interpreted gain is at least 0.02; all first impacts in these four captures qualify, so there are no preceding quiet contacts to account for. The criterion is the same deterministic captured-gain criterion used by the model, not a psychoacoustic audibility guarantee.

| Part | First impacts | Interpreted notes | Level / pan | Role |
|---|---|---|---|---|
| Exchange motif | 0, 8 | C4–D4–A4–D4–A4 | 23% / −0.2 | Repeated question |
| Western answer | 4 | D4–C4–D4 | 31% / +0.2 | Short lower answer |
| Eastern answer | 12 | A4–G4–A4 | 29% / +0.2 | Higher contrasting answer |
| Rain foundation | 0, 16 | C3 | 23% / centre | Opening support and isolated close |

Exchange's three surface assignments are `far-w` → MIDI 60, `near-e` → MIDI 62 and `far-e` → MIDI 69. Both visits to `near-e` remain D4; both visits to `far-e` remain A4. Rain's `rain-west` surface becomes MIDI 48. Each tuning is bound to its source's exact physical world identity. The Reply Benches phrases use their original pitches. All four part transpositions remain zero.

The motif's impact intervals after its first note are 0, 0.558333333333, 0.958333333333, 1.266666666667 and 1.808333333333 seconds. Both replies use 0, 0.591666666667 and 1.25 seconds. These unequal intervals are preserved exactly from the captures; the four-second entrances do not quantize them.

## Placement and controls

The tuned version has **3.733333333333 seconds of launch pre-roll**. Rain launches at physical time zero. The first Exchange launch follows at 2.975 seconds, so both first musical impacts arrive at physical time 3.733333333333. Every source's full launch, flight and terminal state remains available to Film. Six phrase instances occupy four nonoverlapping physical part timelines.

The original-pitch control disables only clip tuning. Its sources, instances, event times, levels and pan are equal to the tuned version. Exchange returns to D4–E4–G4–E4–G4; Rain returns to C4. No physical capture is rewritten.

The launch control changes every anchor to `launch`, keeping the same entrance numbers, repeats, levels, pans and tuning. It has zero pre-roll. Its opening motif first sounds at 0.758333333333 seconds, and the opening foundation at 3.733333333333 seconds: a 2.975-second separation instead of a shared musical entrance. The western and eastern answers first sound at 5.075 and 13.075 seconds. These differences isolate entrance interpretation; they are not new collision results.

All three versions retain **18 attacks**, **86 scheduled source nodes in total**, a **23.108333333333-second physical timeline**, and the unchanged **2.4-second export tail allowance**, giving a 25.508333333333-second render duration. Tuned/original impact placement has a maximum of six attacks overlapping the conservative 2.4-second budget window; launch placement has five. Both remain below the established 36-attack ceiling. Total node count is not concurrent node count or a rendered-performance measurement.

## Reproduction and boundaries

Run `node scripts/musical-intent/demonstration.mjs` to rebuild the three public JSONs and concise raw event evidence from the final capture packets. The script never loads a physics scene and never synthesizes replacement contacts.

Run `node --test tests/musical-intent-demonstration.test.mjs` for:

1. Exact fixture regeneration and unchanged final source records/acoustic sidecars.
2. Complete pre-roll, original contact intervals, physical durations, separated parts and bounded attack plan.
3. Same-surface pitch consistency and pitch-only original/tuned comparison.
4. Equal chosen entrance values with explicitly different launch/impact results.

Four tests pass. The planned event budget and chosen part levels do not measure PCM peak, clipping, perceived loudness or musical enjoyment. Offline audio render, listening and four-view rendered inspection belong to the integrated browser verification, and should be reported separately rather than inferred from these plan checks. No actual-Havok claim is made beyond the preserved source captures and their independent lane evidence.
