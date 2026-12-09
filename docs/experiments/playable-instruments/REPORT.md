# Playable instruments

Start: `e4f789d06e432dbc21a9b92fe27fa4b62a40fcaf` (draft PR 100). Branch `claude/playable-instruments`, stacked on `claude/direct-aim-controls`. Nothing here changes an existing instrument, recording, synthesis, arrangement or validator.

Owner guide (spoiler-free): [OWNER-GUIDE.md](OWNER-GUIDE.md). Controls: [../direct-aim/CONTROLS.md](../direct-aim/CONTROLS.md).

## The question, and how it was measured

The foundry validator answers one question well: does a known setup replay? It fires a centre and its eight ordinary neighbours. It cannot say whether a player who has not read the probes will find anything. Two instruments can both show 8/8 and differ completely in how often a casual shot does something.

So every instrument here was also measured a second way. `scripts/playable-instruments/survey.mjs` fires a broad sweep of the controls a player actually moves (origin −10…10 m, yaw −45…45°, elevation 10…80°, power 20…100 %; 47,175 shots per instrument) through the validator's own runtime, step loop and voiced gains, and counts:

- **audible**: the shot plays at least one note at voiced gain ≥ 0.05
- **relationship**: the shot plays two or more different pieces in order
- **return**: a piece is heard again after another piece
- **findable**: how many distinct relationships are each produced by at least 0.25 % of the sweep

These are sampled setups, not a probability that a person finds a phrase. The sweep includes shots nobody would choose. It is the same sweep for every instrument.

### Calibration against the owner's playtest

Before designing anything, the existing instruments were surveyed. The numbers line up with the playtest notes:

| Instrument | Pieces | Audible | Relationship | Return | Findable | Owner's note |
| --- | --- | --- | --- | --- | --- | --- |
| Plain Song | 2 | 10.7 % | 0 % | 0 % | 0 | "too simple" |
| Open Span | 3 | 10.2 % | 0.4 % | 0.08 % | 0 | "unnecessarily difficult" |
| Exchange | 5 | 20.6 % | 1.7 % | 0.08 % | 0 | |
| Departure | 7 | 23.1 % | 2.0 % | 0.08 % | 0 | "not particularly substantial" |
| Rain Court | 4 | 14.9 % | 1.8 % | 0.22 % | 2 | |
| Rain Step | 5 | 15.6 % | 2.1 % | 0.33 % | 2 | "worthwhile" |

Departure adds two banks and moves relationships from 1.7 % to 2.0 %, with no findable relationship in either. Open Span has robust probes but almost nothing between them. Plain Song has no relationship at all. The full table, including the original seven, is `evidence/survey-broad.json`.

The originals built from dense plate lattices score highest on relationships: Hairpin 13.0 % (12 pieces), Chime Terraces 11.6 % (18). That is mostly density. More pieces is not what was asked for, so the comparison that matters below is what a small, legible layout can do.

### What the physics rewards

Two findings shaped the designs.

1. **A floor that leans back toward a wall makes returns.** A ramp turned to rise away from a wall catches the rebound and throws it back into the wall. The rebound arrives over a wide spread of positions, and the ramp's 10 m footprint catches most of it. This is the single most reliable source of continuation in the catalog. Clap Wicket and Rain Court each contain one such pair.
2. **Flat faces in a convex prow do not distribute the ball usefully.** A prow of two or three banks (32 layouts surveyed) produced cheek-to-wing answers in at most 0.7 % of the sweep. Its only robust relationship came from a floor in front of the crown. A convex fan of seven plates (4 m targets at 35 m) sounded in 7.8 % of the sweep and related pieces in 0.5 %. The Receiving Bow's ten facets are doing something a few flat banks cannot.

## Cloister (new)

`worlds/instruments/playable/cloister-v1`. Three courts open onto one yard: a far wall and two side walls turned 20° inward, each with a floor in front that leans back toward it. Two metal eaves hang over the far corners. Timber walls C, D, E; metal floors G, A, C; eaves E and G. `normal-speed`, `tuned-even`. Eight pieces.

Each court is a two-note cell (west C–G, far D–A, east E–C). Low shots strike a wall and its floor answers. Lobs land on a floor, which sends the ball into its wall and down again. The eaves are the ambitious part: they throw the ball across the yard into another court.

Broad survey: audible 18.9 %, relationship **8.6 %**, return **2.2 %**, 9 findable relationships. Rain Step: 2.1 %, 0.33 %, 2.

Validator, 120 Hz actual Havok, eight ordinary neighbours each (`evidence/cloister-v1.json`):

| Probe | Centre | Neighbours |
| --- | --- | --- |
| Opening lob into the far court | A4 2.65 s (0.38), D4 2.92 s (0.68), A4 3.39 s (0.26) | 8/8 |
| Low drive at the far wall | D4 1.35 s (0.96), A4 1.52 s (0.50) | 8/8 |
| West wall, then its floor | C4 0.71 s (0.68), G4 0.89 s (0.32) | 8/8 |
| West floor, wall, floor | G4 2.35, C4 2.50, G4 3.42, G4 4.48 s | 8/8 |
| East mirror of that return | C4 2.35, E4 2.50, C4 3.42, C4 4.48 s | 8/8 |
| West return that migrates to the far floor | G C G G, then A4 2.81 s | 7/8 (−1 % power keeps the return, loses the far floor) |
| West eave crosses the yard to the east floor | E4 3.42 s (0.58), C4 4.67 s (0.32) | 8/8 |
| West court throws up to the opposite eave | C4 0.56, G4 0.87, G4 2.03 s | 7/8 (origin −0.5 m stays on the wall) |
| Over the far wall | silent | 8/8 |
| Short lob into the open yard | silent | 8/8 |

**Accessibility versus replay.** The far-court return is not a narrow line. Around the opening, 37 % of all detent combinations within ±4° and ±0.05 power play exactly floor, wall, floor; 80 % of the window around the low drive plays wall then floor. The eave crossing replays 8/8 once found, but its basin is about 1.5 % of its local window. That is the intended mixture: courts are easy, crossings are discoveries.

**Candid limits.** The east and west courts are mirror images, so their phrases are the same rhythm in different pitches. Returns decay: the third and fourth notes of a court return are quiet (0.18–0.26). A court return repeats its floor's pitch; it is a returning figure, not a melody.

## Rain Garden (revision of Rain Step)

`worlds/instruments/playable/rain-garden-v1`. Rain Step (`rain-step-v1`) is unchanged and still in the shortlist. Rain Garden keeps Rain Step's five pieces exactly, adds a middle court (near floor G, far floor D) between the two lanes, and hangs a metal plate over the west lane (D) and the middle lane (C), the way Rain Step's east plate hangs over its lane. Nine pieces.

The owner found D–A and D–A–E in Rain Step and liked the hanging plate. Rain Garden gives each lane its own plate and lets lanes hand the ball to each other.

Broad survey: audible 23.2 %, relationship **5.1 %**, return **1.0 %**. Rain Step: 15.6 %, 2.1 %, 0.33 %.

Validator (`evidence/rain-garden-v1.json`): ten families and two unsuccessful cases, every one 8/8. Highlights:

| Probe | Centre |
| --- | --- |
| Starting setup, middle court | G4 2.40 s, D4 3.42 s |
| Rain Step's opening, unchanged | D4 3.05 s, E4 4.55 s (identical times) |
| West plate before the near floor | D4 1.74 s, A4 2.51 s |
| Near floor, west plate, near floor | A4 2.23, D4 3.09, A4 4.35 s |
| Middle plate between two near-floor strikes | G4 3.12, C4 3.88, G4 6.00 s |
| Middle court crossing into the west court | G4 1.68 s, then C4 four times, decaying |
| Middle court on to the east far floor | G D D E E |
| Middle far floor back through the west court | D4 2.39 s (0.65), C4 5.18 s (0.44), A4 7.16 s (0.42) |

**What changed for Rain Step's own phrases** (`evidence/rain-garden-v1-with-rain-step-probes.json`, Rain Step's probe file run on Rain Garden): the east answer, the western single, the eastern single, the aligned D–A–D and the unsuccessful cases are unchanged, with the same times. The near-west single drops from 8/8 to 4/8: the middle court now sits beside it and a half-degree change can land on the middle floor too. One of Rain Step's silent "forward gap" neighbours now finds the middle plate. That is the price of a lane between lanes.

**Candid limits.** Gains in the garden are softer than in the Cloister; several crossings end in a quiet repeated note on one floor (a short dribble). Rain Garden is the more familiar of the two instruments. It is offered because the owner asked for more of what Rain Step does, not as a new place.

## Studies that were not shipped

- **Convex prow of banks** (32 layouts): cheek-to-wing answers stayed under 0.7 % of the sweep. Rejected.
- **Convex fan of seven plates**: 0.5 % relationships. The plates are too small at that distance. Rejected.
- **Enclosed bandshell** (side walls meeting the far wall): the three floors cannot fit inside without overlapping. Rejected rather than shrinking the court to one floor.
- **Cloister lantern** (a high plate over the yard): no net gain; it mainly intercepted shots that already reached a court. Rejected. Corner eaves were kept because they create crossings.
- **Open Span revision**: not attempted in this session. The survey says why it feels hard: its probes are robust but almost nothing lies between them (0.4 % relationships). The Cloister's lesson suggests the fix: give the bank a floor that leans back toward it, so the far landing becomes a return. That is a recommendation, not evidence.

## Looking and listening

Headless Chrome (WebGL2, Babylon 9.23) rendered `/lab/counterline-playable` at 1280 × 800 and 390 × 844. Screenshots are in `screenshots/`. The launch view of the Cloister shows all three courts and both eaves; Rain Garden's overview shows the three lanes and all three plates. Firing each opening in the browser produced the validator's notes at the validator's times (Cloister A4 2.65, D4 2.92, A4 3.39 s; Rain Garden G4 2.40, D4 3.42 s).

Nothing was listened to. The machine has no audio device. Gains above are the validator's voiced numbers.

## Retain or reject

- **Retain the Cloister** for owner play. It is the clearest result: a small place where most directions find a court, courts return the ball, and crossings are there to discover.
- **Audition Rain Garden beside Rain Step.** Keep it only if the extra lane feels like more garden rather than more clutter. Rain Step stays either way.
- **Retain the survey script.** It separates "can I find something here?" from "does a known line replay?", and it reproduced the owner's impressions before any new design existed.
