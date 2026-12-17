# Exchange Yard: architectural play

An independent review of Exchange Yard as a place to play Rail Golf, and one refinement: a loading ramp. Branch `claude/exchange-yard-play`.

- Owner guide (spoiler-free): [OWNER-GUIDE.md](OWNER-GUIDE.md)
- Numerical appendix (recipes; spoilers): [SOLUTIONS.md](SOLUTIONS.md)
- Evidence: [evidence.json](evidence.json), [camera.json](camera.json), `screenshots/`

## Starting point

Start: `bf471fab52b4584362dd03d2816d6433e878236b` (draft PR 90, the gabled-roof draw repair).

Ancestry checked with `git merge-base --is-ancestor`: PR 84 `8b02b8c` is an ancestor of PR 89 `10b09ba`, which is an ancestor of `bf471fa`. So this start carries the original yard, the Forecourt/Freight refinement, the maintenance canopy and the roof repair. It is not in production `main` (`4a2be20`) and not in the Counterline branches, which forked before the roof repair. Nothing here touches production, the Timber Courtyard or Counterline.

## How I looked at it

The question was whether the yard gives a player different things to try and a reason to fire again. Contact counts do not answer that, so the main lens here is **hand-off**: after a line meets its first structure, does another structure take it on, or does it end on the street?

Everything is actual Havok at 120 Hz through the unchanged SpatialLab session (`scripts/exchange-yard/play-measure.mjs`):

- a broad sweep per station (centre rail, every 5° of aim and elevation, 5 % power steps; 8,874 shots);
- a fine sweep of the low drives that pass under the crossing (three rails; 6,804 shots);
- named lines with their six ordinary neighbours (±0.5° aim, ±1 % power), the other two rails, and a local window (±3° aim, ±5 % power; 1,859 setups);
- the 28 named lines from the three earlier studies, replayed in both yards.

Sampled setups are diagnostics, not the odds that a person finds a line. I also played the yard in a rendered browser (headless Chrome, software WebGL) and looked at launch views, Survey and follow-camera frames.

## Assessment of the canopy yard (v3)

**What is good.** The scale reads. The viaduct sets up a real decision at the tee. The big roofs and the far wall are generous receivers. The canopy's facets do something a flat roof does not, and from Forecourt it is easy to reach.

**What holds it back.** Most first contacts are also last contacts.

| After the first structure (broad sweep) | Forecourt | Freight |
| --- | --- | --- |
| Lines that touch any structure | 39.3 % | 39.6 % |
| …of those, handed on to another region | 31.2 % | 38.2 % |
| Lines relating three or more regions | 3.5 % | 3.7 % |

By region, from Forecourt: the crossing hands on 34 % of the lines that meet it first, the canopy 28 %, the signal house 14 %, the canopy piers 10 %. From Freight the canopy hands on 2 % and the signal house 10 %: both are the end of the line from that side, because nothing lies south of them.

Three places drain lines to the street:

1. **The court behind the viaduct.** Lines come off the crossing, the hall, the platform and the gallery and end there. It is the centre of the yard and it is empty.
2. **Under the crossing.** "Under" is the yard's first promise, and it mostly leads to street. A low drive from Forecourt has to arrive on the 3.5 m dock top to continue; a little short and it meets the dock face or the ground. In the low-drive sweep 55 % touch something, but only 24.5 % of those are handed on and 5.4 % relate three regions.
3. **The near court from the north.** A Freight drive under the crossing has nothing to land on.

So the regions occupy the place more than they pass lines to each other, and the front and back halves hardly meet. The Timber Courtyard answers "why fire again" with targets and a route book. Exchange Yard has to answer it with what the architecture does next.

## The refinement: a loading ramp

One solid incline, 15 m wide and 14 m long, climbing from the court behind the viaduct to the freight dock's front edge (3.5 m, about 14°). It is the dock's own width, meets the dock top exactly, and leaves an 8 m street crossing behind the viaduct. It is a wedge-shaped convex hull built from the rendered vertices, with the same contact coefficients as every other raised solid. Layout identity `playgrounds-exchange-yard-v4`. No other solid, station, bound, force or rule changed.

Why a ramp, and why there:

- It sits in the yard's largest drain and on the axis of the "under" route.
- Nothing else in the yard at ground level is inclined. Every flat top skips a ball forward and every wall sends it back; only an incline turns a low drive into a climbing one.
- The Counterline instruments taught one thing that transfers honestly to architecture: an incline facing a wall makes the wall useful. Here the ramp lifts a low drive to the far retaining wall, and the wall returns it across the yard.
- A railway dock has a loading ramp. It is architecture, not a mechanism.

### What it does

Low drives under the crossing, canopy yard against ramp yard (6,804 shots each):

| | Canopy | Ramp |
| --- | --- | --- |
| Touch a structure | 55.0 % | 64.9 % |
| …handed on to another region | 24.5 % | 46.4 % |
| Relate three or more regions | 5.4 % | 17.7 % |
| Journeys each made by ≥ 0.25 % of the sweep | 7 | 19 |

989 of those drives meet the ramp first, and 95.7 % of them are handed on, 871 to the far wall. The commonest continuations: ramp → far wall (306 end there), ramp → far wall → back onto the crossing (211), → the dock (70), → the ramp again (48), → the gallery (38).

Some lines now come home: under the crossing, up the ramp, off the far wall and back to the forecourt side (`screenshots/line-home.png`). In the low-drive sweep that happens in 318 shots, against 104 before. The longest clean one I found goes ramp → far wall → platform → crossing → canopy and ends beside the tee (`screenshots/line-grand-tour.png`).

Whole-yard broad sweep:

| | Forecourt canopy → ramp | Freight canopy → ramp |
| --- | --- | --- |
| Handed on after first contact | 31.2 % → 35.6 % | 38.2 % → 46.5 % |
| Three or more regions | 3.5 % → 5.0 % | 3.7 % → 7.1 % |
| Crossing, when met first, hands on | 34 % → 41 % | 32 % → 35 % |
| Dock, when met first, hands on | 45 % → 65 % | 13 % → 80 % |
| Gallery, when met first, hands on | 29 % → 29 % | 19 % → 51 % |

**Approachable and deep.** Within ±3° and ±5 % power of the opening shot, 88.8 % of setups go ramp then far wall. Coming home is 28.3 % of the window around its example. A fifth structure is 25.3 % around the grand-tour example. The opening, the home-coming line and the grand tour each keep their character in all six ordinary neighbours; the first two also keep it from both other rail positions.

### The canopy

Asked directly: can the canopy take part in more journeys? Partly.

- Its own hand-off is unchanged (28 % from Forecourt, 2 % from Freight). The ramp does not touch its neighbourhood.
- It gains a role as a **destination**. Returning lines cross the viaduct deck southward and some land on it. In an exploratory fine search of 54,054 low drives (run in this session; not part of the evidence file), 141 ramp journeys ended on the canopy, 61 of them by ramp → far wall → platform → crossing → canopy. The grand-tour line in the appendix is one of these and is in the evidence.
- What would raise its own hand-off is something to the east or south of it. Its east flank and crown throw lines toward open street and out of the yard (12 % of canopy-first lines from Forecourt leave; 35 % from Freight). I did not add that. It would be a second structure, and the first one should be judged alone.

### The stations

- **Forecourt** is clearly worth having, more so now: its low drives have somewhere to go.
- **Freight** gains near-field play (a soft shot onto the ramp runs down to the arches; banks off the hall and gallery now reach the ramp) and its hand-off rises to 46.5 %. Its weak direction is unchanged: straight under the crossing to the south still ends on the street, and the canopy and signal house are still dead ends from there. Freight is useful, not essential. I did not move it or add anything for it.

## What it costs

- **Four of 28 earlier named lines change**, each because it now meets the ramp:

| Line | Canopy yard | Ramp yard |
| --- | --- | --- |
| v1 underpass-delivery (Forecourt 0°, 15°, 85 %) | dock, 1.9 s | ramp → far wall → crossing, 5.2 s |
| v1 viaduct-top (Forecourt 0°, 45°, 40 %) | crossing, 3.9 s | crossing → ramp → dock, 14.4 s |
| v2 Freight platform-hall (−60°, 5°, 15 %) | platform → hall → platform, 3.0 s | the same, then the ramp, 4.0 s |
| v2 Freight short-ground (0°, 5°, 15 %) | street, 1.0 s | ramp, 1.7 s |

  The other 24, including all nine canopy lines, are physically identical: same contacts, callbacks and sampled paths. The earlier yards remain selectable with their own shelves, and a kept line from one layout is refused by the others.

- **Landing cleanly on the dock from under the crossing is mostly gone.** That band is now the ramp. Dock-first lines from Forecourt fall from 89 to 60 in the broad sweep.
- **More long lines.** Shots over 15 s: 31 → 50 of 8,874 from Forecourt, 6 → 18 of 6,804 low drives. Most long lines in both yards are lobs above 60°. The second changed line above (14.4 s) is a slow run of bounces on the dock. Stop is always available; I did not change the ending rule.
- **More lines leave the yard from the low band** (4.9 % → 7.4 %): at high power the ramp throws a drive clean over the far wall.

## Alternatives measured and not chosen

`alternatives` in the evidence; none is registered as a playable layout.

| Alternative | Low drives handed on | Ring the wall (low band) | Over 15 s (broad) | Why not |
| --- | --- | --- | --- | --- |
| **Ramp 14 m (chosen)** | 46.4 % | 1,133 | 50 | |
| Ramp 10 m, 19° | 31.0 % | 287 | 38 | Too steep: it throws drives up, not on to the wall |
| Ramp 18 m, 11° | 51.4 % | 1,558 | 83 | Higher counts, but more long lines and it nearly fills the court |
| Ramp 22 m, to the viaduct | 54.9 % | 1,863 | 96 | Highest counts; removes the street crossing behind the viaduct |
| Lean-to along the far wall foot | 24.2 % | 0 | 76 | 57 settled endings (3 before): a slow pocket |

The longer ramps score better on every count. I chose 14 m anyway: it leaves the court readable, the wall is struck high enough that returns reach the crossing, and it adds the fewest slow lines. That is a judgment, and the 18 m ramp is the first thing to try if the owner wants the back court busier.

Also tried and withdrawn: a longer follow-camera boom in the back court. It showed slightly more of the yard and raised the largest camera step from 1.9 m to 2.5 m. Not worth it; the camera is unchanged.

## Optional intentions

A **Yard notebook** on the ramp yard lists six physical things the yard can do, in words: Up the ramp, Ring the far wall, Bring one home, Canopy send, Roof to roof, Grand tour. A completed line that does one is ticked. It reads the finished record only (`lib/exchange-yard-intentions.js`), stores ticks per layout in the browser, and never fires, scores, times, gates or changes a shot. Open play is untouched and the earlier yards have no notebook. It is easy to delete if it feels like a campaign.

The ramp yard opens on a low drive (0°, 12°, 80 %) so the first shot shows the new relationship. Every earlier yard keeps its own opening.

## The roofs, rendered

Earlier studies fixed the draw-dispatch defect but could not render it. In headless Chrome with software WebGL, the roof comparator shows the difference plainly (`screenshots/roof-corrected-above-old-below.png`): the corrected indexed draw gives a closed roof from above, at the eaves, at the front gable and under the overhang; the old unindexed draw shows the roof's interior and the building top through it. The playable yard's Survey view shows all three gables and the canopy as solid forms. This is a software renderer, so the owner's screen is still the last word on shading and shadow quality. No roof geometry or physics changed here.

The new ramp authors its flat faces directly, stays on indexed drawing and needs no later winding repair; a test checks that every drawn face points outward.

## Interaction, camera and cleanup

- Shooting, exact aim fields, drag to aim, rail positions, set and timed power, Keep, Restore, recall and Stop are the existing SpatialLab controls, unchanged. In the browser: a kept ramp line restored its setup without firing; dragging the scene changed aim without firing; the Canopy yard showed its own empty shelf and no notebook; returning showed the ramp yard's shelf and notebook intact.
- Follow camera (`camera.json`): 11 lines, 16,328 frames at five canvas shapes, 870 launch views. No blocked line of sight, no camera inside a solid, no ball outside the frame; largest step 1.9 m at 30 Hz (1.0 m at 60 Hz). The camera code is the canopy yard's; only its solid-avoidance list gained the ramp. I did not re-run this audit on the canopy yard, so there is no like-for-like camera comparison. Geometric checks only. Rendered frames are readable but tight: on long back-court journeys the follow view does not show where the line is heading. Survey during flight does.
- Resources: 27 static bodies (one more than the canopy yard), no new material, 8 more triangles. Five build / fire / retry / fire / dispose cycles leave no bodies, meshes, materials or shadow casters.
- `tests/exchange-yard-ramp.test.mjs` (6 tests): identity and separation of layouts, wedge geometry and winding, hull type and coefficients, the opening and its neighbours, exactly four changed historical lines, intention logic and notebook storage.

Not verified: sound (no audio device), GPU frame timing, phones, and the hosted preview beyond its build.

## Shared files touched

- `lib/architectural-forms.js`: adds the wedge form. The barrel is untouched.
- `lib/places-architecture.js`: adds the v4 layout and wedge dispatch. One paint filter now names boxes explicitly; v1 to v3 contain only boxes there, and a test confirms the canopy yard still draws the 29 meshes its report recorded.
- `app/lab/spatial-lab.tsx`: renders the notebook only when a config supplies intentions. One line.
- `app/lab/places-architecture/page.tsx`: adds the Loading ramp option and makes it the page default. `?layout=forms` opens the canopy yard as before.

## Recommendation

**Retain the loading-ramp yard as the Exchange Yard candidate for owner play.** It makes the yard's first promise true, joins the front and back halves, and gives the far wall a job, with one solid that belongs there.

Hold these opinions loosely until played:

- If the home-coming lines feel earned, the yard has its "one more shot". If the wall feels too far away to aim at, try the 18 m ramp, which in exploratory runs struck the wall lower and kept more lines in the back court.
- If Freight still feels thin, the missing piece is a receiver in the near court for lines travelling south. That would also raise the canopy's hand-off. I would add it only after the ramp has been judged alone.
- If the notebook reads as a checklist, remove it; nothing depends on it.

I would not add a second incline, widen the ramp past the dock, or tune the layout further against these sweeps.
