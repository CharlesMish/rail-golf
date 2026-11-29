# Discovery and physical restoration bridge

Foundation: `9179453a28abe92d1cd20bd3e0483fe88effa5ae` (Independent Instrument Exhibition). Lane branch: `research/chamber-bridge-20261128`.

`/lab/chamber-studio/discover` reuses the five original exhibited instruments and the existing single-projectile Counterline player. Its opt-in `studioBridge` flag adds a return link and **Add phrase to Studio** after a completed physical shot. Collection copies the validated physical line and captured acoustic sidecar directly into the bounded Chamber library; it does not require a free slot on the four-Keep shelf. Names can subsequently be changed in the Studio. Failed acoustic capture or an interrupted shot cannot be collected through this action.

The original exhibition, Foundry and Counterline routes do not enable the flag. Their launch, fixed-step simulation, live audio, companion selection and historical storage behavior are unchanged. The only existing helper return change is that `restoreWorld` reports success to the new caller; existing callers ignore that return value.

## Restore is a new physical attempt

An explicit Studio Restore action queues one validated phrase in session storage. The discovery route reads it only after WebGL/Havok initialization succeeds, restores the recorded world, launch setup and captured acoustic interpretation, and consumes that exact request. It never fires, auditions or starts a transport. The player sees that pressing Fire creates a new shot rather than replaying the captured trajectory. Missing historical acoustic metadata keeps the existing canonical/total-speed fallback and is disclosed.

This distinction matters for Antiphonal Arc: restored geometry can encounter the documented construction-history sensitivity. Chamber Film and audio retain their original captured records; this bridge does not substitute the newly fired result for them.

A failed renderer leaves the request intact. Invalid request bytes remain intact with a visible warning. A successful restore cannot erase a newer request that arrived in the meantime. Session requests do not alter any historical storage keys.

## Validation

- Five focused bridge tests cover exact physical/acoustic preservation, one-use and stale-request behavior, invalid/oversized requests, safe collection, deduplication without losing edited names, saved composition/draft preservation, interrupted records, corrupt storage and quota failure. A fifth genuine captured fixture enters Chamber while a valid original four-Keep shelf remains full and byte-identical.
- All 35 existing Counterline tests pass, including actual-Havok solo/duet/trio record equality across equivalent stepping patterns.
- TypeScript passes. Targeted ESLint passes without warnings.
- These are headless/data checks. Rendered button use and a browser physical restoration still require a WebGL-capable browser; no rendered success is inferred from the unit tests.

The bridge does not add another projectile, change world identities, rewrite old shelves or promise deterministic historical re-simulation.
