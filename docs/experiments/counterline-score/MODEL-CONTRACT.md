# Score & Timing — interpretation and placement contract

Foundation: PR #95 final handoff `e722e9950d86e0943daaff033e20366db6d959c1`. The new score model leaves the original Musical Intent v1, Chamber, Worldcraft, instrument definitions, captured performances, physical authority and acoustic engine unchanged.

## Additive documents

`rail-golf-counterline-score` v1 retains the same independent physical sources, parts, surface-tuning snapshots and clip identities. It adds a composition `grid` and a per-clip `rate`. Original Intent imports convert to rate 1 and a 90 BPM reference with snapping off; the original document is never rewritten. Existing physical, pair, ensemble, Contact Loops, Chamber and Intent imports continue through their original validators. The new Score library uses its own storage key; historical keys remain independent.

The grid is 30–240 BPM, four beats per bar, with whole-beat, half-beat, quarter-beat or eighth-beat subdivisions. BPM changes only the reference ruler. Existing entrances, intervals and recordings retain their precise seconds. Snapping affects an explicitly moved entrance only. Changing view between beats and seconds does not change snapping mathematics. Musical zero is bar one; negative time is preserved physical pre-roll.

Rates are bounded to 0.80–1.25×. These modest limits are an experimental scope choice, not a measured claim of optimal musical usefulness. Every captured contact offset and trajectory time is divided by the same rate. Pitch, surface identity, captured gain, incoming velocity and acoustic profile remain original unless the existing reversible tuning/part controls explicitly interpret them. Resonator decays are not shortened or stretched. Repetition intervals remain **arrangement seconds**: changing rate does not secretly move later repetitions. Conflicts are disclosed.

A score is not an adjusted physical recording. Its sources remain independently valid and exportable; no source terminal time, point, collision event or acoustic sidecar is rescaled. A compiled plan contains original-source routing metadata with no clips plus explicitly derived instances (`playbackRate`, scaled start/end). Film and audio use those derived instances. The metadata-only empty-clip Chamber object is never offered as a physical performance export.

## Placement mathematics

For rate `r`, source first qualifying impact `a`, chosen entrance `s`:

- Launch-anchored musical launch: `s`.
- Impact-anchored musical launch: `s − a/r`.
- Musical impact time for captured event `t`: `launch + t/r`.
- Musical landing: `launch + captured terminal elapsed/r`.
- Repetition `n` adds `n × interval` to every derived time.
- One common `preRoll = max(0, −earliest musical launch)` translates the complete arrangement to a nonnegative playback clock.

The first-impact anchor remains the existing captured acoustic-interpreted gain ≥0.02 criterion before mute/part gain. Earlier quieter contacts are preserved. This is not a guarantee of perceived audibility. Last-impact displays use the last positive-gain interpreted source contact. Acoustic-tail markers use the unchanged conservative 2.4-second allowance after that contact; they are not a new flight or a guarantee of perceptual silence at an earlier point.

Same-part recorded flights may meet exactly but may not overlap; acoustic tails may overlap. The existing 1e−9 second floating-point tolerance is retained. Full pre-roll and all scaled flights must fit the unchanged 120-second bound. Four parts, 24 sources, 64 clips, 128 expanded performances and 16 repeats remain the limits. No source is removed, shortened or moved to make an invalid edit legal.

## Preview, fit and commit

`prepareScoreEditing` validates historical data once per committed score and caches acoustic impact/anchor metadata. Pointer previews perform only bounded arrangement arithmetic and cheap attack counting; they do not revalidate large trajectory histories. A strict model validation still runs when an edit is committed or imported.

A preview returns the actual proposed score, derived times and explicit conflicts even when same-part placement is invalid. Numerical edits and pointer movement use the same helper. Exact fit operations deliberately bypass grid rounding:

- **Fit after previous flight** chooses the preceding same-part flight by launch order and places the selected block at its exact landing. It preserves the complete repeated bundle and reports any subsequent conflict.
- **Fit to gap** searches at or after the proposed entrance for the earliest position where every complete repeated flight fits. It never moves other blocks. A self-overlapping repeated bundle cannot be repaired by moving it.

Timing/schema validity and audio admission are separate. A physically nonoverlapping score can still be too dense to play. Preview exposes `audioAdmissible`, `audioError` and the transformed 2.4-second attack overlap. It remains editable, matching the previous Intent workflow. Playback/WAV refuse over-budget arrangements before scheduling any source and never discard notes. The 36-attack budget is applied **after** rate transformation; gain reduction does not evade admission, while explicitly muting a part does.

The owner revision reproduces the supplied difficulty: Rain Court's final note is 9.3333333333333 s, its flight lands at 10.274999999999913 s, and Reply Benches approaches for 1.0749999999999986 s. Exact fit therefore places its impact at 11.349999999999913 s. 11.25 s conflicts. Both the hand-entered decimal 11.35 and exact-fit value are valid under the inherited tolerance. The original owner JSON is preserved separately; the comparison has a new identity.

## Persistence and boundaries

Score memory has the same 3.6 MB bound, eight saved compositions, 24 reusable tunings and one draft. Workspace transfer combines a Score library with the existing bounded Phrase Library; the combined envelope may exceed its export bound even when separate stores fit. Exports then fail explicitly instead of truncating. Source-ID and physical-line-ID conflicts are checked across saved scores, draft and shared phrases. Saves use expected-byte optimistic concurrency checks; corrupt, stale or quota-failed storage is not overwritten.

Restoring every rate to 1× may create a genuine flight conflict in an arrangement fitted tightly at a faster rate. Original-rate comparison therefore reports that conflict instead of silently shifting entrances. Tuning A/B retains timing, rate and whole-part transpose. The root UI supplies bounded undo for committed arrangement edits; preview does not write storage or create undo history.

Focused model tests cover source preservation, rate-one audio parity, scaled pre-roll/landing/repeats, exact boundaries, grid-only tempo, preview/commit agreement, fit operations, pitch interpretation, original-rate conflict, additive import, storage limits/CAS/corruption/quota and prepared previews without trajectory reads. Audio graph doubles establish scheduling and cleanup, not listening, rendered WebGL or physical-phone performance. See the independent review and browser report for their separate evidence.
