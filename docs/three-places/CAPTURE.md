# Three physical voices

Each opening fires a real shot. The same physical setup works in ordinary play. Resonance listens to the shot without changing the bodies, impulses, termination rules or notebook. The three maps share C, D, E, G and A. They use register to make the return from a roof to a terrace audible.

| Yard | Default voice | Musical landmarks |
| --- | --- | --- |
| Timber Courtyard | Hard Rosewood | Treads descend E5, C5, G4. Their supporting stacks answer one octave below. The mill columns climb along the wall. The skip pad rings on the actual kick. |
| Exchange Yard | Concert Marimba | The original map keeps the dock low, walls and loading areas in the middle, the canopy and roofs high. |
| Autumn Court | Muted Bronze | The tower's three swept roofs rise C5, E5, A5. Wood and plaster fill the middle register. The plinth and stairs carry the bass. Trees, garden stones and terminal gravel have no assigned pitch. |

**Original yard** leaves ordinary sound in place. The selected voice at release is captured separately from later listening choices. A take's pitch map, attacks and dynamics stay fixed through comparison, arranging and export. [Collection and portable arrangements](VAULT.md) explains which files hold the original voice and how to preserve it.

## Evidence boundary

- Exchange keeps the exact `rail-golf-yard-recording` v1 contract, embedded solids, identifier and legacy shelf. A new v2 lead can never enter that shelf. The saved Exchange fixture from build `fd3a4424cb` verifies and its compact JSON reproduces byte for byte with the historical build tag.
- V2 admits exactly `timber-free-v1` and `playgrounds-tile-court-v3`. Each carries a closed geometry reference, fixed map, original build provenance, exact station, rail point, aim, muzzle, initial velocity, setup, path, end reason and time. The last centre is the measured final solver sample. The v2 identifier includes the world and all five setup fields. An edited file cannot supply a replacement mesh or turn an earlier court into V3.
- The Autumn geometry test hashes the ordered ID, Float32 positions and Uint32 indices of every physical batch on a little-endian host, including the unseen undersides. The 50 batches contain 15,532 triangles. Film reconstructs these authored faces. Timber's closed plan includes its turned banks, raised treads, mill and actual swept mechanisms.
- Raw evidence records every accepted collision callback, including quiet returns. The public first-ground rule excludes further callbacks in the same solver step once gravel is hit. Its time is the start of the 120 Hz step. Incoming velocity is read before solving, outgoing after the step. On a step with several contacts these are shared step measurements. No individual impulse estimate is needed. Timber's pad and landing plane use explicit swept events with the interpolated centre and fractional time. The pad samples velocity immediately before its kick. Its normal runs from the nearest point of the actual pad to the swept centre, including rounded edge contacts. The trigger never replaces the solver centre.
- Each pitched contact needs a finite point, valid normal and at least 1.25 m/s absolute incoming velocity along the unit normal. Another callback on the same piece restarts a five-tick quiet interval, including weak grazes. After silence, the same physical surface can sound again. These decisions require no points, redirects or notebook credit.
- The observer keeps at most 7,201 centres, 1,024 contacts, 96 musical attacks and 1,200,000 UTF-8 bytes per raw lead. A stopped or silent shot produces no collectible recording. Missing evidence blocks collection. A complete strike list may still be auditioned. An overlong strike list is refused entirely. The Timber roof-stall fixture produced 1,075 callbacks and five notes, so it retained no partial journey.
- Opening a saved lead first checks closed shapes, exact geometry, launch, sample clock and reconstructed notes. This structural check alone grants no playback authority. A fresh, quiet Havok run then compares every sample, contact, strike and terminal field exactly. The reporting build string may differ. A mismatch refuses playback without editing the source file. This requires a compatible solver and geometry version. No claim of cross-engine portability beyond the tested environments is implied.

## Measured openings

The Node Havok harness produced the following results using the development build tag. Durations in the final column include the complete synthesized tails of the default solo replay. They are scheduling calculations, independent of the flight time.

| Place | Flight, s | Centres | Contacts including silent | Notes | Raw UTF-8 bytes | Default solo sources / graph nodes | Last tail, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Timber | 6.042 | 726 | 7 | 3 | 58,869 | 27 / 69 | 15.043 |
| Exchange | 13.650 | 1,639 | 25 | 12 | 165,221 | 135 / 330 | 29.923 |
| Autumn | 13.042 | 1,566 | 34 | 12 | 158,901 | 146 / 316 | 16.326 |

All twelve opening and pitched voice combinations fit the existing solo budget of 240 sources and 760 graph nodes. Live strikes reserve their entire tails. If the device has no running audio context or a live strike cannot safely start, the unavailable count advances while the physical evidence survives. Muting and choosing Original are intentional silence for pitched voices. Neither counts as a resource failure.

<details>
<summary>Autumn opening and verification details, including spoilers</summary>

A seeded 1,000-shot Havok survey fired 250 times per station. All 42 mapped Autumn receivers sounded. The survey found 531 complete collectible lines and 469 silent completions. No pitched line in this sample lost its recording. There were 1,125 attacks in total, at most 23 in one line. The largest raw recording used 338,692 bytes. The survey deliberately varies the launch controls within a subset of their ranges. These counts measure coverage. A player's chances depend on their aim. Reproduce the scan with `node scripts/yard-music/autumn-voices.mjs`.

The opening came from this survey. Gallery ridge, rail index 2, yaw −3°, elevation 24°, charge 46% visits the middle storey, lower tiles, gallery and hall before descending three stone steps. All twelve attacks come from the recorded flight. The first occurs 1.775 s after launch. The hall terrace sounds three times at 6.067, 7.450 and 8.525 s with measured incoming normal speeds of 9.064, 7.485 and 6.339 m/s. The final staircase falls A3, G3, E3. Gravel ends the flight without a thirteenth note.

The five matched Autumn flights in the test suite cover all four stations and all three tower roof levels. Each compares the complete ordinary and musical Havok trajectories, step velocities, callback history and game events. The cross station keeps the −70° rail axis and uses the new −15° aiming centre. Negative cases include a short gravel landing, interruption, glancing contact, chatter, overflow, relabelled worlds, shifted launch vectors, altered silent contacts and plausible edits to intermediate centres. The comparison control test observes the selected voice and identical take dispatched to playback. It does not measure listening quality.

</details>

Run the focused checks from the repository root.

```sh
node --test tests/three-place-recordings.test.mjs tests/timber-resonance.test.mjs tests/yard-recording.test.mjs tests/yard-music.test.mjs tests/journey-places-film.test.mjs tests/journey-vault.test.mjs
```

These are scripted physics, scheduling and data checks. Device audio, real-time performance, visual comfort and musical preference still need player review.
