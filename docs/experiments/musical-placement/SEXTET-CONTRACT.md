# Score v2: bounded sextet routing

Foundation: PR96 final handoff `b49daa25a6b3723f19a45b36a4dad8298e3812d8`. Work branch: `research/musical-placement-sextet-20261130`.

## Version and memory boundaries

`rail-golf-counterline-score` version **2** has the same fields and seconds-based timing as version 1. Its explicit new capability is **one through six composition parts**. Version 1 remains one through four; Chamber and Musical Intent v1 remain four-part formats. Creation still defaults to v1, and upgrading is explicit. Existing source recordings, tunings, clips, times and identifiers are retained when upgrading; the original document is not modified.

The new audition uses `rail-golf:counterline-placement:library-v1`. Load, save, stale-read checks and corruption checks all use this selected namespace. Default historical Score memory refuses v2 data, and default historical imports refuse v2 documents, libraries and workspaces with a message naming the new audition. New imports explicitly opt into version 2. Original memory keys are never migrated or rewritten implicitly. The library/workspace envelope remains version 1 because its bounded collection structure is unchanged; nested scores carry their explicit version.

Sources, acoustic captures, tunings and the first four parts pass the historical metadata validators. Additional parts pass the **same** exported bounded part validator. Identifier uniqueness is then checked across the complete part collection. The sole shared model runtime change exports that existing part validator; no historical composition limit increases.

An added part gets an unused bounded identifier. A part may be removed only when it contains no clips and another part remains. The operation never silently deletes or reassigns a performance.

## Recorded routing and audio

The v2 compiled plan identifies its non-exportable routing metadata as `rail-golf-counterline-score-routing` version 2, with an empty clip list. It is not a six-part document pretending to be valid Chamber v1. Runtime instances remain independent replay references to immutable physical captures. No Havok scene or projectile is created.

The shared audio controller already creates routes and ledgers from the validated part list. It needs no synthesis or scheduler change for six parts. Its TypeScript callback accepts the structural routing metadata it actually consumes. Audio uses the same 100 ms startup buffer, rolling scheduling, common limiter, rate-derived contact times, tuning/transposition and natural resonator decays. WAV remains stereo, irrespective of the number of arranged parts.

The existing **36 attacks in any 2.4-second tail window** remains authoritative. Increasing the part ceiling does not increase the attack ceiling. Admission uses the complete derived event list after rate transformation; it never drops notes. Reducing a positive gain does not evade admission. Explicit part mute removes that contribution. All other limits remain: 24 sources, 64 clips, 128 expanded performances, 16 repeats, 120 seconds including physical pre-roll, 3.6 MB serialized memory and eight saved scores.

## Evidence

Focused tests cover explicit v2 admission, v1 rejection of five/six parts, invalid additional-part settings and duplicate identities across the fourth/fifth-part boundary; source preservation; first-impact pre-roll and complete-flight overlap; rate, tuning, transpose, pan, gain and solo/mute independence; add/remove safeguards; legacy imports; separate memory keys; corruption, stale-write and quota behavior; and unchanged instance/duration bounds.

A six-part sparse fixture requires six overlapping attacks. A four-part dense Hairpin fixture reaches the existing 36-attack ceiling. Six dense parts are rejected, even at very low positive gain. This establishes that admitted cost depends on the recorded material and placement, not the number of part labels alone.

Audio graph and scheduler doubles test six independent routes, exact scheduling targets, natural completion, repeated Stop/background/suspension/navigation cleanup, WAV timing and cancellation. Graph doubles return silence: they do **not** establish rendered headroom, perceived balance, browser timing, device performance or enjoyment. Actual browser and demonstration measurements belong in the integrated verification report.

One existing future-version negative fixture changes from version 2 to version 3 because version 2 is now an explicitly supported format. The assertion remains a strict rejection of unknown versions; new tests separately preserve the v1 four-part and default historical import/storage boundaries. No historical physics or acoustic test is weakened.
