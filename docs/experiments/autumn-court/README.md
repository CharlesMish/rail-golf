# Autumn Court · Two more ways in

**Third-world audition** at `/autumn-court`. Based directly on [the original study](../tile-court/README.md) at `a3c2bbccd0e7d1358bcacc132cfc563a426907ae` (PR #118). Its [pinned preview](https://5f53dc00-rail-golf.charlesmish.workers.dev/lab/tile-court), route and shelf remain independent.

## A first round

Fire once from Stone path. Watch what comes back through the gate. Use Survey to see where the long gallery faces the tower. Choose a station to explore that space from a different angle.

- **Maple walk** puts the gate to one side. Try skimming the low tilework.
- **Inner crossing** starts inside the gate. Lift your aim a little at a time and watch the underside of each eave.
- **Gallery ridge** starts on the roof opposite the tower. Ease off the power. It is easy to clear the garden from here.

Gravel and paving end a shot. Maples inside the court are solid. The stream, outer woods and hills are scenery. Keep a line to come back to its starting setup. Restore is silent until you fire.

## Why new stations

The original side approach already makes a good low crossing. It leaves the tower at a distance and the wall across the line of sight. The two additional origins let the player approach the same tiers from below and from across the roofscape. A second ground approach outside the west wall and another beside the steps were weaker in the same survey. Neither ships as a station.

Every physical receiver, triangle, material response, ground test and boundary comes from the original court. Inner crossing stands at (3, 0, 40) facing −70°. Gallery ridge stands at (26, 12.1, 52) facing −90° on the flat crown of the eastern roof. Each has three positions. The nearer launch camera checks the sight line behind the carriage against the lantern maple. Both side views follow from the east with the existing triangle-level occlusion check. Fast changes of view remain possible under deep eaves.

A stream follows the four edges, with reed beds, maple crowns and dark pines between the garden and the distant woods. Every new landscape triangle sits past a termination plane. Thin inlays and a wider raked apron are surface colour. The physical bounds remain x −36…36, z −17…94 and y −4…88 m.

The additional origins warrant `playgrounds-tile-court-v2`. Its four local lines use `rail-golf:playgrounds:playgrounds-tile-court-v2` and check station height on restore. The original v1 key stays untouched. Browser saves belong to the current origin, so different preview hostnames have separate storage. To retire this audition, remove its entry and route, leave both keys in place and retain `/lab/tile-court` for earlier lines. The two established yards can ship independently.

## Engineering checks

Run from the repository root.

```sh
node --test tests/tile-court.test.mjs tests/autumn-court.test.mjs
node scripts/playgrounds/autumn-court-scan.mjs
```

The eight tests include six old-station comparisons of complete 120 Hz Havok paths, callbacks, records and terminal decisions. Only the start and end layout identifiers differ. They also cover paired eaves, a longer transfer, an early ground finish, an exit, sampled camera clearance, silent recall, wrong-height rejection, shelf separation and scene disposal.

The standalone production build, typecheck and targeted lint passed. The Babylon NullEngine fixture counted 56 world meshes, 51 static bodies, 50 casters, 156,238 vertices and 75,036 triangles. The two new nonphysical batches add 10,886 triangles and reuse the existing material. These are world counts, excluding the launcher, UI and per-frame browser draw costs.

Scripted software Chromium on the standalone production build showed the revised 1260 × 720 launch and Survey views. Fresh 390 × 844 touch emulation selected both new stations, fired a Gallery ridge line, displayed the two tower redirects and a 5.90 s finish, then kept it, reloaded and restored the ridge station. The earlier 1280 × 800 desktop pass also checked the restored aim and power. Local vinext used the ArrayBuffer fallback for Havok after a wasm MIME warning. One desktop-to-phone resize capture timed out and a separate extended desktop capture crashed after Survey. A fresh phone-sized run completed. Real hardware frame cost, sustained stability and owner play remain open.

<details>
<summary>Physical evidence and reproducible settings · spoilers</summary>

Each station received 546 centre launches with yaw −36° to 36° at 6° steps, elevations 6° to 50° at 4° steps plus 55° and 60°, and power 45%, 65% and 85%. The two extra trial positions exist only in the scan script. The grid is a comparison of approaches, with no estimate of player success.

| Station | Ground | Any roof | ≥2 distinct roofs | ≥2 tower tiers | ≥3 distinct roofs | Exits | Settled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stone path | 343 | 102 | 14 | 3 | 2 | 203 | 0 |
| Maple walk | 261 | 64 | 14 | 3 | 2 | 284 | 1 |
| Inner crossing | 309 | 125 | 45 | 9 | 7 | 236 | 1 |
| Gallery ridge | 175 | 77 | 39 | 22 | 6 | 370 | 1 |
| West approach trial | 269 | 62 | 12 | 2 | 0 | 277 | 0 |
| Below steps trial | 308 | 86 | 21 | 0 | 2 | 238 | 0 |

Roof columns are subsets of ground finishes. They require qualified redirects on the named roof bodies. Rims and soffits count, coping and callback chatter do not. Distinct bodies are counted once. A high exit rate makes Gallery ridge better as a voluntary change of view than as the opening.

| Station | Yaw | Loft | Power | Ordered roof redirects | Ground | Matched neighbours |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| Maple walk | +24° | 26° | 45% | East cloister → gallery | 2.17 s | 6/6 |
| Inner crossing | −6° | 46° | 65% | Middle → lower tower | 4.06 s | 6/6 |
| Inner crossing | −12° | 38° | 65% | Lower tower → gallery | 5.10 s | 6/6 |
| Gallery ridge | +6° | 38° | 45% | Middle → upper tower | 5.90 s | 6/6 |
| Inner crossing | 0° | 34° | 65% | Lower tower → gallery → great hall | 8.11 s | 2/6 |

Each neighbour changes one setting by ±0.5° yaw, ±0.5° loft or ±1 percentage point of power. Matching requires the same ordered qualified roof sequence and a ground finish. Other contacts and final positions can differ. The long line also redirects from the hall terrace.

The middle-to-lower transfer strikes near 18.02 m from below at about 0.71 s. Vertical velocity changes from +13.16 to −3.23 m/s in that first contact step. The lower roof receives the descending ball near 11.79 m at 1.02 s and sends it up again. This is a two-sided eave exchange. A reliable cascade over successive upper surfaces remains unproven.

</details>
