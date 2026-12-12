# Render comparison

Each pair shows the [owner-played Open Lines build](https://github.com/CharlesMish/rail-golf/commit/063fbc1107619ac12e3a367ed4ed27d331d5a3a6) on the left and the [visual candidate before scoring integration](https://github.com/CharlesMish/rail-golf/commit/aefae6de0fec6ff205658299da346088f3cf15f4) on the right. Both halves are captures from the live Babylon canvas. The comparison omits HTML controls. Use `?look=classic` on either public yard for the original presentation.

## Equipment

The launcher is parked at Forecourt. The close view of the projectile follows a real shot, 0.633 seconds after release. These two inspection angles only exist in the disposable measurement build.

![Forecourt launcher before and after](evidence/exchange-launcher.webp)

![Projectile in the same inspection camera](evidence/exchange-projectile.webp)

## Timber Courtyard

Free Play at the opening station, then Survey and the normal follow camera 0.600 seconds into a shot.

![Timber at address](evidence/timber-address.webp)

![Timber in Survey](evidence/timber-survey.webp)

![Timber in flight](evidence/timber-flight.webp)

## Exchange Yard

The same sequence from Forecourt in the loading-ramp layout.

![Exchange at address](evidence/exchange-address.webp)

![Exchange in Survey](evidence/exchange-survey.webp)

![Exchange in flight](evidence/exchange-flight.webp)

## Render cost

The Timber trim now shares meshes where the material, render flags and caster policy match. The [batch test](../../../tests/art-batching.test.mjs) checks triangle orientation, world positions, normals, texture coordinates and live shadow membership. It also checks that the original physical bodies and tagged meshes survive. The 1024² blurred map uses one quarter as many shadow texels as the earlier 2048² desktop map.

| Yard | Meshes | Materials | Textures | Vertices | Casters | Shadow side | Address draws | Survey draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Timber | 379 → 109 | 27 → 32 | 6 → 8 | 44,008 → 52,957 | 327 → 57 | 2048 → 1024 | 1065 → 297 | 1033 → 275 |
| Exchange | 37 → 38 | 25 → 30 | 1 → 3 | 2,014 → 10,697 | 31 → 29 | 1024 → 1024 | 65 → 60 | 67 → 62 |

Both new views use a 2048 × 2048 painted atlas and a 4096 × 768 panorama. The browser reported mipmaps for both. At four bytes per pixel this is 28 MiB before mipmaps, about 37 MiB with them. This estimate excludes source canvases, browser allocations and driver overhead. The probe did not measure peak GPU memory.

### Opening frame cost

These are separate, back-to-back runs of the [reference](evidence/opening-before.json) and [candidate](evidence/opening-after.json) at the initial aiming camera. All timings are in milliseconds. The full capture runs above included concurrent work on the host.

| Yard | Median interval | Mean interval | Median submission |
| --- | ---: | ---: | ---: |
| Timber | 487.95 → 282.15 | 470.79 → 341.41 | 16.30 → 6.40 |
| Exchange | 16.70 → 81.10 | 19.46 → 94.28 | 2.50 → 2.85 |

Timber submits fewer draws and the software renderer still struggles in both versions. Exchange submits slightly fewer draws but spends considerably longer between frames. Treat this as a real cost on this renderer. Check aiming, rebound following and Survey on a hardware GPU and a phone before making the new look the default for everyone.

A separate short diagnostic tried reducing anisotropy on both new textures. At 1× the Exchange sign and ramp blurred, and neither yard showed a reliable speed improvement across repeated checks. The candidate keeps 4×. The sequential measurements in the table use the shipped settings.

### How to read the numbers

* The [before](evidence/before.json) and [after](evidence/after.json) files retain the camera poses, scene inventories, frame samples and both measured projectile positions. The paired images reduce each complete 1024 × 640 frame to 704 × 440. No change of crop or color grading was applied.
* Playwright drives the production build of each disposable copy in headless Chromium 158 on SwiftShader, with a fresh page for each yard. The layout widths are 1024 for Timber and 1364 for Exchange so both canvas backing stores match. Draws count actual WebGL calls, including the shadow and glow passes. Meshes include disabled scene members. Caster counts describe entries in the shadow map's render list.
* The probe skips 25 frames per normal view, then takes 16 consecutive samples. Interval is the time between starts of two render callbacks. Submission covers the application callback through the return from `scene.render()`. Software rendering, command buffering and concurrent host work can produce long stalls. This small sample cannot establish performance on a phone or a hardware GPU.
* For each flight pair the probe uses the normal power controls and fires the unchanged 80% setup from the default direction. A 30 Hz presentation clock while flying lets the real Havok session advance to the same time in both runs. The Timber intro camera also reads this clock. The timing samples above use the normal clock. The pairing check requires identical ball centres and elapsed times, camera position differences under 0.005 m per axis, direction differences under 0.0001 per axis and equal field of view. See [the separate physics report](PHYSICS.md) for full trajectories and contact data.

### Reproduce locally

Use Node 22.13+ and install dependencies in both checkouts. Set `OWNER` and `VISUAL` to the absolute paths of the two clean checkouts. Run the following in Bash from the checkout containing this report, with Sharp and Playwright available to Node. Use Playwright's Chromium or point `CHROMIUM_PATH` at an existing Chromium binary. Keep the temporary builds local. They expose test hooks on the window.

```sh
set -e
test "$(git -C "$OWNER" rev-parse HEAD)" = 063fbc1107619ac12e3a367ed4ed27d331d5a3a6
test "$(git -C "$VISUAL" rev-parse HEAD)" = aefae6de0fec6ff205658299da346088f3cf15f4
runner="$PWD/scripts/release"
work=$(mktemp -d)
node "$runner/art-compare-stage.mjs" "$OWNER" "$work/build-before"
node "$runner/art-compare-stage.mjs" "$VISUAL" "$work/build-after"
for side in before after
do
  (cd "$work/build-$side" && npm run build)
done
capture_yards() (
  cd "$work/build-$1"
  node_modules/.bin/vinext start --hostname localhost --port 3040 &
  server=$!
  trap 'kill "$server" 2>/dev/null || true' EXIT
  sleep 2
  ADDRESS_ONLY="$2" node "$runner/art-compare.mjs" http://localhost:3040 "$work/$3"
)
capture_yards before 0 before
capture_yards after 0 after
capture_yards before 1 opening-before
capture_yards after 1 opening-after
node "$runner/art-compare-pairs.mjs" "$work/before" "$work/after" "$work/evidence"
cp "$work/opening-before/metrics.json" "$work/evidence/opening-before.json"
cp "$work/opening-after/metrics.json" "$work/evidence/opening-after.json"
```
