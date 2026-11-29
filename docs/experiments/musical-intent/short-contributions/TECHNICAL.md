# Reply Benches numerical appendix

All launches are actual 120 Hz Havok at ordinary controls. Rail index is 1, yaw
is 0° throughout this table. Source geometry, callbacks and captures are in the
adjacent machine-readable files. Times below are launch-relative and rounded
only for display; captured timestamps remain unchanged.

| Probe | Origin x | Elevation | Power | Musical impacts and times (seconds) | Same piece order / valid neighbors | End (seconds) |
| --- | ---: | ---: | ---: | --- | --- | ---: |
| west-single-wall | −7 m | 15° | 55% | C4 .783 | 8/8 | 1.483 |
| west-single-metal | −7 m | 5° | 30% | D4 .608 | 7/7; −.5° rejected | .667 |
| west-two-outward | −7 m | 15° | 20% | D4 .875, C4 1.692 | 7/8 | 2.117 |
| west-two-return (opening) | −7 m | 20° | 40% | C4 1.025, D4 1.500 | 8/8 | 2.892 |
| west-three | −7 m | 20° | 20% | D4 1.075, C4 1.667, D4 2.325 | 8/8 | 3.483 |
| west-three-faster | −7 m | 10° | 30% | D4 .750, C4 1.233, D4 1.667 | 8/8 | 2.567 |
| east-single-wall | +7 m | 15° | 55% | G4 .783 | 8/8 | 1.483 |
| east-two-outward | +7 m | 15° | 20% | A4 .875, G4 1.692 | 7/8 | 2.117 |
| east-two-return | +7 m | 20° | 40% | G4 1.025, A4 1.500 | 8/8 | 2.892 |
| east-three | +7 m | 20° | 20% | A4 1.075, G4 1.667, A4 2.325 | 8/8 | 3.483 |

Neighbors are origin ±.5 m, yaw/elevation ±.5°, power ±1%, one control at a time.
They preserve piece order, not identical timings or dynamics. Both outward
answers become four notes at +1% power; do not label them robust exact two-note
solutions across the full neighborhood.

The west bank occupies x−13…−1,z25.5…26.5,y0…7; east mirrors it. Each horizontal
plate is 4×4 m in plan, thickness .35 m, bottom .5 m and top .85 m, centered at
x±7,z18. The bank gap is 2 m; the bench-to-bank open gap is 5.5 m. There are no
contacts along joined authored seams.

For `west-three`, the first bench callback at 1.075 s has a vertical normal and
incoming velocity (0,−8.308,+12.616) m/s. Its subsequent callback leaves at
(0,+7.036,+11.098). The bank encounter at 1.667 s has a longitudinal normal and
incoming (0,+.136,+11.098); its subsequent callback leaves at
(0,+.605,−9.464). The second bench encounter at 2.325 s again has a vertical
normal and incoming (0,−7.095,−9.464); its subsequent callback leaves at
(0,+6.038,−8.164). These are actual callback observations, including continued
solver callbacks, rather than a manually reflected prediction. The resonance
ear correctly groups each two-callback encounter into one musical impact.

`west-two-return` also contacts the actual top of the bench: its callback normal
is vertical at 1.500 s. By contrast, `west-single-metal` contacts the narrow front
edge (normal along z) at .608 s, then reaches ground .058 s later. Its note is
physically real, but it is not a top-strike or a qualifying sport redirect.

The wall-only control removes both plates and retains the walls, launch and
acoustic profile. It is separately identified as `reply-benches-wall-control-v1`.
Its representative results are C4 alone for `west-two-return` and silence for
`west-three`; the historical candidate layout is never modified in place.

Negative probes:

- `negative-middle-gap`: origin0, yaw0°, elevation18°, power55%; no voice, ground
  at1.642 s. All8 neighbors remain silent.
- `negative-overhead`: origin−7, yaw0°, elevation60°, power80%; no voice, ground
  at5.325 s. All8 neighbors remain silent.
- `negative-shortfall`: origin−7, yaw0°, elevation5°, power10%; no voice, ground
  at.592 s. All7 valid neighbors remain silent; elevation4.5° is rejected.

The unchanged Descending sparse control is E4 at .800 s, ending at1.675 s, with
all8 neighbors retaining one E4. It is already a strong single-note option.
The new instrument is justified by optional order reversal and a repeated
surface in a smaller physical arrangement, not by claiming superior single-note
accessibility.
