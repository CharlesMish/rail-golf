# Rain Court — independent high-arc instrument study

Rain Court is an intentionally open instrument with four broad, inclined receiving surfaces. Its contribution is time before and between sounds: a descending shot can give one spacious note, or a short timber-to-metal answer. High arcs are ordinary intended play here. A longer western return exists, but is too sensitive to anchor the invitation.

This is an independent instrument authored on `research/intent-high-arc-20261129`, starting exactly at Chamber Studio handoff `1605088c9d13642a78e2d2fd6851e74391ae188c`. Its versioned identity is `rain-court-v1`. The original five instruments, physics, acoustics and saved histories are unchanged. `sourceBuild` declares that base; each measured report additionally records its actual running source SHA and hashes.

## Owner invitation

> Send a high arc into the open court. Let the flight breathe before it sounds; then try landing a little earlier, later, or in the neighboring court. A single note can be a complete contribution.

Use the authored starting setup for an initial visit. Watch the falling ball and the next flight. Then choose another broad receiving area and adjust one ordinary control at a time. The open center is a real gap, so deliberately choose a court rather than aiming between them. Overview is intended to show the whole flight; Launch remains available for aiming.

Keep a single sound if it gives another phrase useful space. Try the result in Studio with a busier source; whole-part transposition can place it beneath another contribution. No new bass register is built into this instrument. Compare a launch-aligned entrance with a first-impact entrance when that option is available.

Questions for owner play: does the anticipation remain enjoyable when seeking a note intentionally? Does the rebound make a single-note performance worth watching? Does the empty center read as a deliberate choice of courts or as wasted aim space? Are later receiving notes understandable without a recipe? Numerical recipes are only in [RAIN-COURT-TECHNICAL.md](RAIN-COURT-TECHNICAL.md).

## Design judgment

The four boxes are conventional stock ramps, not a new geometry capability. Each is 10 × 0.8 × 10 m, physically pitched by the existing 20° prefab. Two paired regions face opposite ways. The high descent supplies a strong top contact; the receiving slope can turn it into a new upward flight. The eastern pair creates a spaced answer, while other entries make useful single contributions. There are no seams, hidden colliders, extra coefficients, elevated launch station or artificial musical redirection.

The useful extension demonstrated here is authoring intent with existing parts. This does **not** establish a universal high-arc instrument schema, new synthesis, a low-frequency register, or a reason to add more editor controls. The authoring contract already supports the geometry. Studio's reversible interpretation and entrance placement should make this kind of sparse material easier to use.

## Evidence and limits

The official instrument/probe validator admits the immutable JSON and nine probe centers with eight ordinary neighbors each: 81 actual-Havok shots. Three primary families and a nearer fourth single-note family preserve their participating surfaces in every immediate neighbor. Independent review additionally probes wider ordinary aim changes; that report belongs to the separate review lane.

The longer western return is a useful negative: immediate elevation/power neighbors can reduce it to one note or silence. Inner edges can create surprising cross-court motion, and are retained as an explicit fragile example. We do not advertise those cases as reliable musical intentions.

A deliberately broad grid visits every surface but has substantial silence: 49/175 high-arc setups have positive-gain impacts, compared with 31/105 lower-arc control setups. These grids are different elevation strata with matching yaw/power axes, not human play frequencies or instrument scores. High arcs are not automatically more successful; their distinct finding is the delayed, descending interaction and long upward rebound. Four robust local families matter more than grid density.

Removing only the distant eastern receiver produces a one-note opening instead of two, makes a direct shot to that receiver silent, and preserves the western single. Thus the answer is a genuine second physical relationship. All three captured primary sources reproduce byte-identically through reset and a fresh-to-five-original-worlds-to-Rain-Court construction history in the measured runtime.

Runtime-only resource cost is six static bodies and six meshes (four ramps, ground, tee), seven materials and five shadow casters; one dynamic projectile exists only during a shot. The simpler three-ramp control has five bodies/meshes and four casters. All repeated shots reset to baseline, switching reflects only the active world, and runtime disposal leaves zero bodies/meshes/materials/casters. Raw build/rebuild CPU values are reported; they are accelerated NullEngine measurements, not frame rates or memory measurements.

No rendered WebGL, phone performance, draw-call measurement or listening judgment is claimed by this author lane. The supplied Overview frames the authored regions and leaves headroom analytically; actual launch/Overview readability remains an integration/owner verification boundary. Strong high-arc impacts can be louder than gentle clustered material, so start with the existing Studio gain controls rather than changing the shared engine.

## Reproduction and integration

Import `worlds/instruments/studies/rain-court-v1/instrument.json` through the existing instrument audition flow. Admission to the new study catalog is the director's decision; it is not a permanent reference registration. The companion-compatible recordings are:

- `rain-court-west-foundation.json` — one spacious timber note.
- `rain-court-east-answer.json` — a short timber-to-metal answer.
- `rain-court-east-single.json` — a distant metal note.

Each is a validated Counterline recording with its own full WorldcraftLine, immutable captured physical world, actual contact performance, trajectory, and acoustic sidecar. They can be used by Studio without simulating another live ball. No stored source has been retuned or transposed.

Run from the repository root:

```sh
node scripts/instrument-foundry/validate.mjs worlds/instruments/studies/rain-court-v1/instrument.json --probes worlds/instruments/studies/rain-court-v1/probes.json --output docs/experiments/musical-intent/rain-court-validator.json
node docs/experiments/musical-intent/rain-court-measure.mjs
```

The measurement script captures the three complete recordings, paired controls, bounded grids, callback normals/velocities, construction histories and lifecycle counts. No additional runtime implementation is involved. Focused Foundry, exhibition and Counterline tests (25) pass, along with TypeScript and lint of the new script. Full repository lint/build/test validation belongs to the integrated candidate.
