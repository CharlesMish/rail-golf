# Owner timing regression — numerical appendix

These are arrangement measurements of immutable owner-supplied captures. They are not new physical shots or recommended launch recipes. [The spoiler-free invitation](OWNER-EVIDENCE.md) keeps these numbers separate from ordinary exploration.

## Exact reported conflict

Both clips use first-qualifying-impact placement on part `east-answer`. Every impact in the relevant sources meets the existing captured acoustic gain threshold of 0.02 before part gain or mute. This is a deterministic entrance criterion, not a guarantee of perceived audibility.

| Quantity | Seconds |
|---|---:|
| Rain Court source first impact | 2.64166666666666 |
| Rain Court source final impact | 11.97499999999996 |
| Rain Court source terminal elapsed | 12.916666666666574 |
| Rain Court musical entrance | 0 |
| Rain Court musical launch | −2.64166666666666 |
| Rain Court final note in composition | 9.3333333333333 |
| Rain Court landing in composition | 10.274999999999913 |
| Reply Benches approach before first impact | 1.0749999999999986 |
| Earliest Reply musical entrance after Rain landing | 11.349999999999913 |
| Owner's chosen Reply musical entrance | 11.5 |

The exact boundary is `Rain musical launch + Rain source elapsed + Reply first-impact offset`. Decimal 11.35 differs from the computed binary64 result by less than 0.0000000000001 seconds. The comparison retains the computed result without rounding or silently snapping it to a beat.

The new Score helpers reproduce this result independently of the comparison generator: both **Fit after previous flight** and **Fit to gap** return the exact boundary, and directly entered 11.35 is valid. At 120 BPM with half-beat snapping, the nearest grid point to the exact fit is 11.25, which is invalid. Fit therefore deliberately bypasses the grid; snapping a separate proposed drag still previews the real conflict. Previewing does not alter the original 11.5 entrance or any source.

| Proposed Reply entrance | Physical gap after Rain landing | Original validator |
|---|---:|---|
| 11.25 | −0.100 s | Reject: overlapping physical flights |
| 11.35 | approximately 0 s | Accept |
| 11.5 | +0.150 s | Accept |

The last note is about 0.941667 seconds before Rain's landing. Using it as the following launch boundary would overlap the recorded flights. Natural acoustic tails may overlap; the physical-flight rule remains independent of the sound envelope.

## Preserved sources

| Source | Physical line | Recorded build |
|---|---|---|
| Exchange motif | `line-098518d0-d44f-406a-8655-af1966e2ffda` | `e5a984d25d` |
| Reply Benches west | `intent-reply-benches-west-three` | `8543c34ef6d3698a32fe38cc8d4a9e6b4bd6a7f5` |
| Reply Benches east | `intent-reply-benches-east-three` | `8543c34ef6d3698a32fe38cc8d4a9e6b4bd6a7f5` |
| Rain Court foundation | `rain-court-west-foundation` | `4397c810ba645f9d7428c0c0527debfcc9c6b3e4` |
| New owner Rain Court | `line-232d7ffa-327d-4222-a218-0df769c5e1f1` | `e54fc3378a` |

The first four physical/acoustic pairs deep-equal the prior demonstration. The new owner source is `phrase-26ee7c01913ad46d`, captured at `2026-11-30T00:11:21.563Z`, in physical world `rain-court-v1`. Its seven source notes are D4–E4–E4–E4–D4–D4–D4. Its retained `normal-speed` acoustic sidecar has no bank-voice override. The source normal speeds are approximately 13.093, 14.272, 12.222, 10.504, 8.948, 7.603 and 6.513 m/s. These decreasing strikes remain individually meaningful musical events in the record; no new redirect qualification is required or added.

The owner's motif uses C4–D4–A4–D4–A4 through its preserved surface tuning; the sparse foundation uses C3. Both Reply phrases and the new Rain phrase keep their captured pitches. All part transpositions remain zero. The source notes and Hz fields are never rewritten by these interpretations.

## Plan measurements

Both original and exact-fit comparison have:

- Five independent sources, four parts, five clips and seven expanded recorded performances.
- 3.7333333333333227 seconds of full physical pre-roll before musical zero.
- 21.108333333333476 seconds of physical playback; 23.508333333333475 seconds including the unchanged 2.4-second tail allowance.
- 25 scheduled attacks, at most eight in the conservative 2.4-second overlap window, and 117 total scheduled source nodes.
- Original rate 1.00× for every phrase; no internal impact interval changes.

Only the three derived higher-reply attacks and its complete recorded flight move 0.15 seconds earlier. The final foundation still determines total duration. Counts are event-plan measurements, not browser resource measurements or loudness/listening evidence. The 36-attack budget is unchanged.

`owner-evidence.json` contains complete concise source hashes, exact boundaries, positive/negative placements, derived event timings and before/after plan summaries. `scripts/counterline-score/owner-evidence.mjs` reproduces it without creating a physics scene or synthesizing replacement contact data.

## Report precision across supported Node versions

Hosted CI on Node 22.13.0 exposed a final-bit difference in derived acoustic gain compared with local Node 24.22.3: `0.15839369125275798` versus `0.158393691252758`. The physical source bytes, original/acoustic source hashes, exact placement timings and editable comparison were unchanged. This is a report serialization difference, not a different contact, source capture or arrangement result.

The report now explicitly declares 15 significant decimal digits for its derived event `hz` and `gain` display fields. Every other field retains its existing precision. Runtime/audio plans, source captures, original pitches/gains, hashes and the two editable composition files remain unrounded. The byte-exact report regeneration test remains in place; an additional regression checks the narrow display-only precision boundary, full source/runtime equality and a maximum relative display error of 5×10⁻¹⁵. No physics or acoustic-engine code changes were required.

The seven focused owner tests pass on both Node 24.22.3 and official Node 22.13.0. The latter was run with `npm exec --yes --package=node@22.13.0 -- node --test tests/counterline-score-owner.test.mjs`, without changing repository dependency inputs. This confirms exact fixture regeneration across the two measured versions; it is not a promise of byte-identical acoustic math across every JavaScript engine.
