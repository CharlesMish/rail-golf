# Bow Court

A separate geometry study, page `/lab/bow-court`. It is not an Instrument Foundry instrument, not a Phrase Library source and not a Performance Film. Branch `claude/bow-court`.

- Built on the Receiving Bow study, `c993e3731c4fd2b29f66d744e5eac7dc4291db86` (draft PR 102), merged unchanged into this branch.
- Contract `rail-golf-bow-court` version 1, `lib/bow-court.js`. The bow is `receiving-arc`'s code-owned ten-facet convex hull with the bank's coefficients, imported, not copied or edited. Every other piece is an ordinary catalog plate or bank, placed with the catalog's pose and coefficients. No author mesh, no author restitution, no foundry kind.
- Evidence: `evidence.json`, actual Havok at 120 Hz through the unchanged SpatialLab session (`scripts/playgrounds/architecture-harness.mjs`), the path the receiving-arc study used. `sourceSha` records the parent the measurement ran on; `sourceFiles` hashes identify the measured sources.

## Why the bow, and what it does that banks do not

The owner enjoyed the Receiving Bow's curved receiving surface. Flat banks in a convex prow were tried first on the instrument branch (32 layouts): their side answers stayed under 0.7 % of a broad sweep. The bow is different because each of its ten facets faces a slightly different way. Where the ball strikes decides where the rebound goes.

That was measured directly. For every survey shot whose first contact was the bow, the struck facet's sideways normal was binned against what answered next (`facets` in the evidence). In the court, facets whose sideways normal is about 0.2 in size send the ball to a near plate; facets at 0.4 to 0.5 send it to a wall; the crown and the outermost facets send it to neither. The ball does not follow the curve. Each facet is one flat bounce. The curve's effect is that a small change of aim selects a different facet.

## What was added

| Piece | Where | Voice | Role |
| --- | --- | --- | --- |
| Bow | unchanged, chord at z = 28 m | timber D | receives every approach |
| West, East plates | unchanged, x = ±7 m, z = 14 m | metal C, A | the study's answers |
| West, East walls | catalog banks, x = ±17 m, z = 17 m, turned toward the bow | timber E, G | answers from the wider facets |

A floor in front of the crown (a ramp leaning back toward the bow, the Cloister's return idea) was measured and rejected: it intercepted the low approach the bow needs and cut the other answers by more than half without producing returns. Catalog plates turned toward the bow in place of the walls were measured and rejected: they caught a quarter as many of the wide returns.

## Results

Survey: 13,299 shots per layout (three rails, yaw −30…30°, elevation 6…42°, power 35…85 %).

| Layout | Audible | Relationship | Findable relationships |
| --- | --- | --- | --- |
| Study (bow, two plates) | 24.8 % | 1.7 % | 2 |
| Court (bow, two plates, two walls) | 24.8 % | 3.7 % | 4 |

Probes, each with six ordinary neighbours (yaw and elevation ±0.5°, power ±1 %; a rail is 4 m and is not a neighbour):

| Probe | Study | Court |
| --- | --- | --- |
| The receiving-bow opening | D4 0.80 s, A4 1.36 s · 6/6 | identical · 6/6 |
| Its west mirror | D4, C4 · 6/6 | identical · 6/6 |
| Four degrees wider, east | D4 only · 6/6 | D4 0.78 s (0.84), G4 1.48 s (0.74) · 6/6 |
| Four degrees wider, west | D4 only · 6/6 | D4, E4 · 6/6 |
| Between the two | D4 only · 6/6 | D4 0.74, G4 1.48, A4 1.70 s · 6/6 |
| Crown | D4 only · 6/6 | D4 only · 6/6 |
| Too high, too low | silent · 6/6 | silent · 6/6 |

Around the wider east aim, 32 % of all detent combinations within ±4° and ±0.04 power play exactly bow then east wall. The owner-positive D then A is unchanged in every respect.

The page now plays pitched notes. A world in SpatialLab may supply its own voice with the playground audio interface; the Bow Court supplies one that schedules each new resonance impact through the existing `scheduleImpact`. No synthesis file changed, and every other SpatialLab page keeps the thud. In headless Chrome the opening scheduled D4 timber partials (293.7, 587.3, 875.1 Hz) and A4 metal partials (440, 1214.4, 2377.8, 3930.5 Hz). Nothing was heard; the machine has no audio device.

## What was not admitted

- The foundry still refuses a bow (`tests/bow-court.test.mjs`). Performance Film still rebuilds catalog boxes. Bow Court lines live on the page's own shelf and are not films.
- No validator, original instrument, receiving-arc file, synthesis or arrangement file was edited. `lib/receiving-arc.js` is imported, not modified.

## Candid limits

- The court has no returns. Every phrase is bow, then one or two answers. It is an instrument of choices, not of rallies.
- The answers on the wider facets are strong (gain about 0.74), but the walls sit at the edge of the launch view. The launch camera was raised and widened slightly for this page so both walls are visible (`court-launch.png`).
- The near plates and walls are mirror pairs; west and east differ only in pitch.

## Recommendation

Keep Bow Court as a playable study. If the owner finds that the bow choosing an answer is the experience worth having, the next contract step is the one the receiving-arc report proposed: one code-owned bow kind with its own record identity and an explicit film-builder refusal until film can draw the hull. Bow Court's evidence says that kind needs receivers placed for the wider facets, not only the two near plates. Do not add a crown floor.
