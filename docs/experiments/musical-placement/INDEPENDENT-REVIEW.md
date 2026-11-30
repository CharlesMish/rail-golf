# Independent review — Musical Placement & Sextet

Reviewed from PR96 final authority `b49daa25a6b3723f19a45b36a4dad8298e3812d8`. This lane did not author the placement helpers, Score v2, new interface, Film or demonstration arrangements. It added separate adversarial tests and inspected those implementations. Its evidence is headless engineering and source review; the director's browser report is the rendered/audio authority.

## Judgment

The change is a useful continuation of the existing composition model. Musical coordinates convert explicit edits into seconds; the reference BPM remains a ruler. Impact anchoring continues to place the first qualifying captured impact, preserving the complete approach. Repetition remains a collection of complete recorded performances, rather than a loop that crops a flight. The strongest additions are bars/beats spacing, exact-fit versus nearest-grid choice, and reversible separation of grouped repetitions.

Six parts are defensible as a bounded recorded-routing experiment. They do not require six simulations or a larger attack budget. The six-world study contains six independently identified captures and actually has a lower maximum attack density than the four-part owner-source study (7 versus 8 attacks in the unchanged 2.4-second window). This does not establish balance or enjoyment. Keep the existing 36-attack ceiling and judge whether the extra parts supply useful answers and silence, rather than assuming a fuller arrangement is better.

## Independent checks

`node --test tests/counterline-placement-review.test.mjs` exercises:

- Direct 90 BPM / two-bar conversion to `16/3` seconds, bar/beat/fraction round trips across five tempos and four subdivisions, and arbitrary off-grid precision.
- Actual Reply Benches capture at 0.80×, 1× and 1.25×, with its intended impact aligned to bars while launch pre-roll and complete landing remain intact.
- Complete repeated-bundle fitting against fixed contributions; a separate exhaustive oracle compares 36 combinations of tempo, rate, target entrance and nearest/forward search against authoritative candidate previews.
- Separation with exactly equal derived audio events and source bytes, unique clip identifiers and subsequent independent movement. Snapshot history retains the original group.
- Conflicting next-beat duplication, valid later copies, identifier collision and 64-clip overflow. Invalid candidates are disclosed rather than trimmed.
- Explicit Score v2 admission; v1 and Chamber rejection of six parts; invalid extra-part fields, duplicate identities and seventh-part rejection.
- Six sparse parts versus a dense quartet at the existing 36-attack limit; over-budget dense six-part playback refuses instead of dropping notes. BPM changes preserve the complete event list, and rate comparison retains original sources.
- Historical default imports refusing v2 documents, library and workspace envelopes; separate new storage; unchanged old bytes; stale-write and corrupt-store refusal.

The independent file passes **10/10** checks. A combined run with the demonstration, sextet model, sextet audio and sextet Film suites passes **36/36**, with no failures or skips. These are focused checks, not a substitute for the director's full repository build/test run.

The original Score route is unchanged. Its default `importScore` and default storage namespace remain v1-only, even though the new explicit validator understands v2. The new route opts into v2 and its own memory key. Shared Chamber part validation was exported without changing its rules. Audio scheduler and synthesis runtime files remain unchanged. One older unknown-version test changes its rejected value from 2 to 3 because v2 is now deliberately specified; strict v1 and historical-route guards receive additional tests.

## Review findings resolved

1. **Uncommitted fields could survive a reference-grid change.** The parent cancelled the preview, but the child editor retained old local bar/beat or interval text. The new editor reset key covers all lightweight arrangement, part, tuning and grid data, so a discarded preview cannot return through Apply. It excludes large source trajectories.
2. **Unit display could lose numerical precision.** The new fields use the round-trip `String(number)` representation. Switching seconds/beats/bars changes only the view; an untouched field is not reconstructed from rounded display coordinates. Explicit musical edits use the shared conversion helper.
3. **Six-panel caption layout depended on successful WebGL initialization.** An independent resize observer now updates caption layout even when the renderer is unavailable. Quartet remains 2×2; sextet uses 3×2 in landscape and 2×3 in portrait.
4. **Invalid duplication needed a useful repair path.** Candidate preparation retains strict source/schema admission while allowing a conflicting placement preview. The added copy has its own ghost and nearest-grid operation; the original committed contribution remains unchanged. Strict composition validation still controls commit.
5. **An invalid copy's contour could use the wrong tuning or escape the displayed register.** Its fallback now starts from the selected contribution's contour before applying destination-part transpose, and the shared pitch range includes invalid operation ghosts. Valid and invalid previews therefore use the same absolute pitch comparison.

The Film lane additionally found an exact-clock binary64 contact-boundary case: an inverse rate calculation could display the pre-contact sample while flashing the corresponding impact. Its presentation-only correction uses the original contact time only when the derived scheduled timestamp matches exactly; nearby arbitrary frames are not quantized. The original path and contact records remain untouched.

## Remaining limits and owner questions

No rendered six-view WebGL or listening claim comes from this review. NullEngine construction and cleanup counts are not GPU frame-rate evidence. Source-derived event counts do not establish perceived loudness. The director's actual browser measurements should be read separately.

The interface deliberately offers an exact physical fit and a nearby musical-grid fit. Neither silently moves other material. This distinction should remain visible. Duplicating copies one performance after the group's final entrance; it does not silently copy an entire repeat bundle. Separating is an explicit reversible operation. Additional tempo-conforming, note editing or larger ensembles are unnecessary for this audition.

The meaningful owner question is whether choosing two bars, hearing the result and then discovering a missing physical answer now feels natural. If the controls obscure that loop, simplify their presentation before expanding the arrangement system.
