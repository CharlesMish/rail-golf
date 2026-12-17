# Score & Timing — independent review

Foundation: Musical Intent handoff `e722e9950d86e0943daaff033e20366db6d959c1`. This review is separate from the model, timeline and film authors. It examines recorded interpretation and editing; it does not claim fresh Havok captures, listening, rendered film inspection or owner enjoyment.

## Independent baseline reconstruction

The supplied owner composition is distinct from the earlier example. Using the unchanged Musical Intent compiler and audio planner, it has seven expanded physical performances, 25 audible attacks, a maximum of eight attacks within the existing 2.4-second window, 3.733333333333323 seconds of pre-roll and 21.108333333333476 seconds of complete physical playback before the natural-tail allowance.

The new Rain Court phrase on the higher-answer part ends at musical time 10.274999999999913 seconds; its last musical impact is at 9.3333333333333 seconds. The eastern Reply Benches source takes 1.0749999999999986 seconds to reach its first qualifying impact. Its exact fit-after entrance is therefore 11.34999999999991 seconds. The existing owner's 11.5-second placement is legal; 11.25 is not. The boundary is set by the complete preceding flight, not its last note or acoustic tail.

This is a useful counterexample to treating impact-aligned blocks as MIDI notes: the silent approach and physical departure remain part of the same recorded performance. The proposed interface should expose both the chosen musical entrance and the occupied flight interval.

## Review criteria

- The default rate must reproduce the previous tuned event plan exactly, with original physical and acoustic records intact.
- Rate transformation must precede the unchanged attack-budget test. Natural resonator tails remain measured in playback seconds.
- Preview and strict commit must agree on overlap, full flight duration, repeats, negative launch pre-roll and floating-point boundary tolerance.
- Grid changes must affect reference marks and explicit snapping only.
- Tuning and part transposition must determine the displayed pitch, including a visibly muted contour when the audio planner omits a muted part.
- Undo must be bounded by bytes as well as edit count, and edits must stop playback before expensive validation.
- Loading, restoring, importing, navigating and returning from suspension must not start playback.

## Performance boundary

On this Node environment, ten baseline owner-composition model compilations took approximately 30–77 ms each; ten audio-plan compilations took approximately 42–58 ms each. These are CPU measurements, not rendered frame rates. They support caching validated source metadata for pointer previews and preventing full source validation on every transport tick.

## Final verification

`node --test tests/counterline-score-review.test.mjs` passes **9/9** independently authored tests. These add evidence beyond the implementation lanes:

- **96 proposed placements** combine three playback rates, both entrance anchors, eight nearby entrance settings and one/two-performance bundles. Every preview agrees with strict commit validation, including complete derived instances, duration and pre-roll.
- A two-performance bundle is tested against two fixed flights. A gap that fits only its first performance is refused; the earliest complete fit preserves both existing flights and every original source.
- All **25 owner audio events** at rate 1 are deep-equal to the previous Intent planner after removing the new explicit rate metadata. The original owner JSON and all physical/acoustic source objects remain unchanged.
- The owner's new seven-impact Rain Court capture is checked at 0.80×, 0.95×, 1×, 1.10× and 1.25×, with two repeats. Every impact interval and flight duration follows the uniform rate; pitches and source times remain exact; the chosen repeat entrance interval remains 17 seconds.
- Four actual dense Hairpin sources separated by 0.1 seconds exceed the attack budget at 1× but admit all 40 attacks at 0.80× with maximum overlap 36. This tests that admission happens **after** the time transformation. The preview keeps physical editing possible while separately reporting an unsupported audio arrangement; it never silently drops notes.
- Surface tuning plus part transposition agrees with the audio planner. Muting removes audible events while leaving the pitch contour available for inspection.
- Twenty BPM/subdivision combinations leave audio events unchanged. Snapping affects an explicit proposed entrance only.
- Legacy conversion preserves complete sources, the new storage key leaves prior Intent bytes alone, stale writes are refused, conflicting recorded histories are rejected across libraries, and invalid rates do not write storage.
- Fitting applies pending rate and repetition changes. At0.80× the eastern Reply entrance fits at 11.61875 seconds; at 1.25× it fits at 11.135 seconds. Both retain the prior Rain Court landing boundary 10.275 seconds.

The final cached-placement implementation, including prospective attack-budget counting, was sampled 1000 times on the owner arrangement. One-time preparation took 51.7 ms; pointer-preview computation took median 0.0081 ms, 95th percentile 0.0333 ms and maximum 0.4691 ms in this Node run. This does not establish browser painting or phone performance.

## Findings raised and resolved

The review raised several integration defects before publication:

1. Original-rate comparison could fall back to selected rates for part audition or diagnostic WAV export when the unscaled flights overlapped. Playback/export entry points now guard the interpretation error; the main controls and part auditions disable that unavailable comparison.
2. The original-rate comparison initially retained adjusted flight silhouettes. It now uses the derived original-rate score in a read-only timeline, preventing an apparent comparison from accidentally committing rate resets.
3. A pending placement could retain an earlier score snapshot while a separate tuning or part edit committed. Pending proposals now carry their base score identity, disappear when it changes, and refuse stale commits.
4. Exact fit initially used only the committed rate/part/repeats. The fit helpers now accept the complete pending candidate, with a dedicated independent regression.
5. A transient invalid numeric rate such as 0 could create infinite SVG/CSS preview dimensions. Invalid-shape proposals retain their inline validation without rendering impossible geometry.
6. Changing a proposed destination part initially retained the former part's pitch contour. The preview now derives the destination transpose and mute state before commitment.
7. Prospective placement originally reported physical overlap only. It now separately reports the unchanged attack budget before commitment; unsupported audio remains editable and cannot play/export by silently dropping attacks.

These changes strengthen the central interaction: a proposal shows its real consequences, and committing it changes only the chosen interpretation.

## Recommendation and limits

Admit the model and editing implementation to the experimental audition, with the original owner export preserved and the fit demonstration separately identified. This review supports source integrity, timing consistency and bounded editing; it does not establish musical enjoyment or rendered/touch usability. The director's integrated browser, build, repository-suite and owner protocol reports remain the authority for those checks.

Keep four parts and the 36-attack limit. A clearer score and exact fit solve the observed editing difficulty without requiring more simultaneous performances, a new synthesis engine, fresh physics, or arbitrary collision-note editing. Any later ensemble-size expansion needs its own audio and film measurements.
