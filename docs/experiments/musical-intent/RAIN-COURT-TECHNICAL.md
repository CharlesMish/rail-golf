# Rain Court — numerical appendix

Spoilers. These are actual-Havok captures at 120 Hz, not analytical predictions. All primary settings use ordinary player detents, rail index 1 and origin X = 0.

| Family | Yaw | Elevation | Power | Positive-gain pitch/times | Terminal |
| --- | ---: | ---: | ---: | --- | --- |
| Eastern answer; authored opening | 18° | 65° | 35% | D4 3.050 s; E4 4.550 s | First ground, 6.950 s |
| Western foundation | −18° | 70° | 45% | C4 3.733 s | First ground, 7.108 s |
| Distant eastern single | 18° | 70° | 55% | E4 4.308 s | First ground, 8.142 s |
| Near western single | −18° | 75° | 35% | A4 3.250 s | First ground, 5.417 s |
| Longer western return; fragile | −10° | 65° | 45% | C4 3.500 s; A4 6.800 s; C4 9.458 s; almost silent late contact | First ground, 12.083 s |

The four robust families preserve the same surface sequence under each of origin ±0.5 m, yaw ±0.5°, elevation ±0.5° and power ±1%. Intervals and gains vary naturally. The longer return does not: elevation −0.5° yields one note, power +1% yields silence; another origin neighbor changes the final bounce and flight length. It is an observed possibility, not a promised four-note phrase.

Negative centers and all eight immediate neighbors are silent for central gap (yaw 0°, elevation 70°, power 45%), overshoot (18°, 70°, 90%) and undershoot (18°, 65°, 10%). The inner-edge example (−10°, 80°, 65%) is sensitive and can become a lateral crossfire, a single contact, or silence. It is deliberately categorized as negative for author accessibility.

## Actual descending contacts

The eastern answer reaches an apex of 18.565 m, western single 25.344 m and distant single 32.037 m. The opening first impact has incoming velocity approximately (2.480, −19.392, 7.632) m/s. Its two solver callbacks have upward top-surface geometry (the event normal is presented in the collider's opposite orientation); after the contact resolves, velocity is approximately (1.980, 8.783, 14.988) m/s. The farther impact arrives 1.500 s after the first and launches another visible upward rebound.

The western single reaches its top contact at approximately (−2.399, −23.475, 7.382) m/s; after resolution it leaves at (−1.712, 19.504, −7.970) m/s. The ramp has physically reversed the longitudinal component while restoring upward motion. Musical grouping keeps adjacent solver callbacks as one strike. No redirect-recognition quota is used. Raw callbacks, complete musical source records, and hashes are in the evidence files.

## Relative costs and boundaries

Rain Court's four ramps require six runtime static bodies/meshes, seven materials and five casters. The no-far-answer control needs five bodies/meshes and four casters. The original Descending reference, measured as a history control, uses fourteen static bodies, twenty meshes, thirteen materials and thirteen casters. Each firing uses one live dynamic body. These counts exclude presentation, light rig, trail overlays and launcher rendering.

The first cold runtime build was about 20 ms and warm builds about 2 ms in the author run; exact measurements and individual rebuild costs are in `rain-court-evidence.json`. These CPU values depend on the local Node/NullEngine process and do not establish browser frame timing. No physical-phone, visual-shadow, draw-call or listening inference is warranted.

Positive-gain peaks are approximately 0.864 for western C4 and 0.961 for the far metal E4; the opening pair is quieter (0.482 and 0.319). A strong falling impact is allowed to sound strong. Existing part gain/transposition can integrate the sources musically; source events are not normalized or rewritten. Each primary phrase has at most two attacks in any 2.4 s interval. The ensemble scheduler's unchanged aggregate budget remains authoritative when combined with other sources.
