# Workshop technical appendix — numerical solutions

These are actual-Havok measurements at source `9179453a28abe92d1cd20bd3e0483fe88effa5ae`. All use rail index 1. Ordinary neighbor increments are origin 0.5 m, yaw/elevation 0.5°, and power 1 percentage point. Invalid neighbors at the control boundary are rejected, not clamped.

| Original instrument / study | Origin x | Yaw | Elevation | Power | Measured pitches | Same piece order / valid immediate neighbors |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| Descending / central descent | 0 | −1° | 24° | 56% | G4–E4–C4 | 8/8 |
| Descending / west descent | 0 | −5° | 24° | 56% | E4–D4–C4 | 8/8 |
| Descending / sparse example source | 0 | 0° | 18° | 55% | E4 | 8/8 |
| Descending / low drive to crown | 2.5 | −3.5° | 5° | 56% | D4–A4–C4–E4 | 4/7 |
| Descending / repeated plate answer | −10 | 12.5° | 5° | 48% | C4–G4–E4–G4–E4 | 3/6 |
| Terraces / central rise | 0 | 0° | 8° | 55% | E4–(A4+G4)–E4 | 0/8 |
| Terraces / compact cluster | 0 | 0° | 18° | 55% | D4+C4 | 2/8 |
| Terraces / low traverse | −10 | 7.5° | 5° | 44% | C4–D4–E4–C4–D4 | 1/6 |
| Hairpin / center swell | 0 | 0° | 5° | 50% | G4–E4–G4–E4–G4 | 7/7 |
| Hairpin / western two-lid answer | 0 | −18° | 5° | 50% | G4–C4–G4–D4–G4–D4–G4 | 3/7 |
| Hairpin / left-origin crossing | −10 | 30° | 5° | 55% | G4–E4–C4–G4–C4 | 5/6 |
| Hairpin / right-origin crossing | 10 | −30° | 5° | 55% | C4–E4–G4–D4–G4 | 6/6 |
| Hairpin / author's underpowered negative | −7 | 0° | 5° | 15% | G4 repeated five times | 5/7 |

The right-origin Hairpin crossing reaches lid 3 (E4) at 0.6333 s, then lid 2 (D4) at 0.8917 s, with timber strikes between them. This is a two-step pitch change within a rhythmic exchange, not a continuous descending scale. The left-origin crossing reaches lid 3 (E4) at 0.6333 s and lid 4 (G4) at 0.9583 s. The western route changes from lid 1 (C4) to lid 2 (D4), but only three of seven neighbors preserve its complete piece order.

Terraces' central rise has an exact simultaneous pair at 1.4583 s in the fresh scene. A switched construction reaches the opposite middle receiver at 1.7917 s. The recorded film must play whichever actual trajectory was captured; it must not resolve that ambiguity by constructing a new simulation.

Hairpin's underpowered negative has five impacts at 0.4417, 1.6667, 2.7167, 3.6167 and 4.3833 s. Captured-profile playback gains decline from 0.2800 to 0.1937. Calling this low-energy settling does not make its notes disappear; whether it is useful as accompaniment requires listening. The center swell instead has gaps of 0.2667, 0.1250, 0.1417 and 0.2583 s, and reaches its largest playback gain on its middle strike. Those different timing shapes are the evidence for distinct musical material, rather than the number of contacts alone.

Both references' low-edge and high-carry negatives remained silent in their central shots. High-carry neighbors remained silent; low-edge boundary neighbors that were valid did too. Hairpin's slot-escape negative yielded only two notes and ended at 0.7917 s, while its over-the-bells negative was silent. These misses remain in the raw packet.

The 315-setting Hairpin coarse grid uses origins −10, −5, 0, 5, 10; yaws −36, −24, −12, 0, 12, 24, 36; elevations 5, 11, 18; powers 35%, 55%, 80%. The 150-setting follow-up uses origins −10, −7.5, −5; yaws 10, 15, 20, 25, 30; elevations 5, 7; powers 30%, 40%, 60%, 70%, 90%. Neither found three distinct lids in a monotone order. This is bounded negative evidence, not a proof that the geometry forbids it.
