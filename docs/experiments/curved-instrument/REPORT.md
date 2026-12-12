# A curved receiver in the Counterline workflow

Branch `claude/curved-receiver`, start `9c3ace925ef7e7feaa7a0a29a8bd542080255016` (Bow Court, draft PR 106).

**Implemented, not a prototype:** a curved instrument, Answering Bow, goes through the whole musical workflow on unchanged runtime, capture, library, composition and Film code paths:

discover a phrase → collect it into the Phrase Library → restore its setup silently → place it in a composition → replay its captured flight in Performance Film, with the bow drawn as the bow.

**Still research, outside the workflow:** the Bow Court page (`/lab/bow-court`). It is a SpatialLab study with its own shelf and is unchanged. Answering Bow is Bow Court rebuilt in the Counterline format; the study page remains for comparison.

## The contract

`rail-golf-curved-receiver-v1`, defined in `lib/curved-receiver.js` (pure data and geometry; no Babylon, physics or audio).

| | |
| --- | --- |
| Shape | One code-owned shape, `bow`: the Receiving Bow's ten-facet convex prism. Chord 12 m, height 7 m, sagitta 2.5 m. A test checks that its vertices are exactly `receiving-arc`'s `arcMeshData('bulge')`, recentred. |
| Placement | `x`, `z` on the 0.5 m grid, `yaw` in 5° steps, like every catalog piece. `(x, z)` is the centre of its 12 × 2.5 m plan footprint; the crown faces the tee at yaw 0. No lift or tilt. |
| Voice | Required, `{material, degree}` as for plates. |
| Physics | The bank's restitution 0.86 and friction 0.18, from the code-owned spec. Not authorable. |
| Collision | A convex hull built from the visible mesh, in the receiving-arc study's order (flat shading, then hull). What you see is what the ball strikes, and each facet is flat. |
| Ownership | Always fixed (in `rules.locked`). No allowance, no editor dragging, no target or moving bell in a curved world. |
| Opt-in | The world (and its range preset) carries `geometry: 'rail-golf-curved-receiver-v1'`. Instrument documents with a bow are `version: 2`. |

### Refused before admission

`tests/curved-receiver.test.mjs` refuses, with a message, before any Havok body exists: a bow without the world contract; an unknown contract; the contract with no bow; a bow without a voice; author dimensions, restitution or a mesh on a bow; a lifted bow; an off-grid yaw; a movable bow; a bow allowance; a bow overlapping another piece; a bow in the launcher corridor. Instrument v1 with a bow or the contract is refused; v2 without a bow is refused.

Overlap admission uses the bow's bounding box (12 × 7 × 2.5 m), which contains every vertex of the prism (tested). That is stricter than the prism itself, never looser.

## What does not change

- **Existing identities.** The identity string gains a `geometry` key only when the world carries the contract. The test pins the previous world model (`tests/fixtures/legacy-worldcraft-model-9c3ace9.mjs`, copied from `9c3ace9`) and compares identities for all 17 catalog instruments: identical. Every recorded snapshot in the shipped composition and example files recomputes to its stored identity.
- **Older builds.** The pinned previous model refuses a curved world (`unsupported or missing fields`). A curved phrase taken to a build without this contract is rejected, not misread as boxes.
- **Instrument v1.** Validated exactly as before.
- **Performance Film.** Draws catalog boxes as before. For a bow it draws the same triangles the live scene collided with (`metadata.curvedReceiver`, 40 triangles, no collider). An unknown kind in a recording now throws a clear error instead of crashing on a missing catalog entry. Film never substitutes a box.
- **Sound and captures.** A bow's recorded impacts carry acoustic role `bank`, which is what it physically is. The scheduler, recordings, ensemble budget, captured acoustics and surface tunings read it with no change. This is a one-line mapping in `worldcraft-resonance.js` (`resonanceOf`); no synthesis, palette or arrangement code changed.

Other small pass-throughs, each needed by the workflow:

- the range preset carries the field (`lib/worldcraft-range.js`);
- surface-tuning identity reconstruction carries it (`lib/musical-intent-model.js`), so a bow can be retuned in the studio;
- the Worldcraft editor's drag preview refuses non-catalog kinds (unreachable, because bows are fixed, but now typed).

## Answering Bow

`worlds/instruments/curved/answering-bow-v1`, instrument v2. Bow Court's layout in Counterline coordinates: bow (timber D) with its footprint centre at z = 27 m, plates at x = ±7 m (metal C, A), timber walls at x = ±17 m turned toward the bow (E, G). Canonical voices (`bankVoice: null`), face-speed dynamics, as on the Bow Court page.

Validator (unchanged `scripts/instrument-foundry/validate.mjs`, actual Havok at 120 Hz, eight ordinary neighbours): `evidence/answering-bow-v1.json`. The file records `sourceSha` as the parent the measurement ran on; its `sourceHashes` match the committed files.

| Probe | Centre | Neighbours |
| --- | --- | --- |
| Opening, bow then east plate | D4 0.81 s (0.86), A4 1.37 s (0.65) | 8/8 |
| West mirror | D4, C4 | 8/8 |
| Wider east, bow then east wall | D4 0.78 s (0.84), G4 1.50 s (0.74) | 8/8 |
| Wider west | D4, E4 | 8/8 |
| Wall then plate | D4 0.74, G4 1.47, A4 1.69 s | 6/8 |
| Crown | D4 only | 8/8 |
| Over the bow; short of it | silent | 8/8 each |

These are the Bow Court page's phrases, a few milliseconds later because the bow sits 0.25 m farther from the tee on the Counterline grid.

Survey (`../playable-instruments-2/evidence/`): within ±6° and ±0.08 power of the opening, 92 % of shots sound and 23 % relate two pieces; 12 % of one-step neighbour changes give a different sounding phrase. Across the broad sweep the bow is narrow (11 % audible, 1 % relationships): it rewards aiming at it, not spraying shots.

## Verification

- Node (`tests/curved-receiver.test.mjs`): a real Havok shot in the Counterline runtime; packing with `packWorldcraftLine`; capture with `captureCounterlineRecording`; collection with `saveIntentCapture`; restore with `queueIntentRestore` / `readIntentRestore` and `counterlineWorldMatch`; re-firing the restored setup reproduces every impact time; a one-clip score compiles and plans its attacks; a surface tuning names the bow; Film draws the bow from its 40 triangles with no body and disposes every mesh and material; the runtime leaves no bodies.
- Construction history: the same two shots replay bit-identically in a fresh scene, in a scene that has built and disposed another runtime, and with the world's pieces listed in reverse order.
- Headless Chrome (WebGL2, 900 × 560): on `/lab/counterline-playable`, a keyboard aim to yaw 8°, power 60 % played D4 0.78 s, G4 1.50 s; Add phrase to Library collected it; in the composition studio it was placed and played, and Performance Film drew the curved bow and the recorded flight (`screenshots/ab-film.png`); Restore setup returned to the workshop and loaded yaw 8°, 60 % silently.
- Full `npm test` (build + 933 tests) passes at the top of the stack.

Nothing was heard. The headless browser has no audio device; in the studio the ensemble's scheduling watchdog stopped playback, as it does in headless runs (see `../direct-aim/REFINEMENTS.md`).

## Limits and recommendation

- One shape. No concave cup, no other sizes, no lifted bow. Each would need its own measured reason and a contract version.
- A phrase recorded on this branch is unreadable on production until this contract is merged there. That is deliberate: refusal, not reinterpretation.
- Bow Court's page is still the only place where the bow plays with SpatialLab's drag and Space controls *and* the study shelf; Answering Bow plays with Counterline's direct controls instead.

Recommendation: keep the contract this small. If a second curved shape is ever wanted, add it to `CURVED_RECEIVERS` under a new contract version, with the same refusal tests, a Film assertion and a vertex-identity test against its source.
