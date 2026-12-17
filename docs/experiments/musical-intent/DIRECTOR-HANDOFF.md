# Musical Intent & Tuning Lab — director handoff

## Design assessment

The next useful layer is a reversible musical interpretation of a physical performance. The shot still determines when a surface is reached, how it returns, how strongly it is struck and what happens between sounds. Surface tuning gives those recurring contacts a deliberate harmonic relationship; impact placement lets another performance answer at an intended musical moment without deleting its approach flight.

Both controls are implemented in a separate audition. They preserve a meaningful constraint: returning to the same surface returns to its assigned pitch. There is no per-collision piano roll and no quantized replacement of the physical rhythm. This is a stronger next experiment than another attempt to optimize a spectacular contact chain.

The existing five instruments remain unchanged and valuable. Owner enjoyment of Chamber Studio and its film is established owner evidence. Musical enjoyment of these new controls, this demonstration and the two additional studies remains an owner-play question. Numerical coverage is not an instrument ranking.

## Entry points and authorities

- Draft PR: https://github.com/CharlesMish/rail-golf/pull/95
- Branch: `research/musical-intent-20261129`
- Start: PR #94 final handoff `1605088c9d13642a78e2d2fd6851e74391ae188c`.
- Owner-played ancestor: `761b6067344170703d667277ef0a2bee8d36bd2f`.
- First durable runtime checkpoint: `be0893d584e2307dcc4fcbfb9d634579c516f6f7`.
- Final runtime source: `e54fc3378a9d54e7e3e93706b372e25a5e400097`.
- Pinned preview: https://e0eb86bf-rail-golf.charlesmish.workers.dev/lab/musical-intent — opened and verified at the exact runtime build.
- Route: `/lab/musical-intent`; live discovery: `/lab/musical-intent/discover`.
- Production main remains `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`.

The final documentation commit is identified by the PR head; it does not change the pinned runtime. PR #94, all earlier branches and published previews remain unmerged and unmodified. This PR targets the existing Chamber Studio research branch, not production.

Local tested runtime `e48bd257cf76d9ecb8fa19492609487bc3047dda` and published runtime `e54fc3378a9d54e7e3e93706b372e25a5e400097` have identical complete Git tree `0497679fd56beec71d941f95d706685a93d6259a`. Publication uses the authenticated repository connector, which creates new commit metadata. Physical capture provenance is not rewritten to conceal this distinction.

Two public source authorities preserve the exact complete trees of the independent capture checkpoints and are parents of the published integrated history:

| Capture checkpoint retained in original recordings | Public tree-equivalent source | Complete Git tree |
| --- | --- | --- |
| Rain Court `4397c810ba645f9d7428c0c0527debfcc9c6b3e4` | `5c7a14dc9ae607ca467a79cff8d8f927658133c5` | `8964cd3c3ce28b107985c6a2b049603794804198` |
| Reply Benches `8543c34ef6d3698a32fe38cc8d4a9e6b4bd6a7f5` | `4beb69f588296eea7b356d31194add359279b2da` | `1bd6eb319c1e5cb355227d212a13cd0bab60bcb4` |

## What is playable

**Musical Intent Studio** adds per-surface tuning, exact-layout reusable tuning copies, original-surface-pitch A/B, first-qualifying-impact or launch placement, optional entrance-only beat snapping, part auditions, shared Phrase Library recall, JSON/workspace export and actual shared-engine stereo WAV export. The four-view film remains captured playback; its optional derived captions now follow heard pitches, while silent contacts retain an explicit captured-pitch label. The original Chamber experience remains available.

**After the rain** is an editable, short musical proposal: a returning owner-captured Exchange motif, two actual Reply Benches answers and a sparse Rain Court foundation/ending. It uses four independent views, six physical performances and 18 musical attacks. Original-pitch A/B preserves placement and mix; the separately accessible launch-aligned control preserves chosen entrance values while allowing first notes to arrive at their original offsets. See [DEMONSTRATION.md](DEMONSTRATION.md); numerical construction is separate in [DEMONSTRATION-TECHNICAL.md](DEMONSTRATION-TECHNICAL.md).

**Rain Court** invites high descending arcs into broad, separated ramps. Its useful family is a delayed single or a spaced answer, not maximal note count. Three primary captured families retain their surfaces in all eight immediate ordinary neighbors, and reproduce exactly in the measured fresh/reset/five-world-switch histories. Independent review supplies 135 additional shots. Removing one receiver removes the corresponding continuation. A broad 175-setting grid still has 126 silent shots, and a longer return is fragile. Those are retained limitations, not hidden exceptions. [Invitation/report](RAIN-COURT.md) · [Numerical appendix](RAIN-COURT-TECHNICAL.md).

**Reply Benches** invites a compact change of order: timber-to-metal, metal-to-timber or a return to the first surface. Several short families retain their piece order through all eight ordinary neighbors; an outward answer gains extra returns at one neighboring power step. A wall-only control removes the two-surface relationship. Four representative histories match across reset and visits to all five originals; independent review supplies another 135 shots. Descending already makes useful single notes—Reply Benches is admitted for order and return, not a claim of superiority. [Invitation/report](short-contributions/README.md) · [Numerical appendix](short-contributions/TECHNICAL.md).

Both new instruments use four ordinary validated pieces and distinct versioned physical identities. They are provisional studies in this audition only, not additions to the permanent Foundry reference registry. No new geometry schema, arbitrary physics parameters, scripts, remote assets or musical synthesis engine were introduced.

## Musical and physical integrity

`rail-golf-musical-intent` v1 and `rail-golf-surface-tuning` v1 are additive formats. A tuning binds to the exact serialized physical world identity and existing surface IDs. It changes derived pitches only; each physical source and acoustic sidecar remains independently validated and unmodified. Composition copies retain their own tunings and source records. A saved duet/trio or physical Keep does not become a fabricated combined trajectory.

The entrance criterion is captured acoustic-interpreted gain ≥0.02 before part level/mute. It is explicitly a stable alignment aid rather than perceptual certainty. Earlier quieter contacts remain. When a selected impact is at musical zero, the composition adds full pre-roll to its audio and film clock. Repeat spacing preserves every internal contact interval, and overlap/duration validation runs after musical placement becomes physical launch time. A part permits only one complete recorded flight at a time.

The 36-attack / 2.4-second rolling budget and 100 ms scheduling buffer remain unchanged. Unsupported dense arrangements reject clearly before playback; no note is silently dropped to fit. Surface MIDI48–72 plus existing whole-part ±12 transposition creates a bounded derived C2–C6 range; register extremes require further listening. Original authored instrument pitches are unchanged.

The two stores are separately bounded and use optimistic expected-byte checks. Cross-store physical provenance is checked before writes. They are not a multi-key database transaction; a partial storage failure is disclosed and memory remains exportable. Whole-workspace transfer has a 3.6 MB validation bound, so a sufficiently large session may require individual composition/source exports. No old keys or corrupt bytes are silently replaced.

## Evidence

- Production build and full repository suite: **798/798 pass**, no weakened tests. TypeScript passes; lint has zero errors and five inherited warnings. Foundry validates 16 entries and 75 Havok probes. Accepted instrument/probe documents pass authoritative validation. See [FINAL-VERIFICATION.md](FINAL-VERIFICATION.md) and its final-candidate addendum.
- The independent reviewer directly reproduced 270 additional actual-Havok shots across the two studies and verified source/physics hashes. Author and reviewer evidence remain separately attributed. [INDEPENDENT-REVIEW.md](INDEPENDENT-REVIEW.md).
- Actual browser OfflineAudioContext renders: 44.1 kHz stereo, 1,124,918 samples per channel, 25.508344671 s including complete pre-roll and tail allowance; zero clipped samples in both original/retuned interpretations. Peak float amplitude0.165225297. Six maximum overlapping attacks,86 total nodes. Live playback scheduled all18 attacks exactly at target audio-clock times, with no late events and no active nodes after natural completion. [BROWSER-AUDIO.md](BROWSER-AUDIO.md) and raw JSON receipts.
- Browser tuning export independently validates with exactly the one edited surface assignment; all four physical/acoustic sources deep-equal the original example. Reload, silent saved-copy restore, original/tuned A/B, part access, Stop and whole-workspace export were checked.
- Desktop and phone-sized CSS viewports at100% zoom scroll normally; populated library and essential controls are reachable. Keyboard access to tuning-save was checked. These are not physical-phone performance measurements.

| Resource measure | Rain Court | Reply Benches |
| --- | ---: | ---: |
| Static bodies ready | 6 | 6 |
| Live dynamic projectile | 1 | 1 |
| Ready meshes | 6 | 8, including height guides |
| Ready materials | 7 | 9 |
| Shadow casters | 5 | 5 |

Simpler controls, repeated fire/reset/switch counts, zero retained resources after disposal and raw build/rebuild timings are preserved in each lane's evidence. NullEngine CPU measurements are not rendered frame rates. Tuning and arrangement playback add no Havok projectiles.

## Boundaries and decisions to defer

The research browser again reports WebGL unsupported. Therefore new instrument camera/readability, actual four-view captions, draw calls, GPU memory and phone performance remain owner-side checks. The owner-positive original film is preserved, but no new rendered-film inspection is claimed. Browser audio measurements are real; musical balance and enjoyment still need listening.

Performance Film export stops at an honest feasibility result: 766 deterministic30-fps frame sample times, identical captured-pose digests on repeated runs, a verified shared-engine WAV clock and complete physical/tail duration. There are **zero captured or encoded video frames**. No functional AV export button is advertised. [FILM-EXPORT-FEASIBILITY.md](FILM-EXPORT-FEASIBILITY.md) and `film-export-intent.json` identify the remaining render/mux/synchronization work.

Prospective trajectory assistance is deferred. The current evidence favors better recall first: existing exact recorded comparison trails can later become an optional same-world overlay. A live speculative preview would need isolated actual Havok and explicit construction-history uncertainty. No prediction is shown as a guaranteed outcome and no speculative simulation touches a live world.

## Director recommendation

Prioritize **surface-based reversible tuning** and **complete first-impact entrance placement**. Together they let discovery supply a physical rhythm and returning relationship while the player deliberately chooses its musical role. Keep these musical interpretations separate from historical physical truth.

The new studies show that useful contrast can emerge from ordinary pieces and different launch intentions. They do not justify a new geometry platform or permanent instrument categories. A future independent round should ask authors for a short physical answer that remains recognizable across neighboring controls and leaves useful space for another instrument, with creative freedom over how that happens. Invite one slow, descending gesture and one compact response as temporary briefs, then judge them through owner play and ensemble listening.

Evidence that would change this recommendation: tuning repeatedly feels disconnected from the visible surfaces; first-impact placement obscures rather than strengthens anticipation; the new studies require recipes despite their measured neighborhoods; or a same-world recorded comparison overlay improves intentional discovery more than another musical control. Owner decisions should precede permanent repertoire registration or production integration.

Start with the [spoiler-free owner guide](OWNER-GUIDE.md). Numerical shot recipes remain in the separate technical appendices.
