# Autumn Court

**Independent architectural study** · Open `/lab/tile-court` on the study preview.

Based on Open Lines handoff `1d1619b8043a0b93f4849b69f056f3935248e3a5`. The route lives outside the home page and both existing yards.

## First visit

Fire once from the stone path. Follow the line through the gate and watch where it comes back. Use Survey to find the tower, then try a higher arc from the same place. Maple walk looks towards the long gallery. Try changing the power there before changing the angle.

Drag to aim, use the position selector to slide along the rail and choose Next shot to try again. Keep saves a starting setup on this origin. Restore leaves you in control of firing. Paving, gravel and grass end a shot. The ledges, garden stones and maples inside the court are solid.

## Design

The main axis runs from raked gravel through a vermilion gateway to four broad stone landings. A three-storey tower on a stone base narrows to the west. A long, low gallery closes the east side. The contrast gives the same launch position a low tunnel, a tall set of projecting eaves and a broad destination across the garden.

This is an original Japanese-inspired miniature. The bowed hips rise at the corners, their underside closes back onto the building and the upper floors retreat inside each roof. These recesses matter for play. A line can strike the underside of one tier on its way up, then catch a lower roof on the way down. A roof contact alone says very little about the next one.

Each solid uses the same indexed triangles for Babylon and a static Havok MESH. Thin tile seams, screens, painted wood, gate crest, fallen leaves, paving and gravel lines share one surface-detail batch. The distant woods and painted mountain ranges sit outside play. The whole garden uses two world materials, 54 meshes, 51 static bodies, 50 shadow casters, 133,004 vertices and 64,150 triangles in the isolated NullEngine harness. This excludes equipment and controls. These geometry counts exclude browser draw calls and frame timing.

The existing launch, sphere, gravity, fixed step, contact ledger, redirect qualification, first-ground and termination logic stay in the shared spatial session. The study uses the standard four-line shelf at `rail-golf:playgrounds:playgrounds-tile-court-v1`. No import schema, score, musical record, progression or public route changes. An opt-in final eye adjustment handles a fast return that finishes between two rendered frames. The same collision triangles clip the eye during follow. Survey is useful in tight spaces where the camera can change sides abruptly.

## Recommendation

Keep this as a separately reachable lab. The gate works as an immediate invitation, with genuinely different longer lines from both stations. The most elaborate transfers are sensitive to small changes. They would make poor required objectives. Before wider use, review the camera under overhangs on real devices, measure the tree and shadow cost, and play several rounds without the examples below. Reverting this isolated study leaves the previous candidate intact. Leave its shelf key untouched for future recovery.

<details>
<summary>Verification and launch examples with spoilers</summary>

Run `node --test tests/tile-court.test.mjs` for the solver, closed roof seams, positive and negative passages, recall, storage isolation and disposal. Run `node scripts/playgrounds/tile-court-scan.mjs` for a larger, deliberately tower-biased grid.

| Station and position | Yaw | Elevation | Power | Observed result |
| --- | ---: | ---: | ---: | --- |
| Stone path, centre | 0° | 14° | 85% | Through the gate, step return into forecourt, ground at 3.11 s |
| Stone path, centre | 0° | 5° | 84% | Clean passage, only the ground |
| Stone path, centre | 0° | 18° | 84% | Lintel stops the passage |
| Stone path, centre | 0° | 34° | 84% | Clears the garden without a contact |
| Stone path, left | −22° | 34° | 100% | Upper eave to middle tiles, ground at 5.98 s |
| Stone path, centre | −18° | 60° | 55% | Lower tower roof, hall roof and gallery roof, ground at 12.49 s |
| Maple walk, centre | 0° | 14° | 85% | Gallery terrace, north wall, east coping, plaster wall, ground at 5.68 s |

For the two-tier line, the rising ball hit the upper rim at roughly 25.2 m. Its measured vertical velocity changed from +9.5 to −11.9 m/s on the first contact step. It descended to 18.6 m at the middle tiles and left that contact sequence with +23.1 m/s vertically. This demonstrates an underside-to-top rebound. There is no evidence here for a reliable cascade down three top faces.

Of 1,323 sampled launches, 580 ended at first ground, 741 left the bounds and two settled. Among ground finishes, 55 had qualified redirects on at least two distinct roof bodies, including 23 involving two tower tiers. Ten involved three or more roof bodies. These counts include rims and undersides. The grid deliberately samples the tower and overlaps a few settings across its two passes. It gives no estimate of ordinary player success.

Changing only yaw by ±0.5°, elevation by ±0.5° or power by ±1 percentage point retained the exact ordered qualified features and termination on 2/6 neighbours of the opening, 0/5 of the upper-to-middle line, 1/6 of the three-building transfer and 1/6 of Maple walk's opening. Full power has only one valid power neighbour.

The isolated build, typecheck, targeted lint and 26 tests across six files passed. Tests sample sight lines at simulated 60 Hz along four real 120 Hz traces. The opening and two-tier fixture stayed within 2 m of camera travel per sampled frame. Some confined lines needed larger corrections. Software Chromium checked the rendered 1280 × 800 launch, Survey, stations, flight, result and Keep/Restore. A 390 × 844 touch emulation also fired the opening, changed views, kept the line, reloaded and restored to Ready without a new shot. The local vinext server returned a generic wasm MIME type, so the browser used the ArrayBuffer fallback to load Havok. These were scripted checks. Real-device performance, touch feel and owner play remain open.

</details>
