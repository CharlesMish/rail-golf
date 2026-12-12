# The Art of the Line · Physics comparison

The reference is the [owner-played #114 runtime](https://github.com/CharlesMish/rail-golf/commit/063fbc1107619ac12e3a367ed4ed27d331d5a3a6). A separate checkout supplied the original scene builders, control values, solver, contact logic and termination rules. The [29 reference digests](../../../tests/art-flight.test.mjs) were collected there before attaching the new artwork in the candidate.

| Mode | Shots | 120 Hz steps | Raw callbacks | Endings |
| --- | ---: | ---: | ---: | --- |
| Timber challenges | 6 | 3,824 | 13 | Four Delivery aces and two trick stamps |
| Timber Free Play | 11 | 6,928 | 1,099 | Nine ground contacts, one exit and the mill roof cutoff |
| Exchange loading ramp | 10 | 6,196 | 63 | Nine street contacts and one exit |
| Exchange canopy | 2 | 1,273 | 16 | Two street contacts |
| **Total** | **29** | **18,221** | **1,191** | **29 exact matches** |

The tests include all three challenge cards, both directions through the banks, a glance, a pad activation, an empty high arc, a clean crossing, a pier brush, a deck return and a near miss against its edge. Both Exchange layouts use Forecourt and Freight. The unchanged Timber roof stall alone accounts for 1,075 callbacks. The ball still stops after 1,561 steps on that line.

## Where the player sees contact

In the previous default view, the nose could appear to cross a wall nearly a metre before the collision. The new silhouette stays within the original sphere. These measurements use the active meshes of the [original Exchange round](../../../lib/mechanism-range-presentation.js) and the [new shared round](../../../lib/line-equipment.js), with their local transforms applied at the origin. The original Timber model uses the same dimensions as Exchange.

| Visible model | Rear to front along flight | Maximum radius | Meshes | Triangles | Vertices |
| --- | ---: | ---: | ---: | ---: | ---: |
| Open Lines | −0.850 to +1.410 m | 1.410 m | 3 | 1,202 | 685 |
| New shell and lens | −0.427 to +0.430 m | 0.430 m | 2 | 1,276 | 2,636 |

Flat shading duplicates vertices at facet edges. The mesh count alone understates that cost. Counts exclude the hidden carrier and alternate display.

## What matched

The [test observer](../../../tests/helpers/art-trajectories.mjs) wraps each fixture's solver step without adding steps or issuing impulses. Each shot's SHA-256 covers the launch setup, static body geometry and contact metadata, world transforms, physical materials, pre- and post-step positions and linear velocities, every raw callback with its step, body, point and normal, and the final game evidence. The transcript uses JSON number serialization without rounding or thinning.

The Timber Free Play fixture supplies the real collision ledger, qualified departures, rejections, pad activation, RUN and termination. For challenge shots the same courtyard fixture uses active targets. The swept path and contact tags must reproduce the [original challenge fixture](../../../tests/helpers/courtyard-physics.mjs) landing, ordered tags, Delivery routes and result. Exchange uses the original spatial session with the [architecture harness](../../../scripts/playgrounds/architecture-harness.mjs), complete impact stream and recorded evidence. These are physical histories. The optional arcade interpretation has separate tests.

With art active, the test dresses the built yard, fits the launcher to each station, changes charge and updates a visible projectile alongside the moving body. It checks the launcher axis against the station's muzzle, the single 1.5 kg dynamic sphere and its 0.43 m radius. A separate check measures transformed shell and lens vertices in several orientations, allowing 0.00002 m for world matrix precision. It tests alignment after a reversal, switches the optional ball display, and checks for retained geometry, materials, scene nodes and shadow registrations over three create/dispose cycles.

The scene checks require visible collision meshes to remain visible. They inspect the new texture coordinates on those meshes and test every above-ground landscape triangle against the edge of play. Even the nearest such triangle clears the bounds by 1.83 m in Timber and 2.63 m in Exchange, measured conservatively along a single axis.

## Reproduce

Run `node --test tests/art-flight.test.mjs` in the candidate after `npm ci`. To independently read the baseline digests, use a second clean checkout at the reference SHA with its dependencies installed. Set `OWNER` to its absolute path and run from the candidate root.

```sh
probe="$PWD/tests/helpers/art-trajectories.mjs"
(
  cd "$OWNER/tests/helpers" || exit 1
  test "$(git rev-parse HEAD)" = 063fbc1107619ac12e3a367ed4ed27d331d5a3a6 || exit 1
  {
    cat "$probe"
    echo 'for (const shot of examples) console.log(shot.name, capture(shot));'
  } | node --input-type=module -
)
```

Babylon NullEngine runs the Havok WebAssembly solver. The shadow list is simulated. Texture coordinates are assigned, but the canvas painting and sky panorama require a browser. The probe does not exercise GPU drawing, browser timing or the entire React input loop. Rendered and touch checks are separate. The matched cases support physical continuity across the presentation change. They cannot rule out an untested path or certify a particular device.
