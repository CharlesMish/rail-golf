# Receiving bow

A separate geometry study. It is not an Instrument Foundry instrument, not a Performance Film, and not a change to the maintenance canopy.

- Start: `f69c5e10890095f746280597700d5fbe6667a6bb` on `cursor/second-instrument-foundry-ebf4`
- `evidence.json` records `sourceSha` as that parent, because the measurement ran before this study was committed. The `sourceFiles` hashes identify the study sources. The ending SHA is the head of `cursor/expressive-geometry-probe-3d37`.
- The crown study that was inspected and not merged: `3d76c099899032f35335bbc7dc44266f96493daa` (draft PR 91)
- Parent of this draft: `cursor/second-instrument-foundry-ebf4`, because that branch contains the start commit. The diff is this study only. `research/musical-placement-sextet-20261130` is that branch's parent, not this one's.
- Contract: `rail-golf-receiving-arc` version 1, in `lib/receiving-arc.js`. Ten facets, the canopy's circular-segment profile, bank coefficients `.86` / `.18`, or the block's `.1` / `.8` for the dull control. No author mesh and no author restitution.

## What was tried

One upright bow, chord 12 m, height 7 m, sagitta 2.5 m, chord at z = 28 m. The visible triangles are the collision triangles.

| Form | Collision | Restitution |
| --- | --- | --- |
| Faceted bow | one convex hull | bank `.86` |
| Flat wall | box of the same bounds | bank `.86` |
| Recessed cup | the same profile as a triangle mesh | bank `.86` |
| Dull wall | the flat box | block `.1` |

Two catalog plates, 4 × 4 × 0.35 m, stand at x = ±7 m, z = 14 m. The gap from the wall's near face to a plate is 11.325 m. The ball radius is 0.43 m. One facet is 1.333 m across and only 0.026 m off the true circle, so a ball sitting on a facet fits that facet, and it does not ride a smooth curve.

Havok was the real plugin at 120 Hz, through the existing SpatialLab session. Shape types were convex hull, box, and mesh. Every recorded bow or cup normal matched a supporting plane to at least `.999`. Twelve load, fire, reset, and dispose cycles left no bodies, meshes, or materials.

## What the bow does

Opening aim, center rail, yaw 4°, elevation 16°, power 0.55. Same aim on every form.

| Form | Onsets | Neighbors | Origin ±0.5 m |
| --- | --- | --- | --- |
| Bow | D4 at 0.800 s, gain 0.856, then A4 at 1.358 s, gain 0.654 | 6/6 keep both | both keep both |
| Flat | D4 at 0.792 s, gain 0.887 | 6/6 stay on the wall only | wall only |
| Cup | D4 at 0.875 s, gain 0.881 | 6/6 wall only | wall only |
| Dull | D4 at 0.792 s, gain 0.887 | 6/6 wall only | wall only |

The mirror, yaw −4°, is the same phrase on the west plate (C4) and the same misses. Two qualified redirects on the bow. One on the flat wall. The second note is a later free-flight arrival, not a second callback from the first hit.

A centered aim, yaw 0°, elevation 18°, power 0.55, strikes the crown of the bow and the flat wall at the same time, 0.800 s, with the same gain, 0.881. The normals are the face that points straight back. The curve adds nothing there.

## What was rejected

**A ball does not follow the bow.** The cup's centered shot produces four raw callbacks, each aligned with a facet, and one musical onset. Facet Arc's lesson still holds: several faces are not a gallery.

**The cup does not earn the side note.** At the robust aim it never reaches a plate. A wider aim can show a gathering velocity, and one fragile sample reaches the opposite plate. That is not a family. A concave mesh stays out of the contract.

**A dull wall is not a quieter note.** On the opening aim its gain matches the lively flat wall, 0.887, because loudness uses approach speed. The dull coefficient removes the rebound that would reach a second plate. Historical blocks stay unvoiced. Restitution is not a new authoring field.

**A wider plate is not required.** The opening family's returns sit in a band about a third of a meter wide, inside the existing 4 m plate, about four meters clear of the flat wall's returns. A coarser 84-shot grid, seven yaws by four elevations by three powers, gives the flat wall more side-plate contacts (8) than the bow (4). The bow is not the more accessible surface. An 8° aim also fits inside a 4 m band, but it misses the plates that serve the robust aim. Width was not added to the catalog.

**Another rail is not a neighbor.** From the right rail the flat wall reaches the east plate and the bow does not. From the left rail the bow's opening aim reaches the west plate instead. The phrase belongs to the fine yaw, elevation, and power detents, and to a half-meter origin shift. It does not belong to a four-meter rail change.

**High and low misses** stay silent on every form, including all six neighbors.

## Capture, and what was not admitted

Each form has its own playground line shelf. A keep restores that form's layout and the launcher, then waits for another fire. On the live page, keeping the opening bow line stored it as 1 of 4; the flat form's shelf stayed empty; returning to the bow still showed that line; Restore put the launcher back at +4.0° and 55% and did not fire again. A bow keep is refused by the flat shelf. Instrument Foundry v1 still rejects a piece whose kind is `bend`. Performance Film rebuilds catalog boxes. These lines are not films and were not imported into one.

No validator was weakened. No original instrument, canopy solid, synthesis file, or arrangement file was edited.

## Listening and rendering

The measurement did not play audio. This machine has no audio device. The live page's Sound control is the existing playground impact thud, not the pitched ear. Gains above are the ear's approach-speed numbers. Whether the A4 reads as an answer has not been heard.

Headless Chrome (WebGL 2, Babylon 9.23) rendered `/lab/receiving-arc`. Desktop launch view shows the brown faceted bow and the two grey plates; the same aim on Flat wall replaces that bow with a flat box and leaves the plates in place. Firing the opening aim on the page reported two rebounds and dark ground at 1.59 s for the bow, and one rebound and dark ground at 1.55 s for the flat wall. A 390 px-wide layout still shows the bow, the plates, and the fire control. Frames: `screenshots/bow-desktop-ready.png`, `screenshots/bow-desktop-after-fire.png`, `screenshots/flat-desktop-ready.png`, `screenshots/flat-desktop-after-fire.png`, `screenshots/bow-phone-ready.png`. The cup and the dull wall were measured in Havok and were not given their own frames.

## Recommendation

Keep this one bow as a playable study. It is the shape that earned a second note the matched flat wall does not play, under ordinary fine controls, with the collision surface the player sees.

Do not put it in Foundry v1. If owner play finds the side answer worth keeping, a later contract can add one code-owned wall: fixed ten-facet profile, bank coefficients, placement and a voice, its own record identity, and an explicit refusal in the film builder until film can draw that hull. That is a version bump, not a mesh editor and not a physics-parameter panel.

Do not pursue the cup, a voiced dull block, or a wider plate on this evidence.
