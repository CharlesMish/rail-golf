# Listening & Articulation — contract

Foundation: PR99 `b2fc6a0076de45fb1aca37810041fb1f4595b638`, owner runtime `314bb113701c2391ce3aafc229f6b4abeaab8f39`. PR100 `e4f789d06e432dbc21a9b92fe27fa4b62a40fcaf` is merged only into this new experimental branch, retaining its independent history. Production remains `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`. Claude's subsequent physical/control work is not included.

## Palette and authority

The owner's preference for Concert Marimba is actual listening evidence. New Rosewood/damping judgements remain hypotheses until owner listening.

- Original capture and `heartwood-marimba-dry-v1`: unchanged synthesis and data contracts.
- `heartwood-rosewood-dry-v1`: exact **Hard rosewood** preset from Heartwood `b034f023e7b22b99f6183cc8436ad9d564f312ca`, `synth.js`, passed to the existing unmodified pass-5 engine. Dry routing, same measured-face-speed response as Marimba. No new envelope shortening.
- `heartwood-marimba-damped-v1`: a separate authored interpretation of Concert Marimba. All initial modal amplitudes, frequencies, contact excitation, strike buffer and attack parameters are unchanged. After 60 ms a shared exponential damper begins, with time constant `clamp(.30*(261.625565/hz)^.12,.18,.50)` seconds. No gate or key-release event is invented. This aims for roughly 1–2 seconds of useful resonance; full mathematical cleanup is longer.
- Bronze Pair and Husk Clap retain their original versioned identities and schedulers. They appear under Experimental / historical in the new studio; imports remain playable when within the unchanged budgets.

For damping, each partial's conservative upper envelope (ignoring attack/rise attenuation) reaches `1e-6 / partial-count` of the common amplitude before a 20 ms retirement fade. Its oscillator and branch disconnect independently. The strike buffer ends naturally; shared nodes remain until the final partial ends. Stop disconnects all remaining branches. The old voices keep their old lifetimes. This does not assert that the reference Marimba's quiet late tail is artistically unnecessary.

## Donor decisions

**Music box not located in the specified authority.** Stem Orchestra `030ef88f26c906359d657a4904947d71a0f2a892` was inspected through README, SOURCES, `src/main.ts`, `src/core/play.ts` (the complete engine factory), `src/ui/app.ts`, `src/ui/panels.ts`, `src/engines/keys.ts` and `src/engines/mochi.ts`. The factory lists no music-box engine; Keys supplies electric/felt and Mochi's bell is part of its supersaw instrument. Repository text search for “music box” returned no matches. This is a bounded missing-authority finding, not a claim about every historical file. No unrelated synth was substituted.

**Optional Glass deferred.** The pinned Hatchery `e85d89827280af7e728bd9718422465188668290` Glass seeds include feedback and pitch contours; Bowl also uses vibrato. The existing fixed Husk extraction intentionally omits those systems. Porting one faithfully would expand adapter scope, and removing them would misrepresent the patch. Owner-designed pitched material can be reviewed later. No additional generic FM engine was added.

## Studio and provenance

`/lab/acoustic-listening` is an isolated composition studio with the existing placement, tuning, rate, six-part Film and Phrase Library components. Playback/WAV use the acoustic scheduler; Film reads that same controller's clock. Per-part voice selection is reversible; Original captured sound is a temporary comparison. Phrase-library “Listen original” remains original. No acoustic field enters physical records or collision materials.

`rail-golf-acoustic-interpretation` v1 remains the portable composition envelope. A new `rail-golf-acoustic-studio` v1 embeds the unchanged Score store plus separate draft and saved-composition voice snapshots; saved voices do not change when the draft is edited. `rail-golf-acoustic-workspace` v1 adds the existing physical Phrase Library for whole-workspace export. Unknown fields/voices, oversized records and conflicts fail closed. Local storage uses a separate key and compare-and-swap; unreadable records are preserved. Voice and arrangement undo share bounded snapshots (16 / 16 MB). Load/import/reload are silent.

The six PR100 instruments and original seven remain in separate discovery collections, both returning to this studio. Geometry, opening setups, identities and historical sources are unchanged. Discovery still uses the instrument's original live acoustics; composition revoicing applies to recorded material. This is deliberately not a live-world material editor.

`/lab/acoustic-listening/audition` offers the original standalone comparison controls plus a selectable Reference A (including Marimba), curated study assignments and a direct load of the local studio draft. The previous `/lab/counterline-acoustic` remains available with its original default comparisons and separate storage.

## Resource boundaries

Unchanged: 36 attacks / 2.4 seconds, 256 concurrent sources, conservative 800 voice graph nodes, 4096 total sources, 180 seconds of full output. Admission still conservatively counts every source for each voice's maximum lifetime; individual retirement makes actual running work lower. No voice stealing. The same shared adapter drives live scheduling and OfflineAudioContext/WAV, with the existing 100 ms clock origin and interruption handling. One offline render at a time; cancellation discards the result but cannot abort browser CPU work.

Matched A/B retains whole-render energy matching, attenuation only, peak at most .8. This is not perceptual loudness matching. No register remapping, note quantization or fabricated face speeds.
