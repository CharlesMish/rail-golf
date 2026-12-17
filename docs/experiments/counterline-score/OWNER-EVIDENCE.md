# Owner composition: intake and comparison

Foundation: Musical Intent & Tuning Lab final handoff `e722e9950d86e0943daaff033e20366db6d959c1`; owner-played runtime `e54fc3378a9d54e7e3e93706b372e25a5e400097`.

The supplied **After the rain** is an owner revision, not the earlier demonstration copied under a new label. It retains the original Exchange motif, two Reply Benches answers and sparse Rain Court foundation, changes their spacing, and adds a new seven-impact Rain Court performance to the higher-answer part. The new phrase is recorded at the owner-played build and alternates between two existing Rain Court surfaces, including repeated visits to each. Those repetitions are musical contacts; they need not qualify as additional sport redirects.

The original uploaded JSON is preserved byte-for-byte at [`public/counterline-score/after-the-rain-owner-original.json`](../../../../public/counterline-score/after-the-rain-owner-original.json). It is 259,368 bytes; SHA-256 `05b6df5809ab7599cc68fdd09d80381d5b949b178ca9bc1e48dcfd85ec3a0463`. All four physical/acoustic source pairs from the earlier demonstration remain exactly equal to their earlier records. The fifth source is Charlie's new capture; no trajectory or contact was reconstructed to stand in for it.

The unchanged Musical Intent validator admits the owner arrangement. Independent compilation reproduces the reported placement difficulty: the final note occurs before the previous flight lands, and the following reply requires its own approach flight before its musical entrance. The proposed earlier entrance therefore needs a physical-flight boundary, not a last-note boundary. Full numerical evidence and negative cases are separated in [OWNER-TIMING-TECHNICAL.md](OWNER-TIMING-TECHNICAL.md).

The editable **exact fit comparison** has a distinct identity, `after-the-rain-owner-fit-v1`. It moves only the higher Reply Benches entrance to the earliest legal boundary after the preceding Rain Court flight. The owner's original remains unchanged. No other phrase moves; tuning, gain, pan, repetition, captured acoustics, source records and rate remain the same. This is a placement demonstration, not a claim that reducing that small gap improves the music.

Both public fixtures remain valid Musical Intent v1 documents, so they are independently recoverable in the previous lab. Score imports each as a new additive score interpretation at original rate. Exporting subsequent Score edits uses its explicitly versioned format; the immutable owner file is never rewritten in place.

## Play invitation

Open **Owner's After the rain** and listen before editing. Select the later reply on the part that also contains the longer Rain Court phrase. Compare its visible approach, notes and landing with the preceding journey. Try moving the reply earlier, then use **Fit after previous flight** to hear an exact boundary placement. Undo returns to your previous arrangement. The separately identified comparison is another way to inspect that single edit.

Try a shared beat grid and then free placement. The grid offers a reference; it does not regularize the captured rhythm. A satisfying next choice could be moving the answer, changing one returning surface's pitch, or discovering a different phrase in the world. No new physical material is required to compare these placement methods.

## Evidence boundary

This lane independently validates original records, compiles their timing and acoustic parameters, verifies source equality and tests placement boundaries. It does not claim a fresh Havok reproduction of Charlie's shot, rendered film inspection, measured loudness, listening verification or musical enjoyment. The owner supplied the physical capture and positive play evidence; engineering checks establish how the proposed editing operations preserve and interpret that material.

Regenerate the concise raw report and comparison with `node scripts/counterline-score/owner-evidence.mjs`. The script refuses to run if the byte-preserved original's hash changes. Run `node --test tests/counterline-score-owner.test.mjs` for seven corresponding regression checks, including the new Score preview/fit helpers, exact numeric placement, original-rate audio equivalence, complete negative launch pre-roll and report-only acoustic display precision. Integrated browser/audio verification is reported separately.
