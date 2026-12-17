# Musical placement and repetition contract

Foundation: PR96 handoff `b49daa25a6b3723f19a45b36a4dad8298e3812d8`, new branch `research/musical-placement-sextet-20261130`. These helpers author a reversible arrangement of captured performances. They neither run Havok nor edit a physical record, individual impact, tuning assignment or acoustic sidecar.

## One clock, several useful entry formats

Saved `start` and `interval` remain full-precision JavaScript numbers in **seconds**. Musical coordinates are explicit editing conveniences at the composition's current reference BPM:

- Bar 1, beat 1 is musical zero; four beats make one bar.
- Entrance seconds = `((bar − 1) × 4 + beat − 1 + fraction) × 60 / BPM`.
- Repeat seconds = `beats × 60 / BPM`, or `bars × 4 × 60 / BPM`.
- At 90 BPM, two bars converts directly to `16 / 3` seconds; there is no hand-entered six-decimal approximation.
- Fractional beats remain available, with the inherited whole/half/quarter/eighth-beat grid. No individual collision is quantized.
- Bar zero and negative bars can describe preserved approach pre-roll. Actual entrance validation retains the existing nonnegative entrance bound.

Unit selectors and coordinate readouts must not rewrite an untouched stored number. They display a conversion; only an explicit edit applies the converted value. Ordinary binary64 arithmetic can differ by an ULP on an arbitrary seconds→coordinates→seconds round trip. Boundary normalization in readouts is limited to machine precision and is never written back automatically. Seconds entry and exact-fit operations preserve the original unrounded value.

Changing BPM changes the ruler and future conversions only. It does not move existing starts, repeat intervals, impacts or recorded paths. There is no persistent beat lock or tempo-conforming operation in this study.

## Anchors, repeat spacing and fitting

Coordinate placement changes the clip's selected entrance. For an impact-anchored phrase this is its first qualifying musical impact, **not** its launch. The whole approach remains before it, including negative musical launch time. Rate transformations continue to divide captured contact/path offsets uniformly; natural synthesis tails remain unchanged.

Repeat spacing has an explicit snap operation independent of the automatic entrance-snap toggle. It snaps the interval to the chosen beat subdivision. It does not alter the first entrance or any within-phrase contact interval. A spacing shorter than the complete replayed physical flight remains a disclosed conflict.

Nearest-grid fitting searches for the closest entrance at which **every complete repeated flight** fits. Equal-distance ties go later. A separate forward option searches only at/after the candidate entrance. Search uses a validated prepared context and is strictly bounded by the existing 120-second duration and 30–240 BPM / maximum eighth-beat grid: at most 3,841 nonnegative ticks including zero. It tests cheap flight intervals first; the authoritative preview confirms each admitted candidate. No historical path samples are read during this search.

The candidate's part, anchor, rate, repetitions and spacing all participate. The global pre-roll and complete replay ceiling are included. A group overlapping itself cannot be repaired by moving it; that case receives a specific spacing error. No valid grid placement is invented when the timeline is exhausted. Existing exact fitting remains available between grid points.

“Valid” retains the established distinction: physical/schema-valid arrangements are editable, while audio admission remains a separate reported condition. The unchanged limit of 36 attacks per 2.4-second window can refuse playback/WAV even for a nonoverlapping physical score. Grid search never drops notes, reduces gains, mutes another part or changes that budget.

## Duplication and separation

**Duplicate** creates one new performance after the selected group's final entrance, at the next beat boundary, next bar boundary or chosen positive interval. It does not recursively duplicate an entire repeated group. The new block inherits the source, selected anchor and musical interpretation. Pending controls apply only to the new copy; every committed existing clip, including the original, stays unchanged.

A nearby beat/bar may precede the original flight's landing. That is a real invalid proposal, not permission to crop the source. The preview retains the new copy's full ghost, launch/impact/landing, conflicts and audio admission. “Fit copy to nearest grid” then moves **only that new copy**. Apply remains governed by strict whole-score validation.

**Separate repetitions** uses the committed group. The interface requires pending edits to be applied or discarded first. It replaces the group with independent single-performance clips at exactly `start + repeat × interval`. The first clip retains its ID; later clips receive unique bounded IDs. The physical source, tuning, rate, anchor, part and all event/flight placements remain unchanged. The original grouping is recoverable through ordinary arrangement Undo.

Both operations return proposed scores, never write storage, and never mutate the input context. Existing 64-clip, 128-expanded-performance, 16-repeat and storage bounds remain enforced. Identifier collisions are handled explicitly. Version 1 and version 2 scores use the same placement semantics.

## Evidence and limits

`node --test tests/counterline-placement.test.mjs` covers:

- Exact two-bar conversion, subdivisions, negative pre-roll coordinates, malformed inputs and arbitrary off-grid binary64 round trips.
- Impact anchoring at 0.80×, 1× and 1.25×; unchanged physical/acoustic source data.
- Original owner Rain Court / Reply Benches conflict and exact fit, compared with the nearest legal musical grid.
- Nearest-grid agreement with exhaustive authoritative candidate previews for 18 ordinary owner entrance/rate combinations, plus tie, forward, self-overlap and exhausted-duration cases.
- Duplicate conflicts retain full ghosts; strict commit rejects them; copy-only grid repair leaves the original unchanged.
- Split audio-event equality at all three rates, independent subsequent editing, generated-ID collisions and clip-count overflow.
- Six-part helper compatibility and a physically valid dense case that still refuses audio at 40 overlapping attacks against the unchanged 36 limit.

The owner timing details remain in the separate previous [technical appendix](../counterline-score/OWNER-TIMING-TECHNICAL.md). Original owner capture bytes are not modified by this work.

Prepared nearest-grid CPU measurement in Node v24.22.3, using the owner score at 240 BPM / eighth-beat grid, pending higher-answer rate 0.80×, 20 warmups and 200 calls: median **0.336 ms**, p95 **0.639 ms**, maximum **6.208 ms**. Each call varies the proposed entrance by an ordinary 0.01-second increment. This measures CPU helper work only; it is not browser frame-rate or physical-phone evidence. Reproduction:

```js
const score = intentToScore(owner);
score.grid = {bpm:240, subdivision:8, snap:false, view:'beats'};
const context = prepareScoreEditing(score);
for (let i=0; i<220; i++) {
  // Measure performance.now() around this call; discard first 20 samples.
  nearestScoreGridPlacement(context, 'higher-answer', {
    start:11.25 + (i % 13) * .01, rate:.8,
  });
}
```

These tests establish timing, provenance and bounded editing behavior. They do not establish musical enjoyment, rendered Film quality, output-device latency or touch-hardware usability.
