# Collection & Acoustic Expression — verification

## Automated checks

- Full local suite: **966/966 passing**, zero skipped/failed (149.6 s). The final source also passed [GitHub verify](https://github.com/CharlesMish/rail-golf/actions/runs/48748239810/job/149857201533), whose workflow runs lint, typecheck and the build/full test suite.
- Production build and TypeScript check pass. Lint: zero errors, six existing warnings.
- Fourteen collection tests cover count/bytes, exact duplicate identity, conflicting history, distinct acoustic sidecars, pin bounds, historical recovery, corrupt/stale/quota refusal, editor lease, 64-entry backup and unchanged originals. Muted Bronze plans match actual donor settings across three registers and velocities.
- `physics-regression.json`: **432 actual Havok shots**, five newer instruments, central and neighboring launch settings. Paths and voiced pitch/time sequences match prior reference data; gain differences remain within the existing 1e-14 tolerance. Measurement was made in the candidate worktree before commit; the listed physics hashes remain unchanged in the published source.
- Repertoire tests preserve all twenty prior definitions and exact restore routing. No physical geometry or timing/resource limit changed.

## Browser workflow

`browser-evidence.json` records the production build footer `60c0280806`, a real Answering Bow shot, D4/A4 capture, idempotent collection, rename/pin/search, direct companion selection, Concert Marimba audition, Muted Bronze WAV export, silent world/setup restoration, refused writes in a second tab, placement of the same phrase in the studio, voice assignment, saved composition and exact downloaded whole-workspace reimport. It also checks 390 × 844 CSS-pixel layout and forced quota failure retaining saved bytes while exporting unsaved page changes. Zero page errors were recorded in the completed run.

`browser-final-first-shot-interruption.json` preserves an earlier run stopped by the existing physical-display watchdog. The harness permits up to three explicit Retry actions after a visible interruption; the completed published-source run required none. No application watchdog was relaxed. Headless software rendering is not a promise of real-device performance.

`storage-browser-evidence.json` describes the separate 64-entry file/import/selection/backup, delayed file-decode race, and actual isolated localStorage quota probe. These are synthetic distinct identities around one genuine capture, not 64 independently discovered performances. The 64-entry fixture serialized to 675,280 UTF-8 bytes (1,350,560 UTF-16 estimate). In the isolated Chromium quota probe, 5,177,344 ASCII characters remained intact after the next 65,536-character increment failed with QuotaExceededError. This is one browser measurement, not a cross-browser capacity guarantee. The harness waits for hydrated controls before acting.

`wav-evidence.json` measures a real rendered WAV: stereo 44.1 kHz, 4.8859 s, peak absolute sample about 0.02405 and zero clipped samples. This is renderer/export evidence, not a subjective endorsement of the voice or a loudness comparison. `measurements.json` compares actual donor presets and full-lifetime plans; no subjective listening claim is made.

## Reproduction and boundaries

Use `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`. The browser harnesses require Playwright and a Chromium binary supplied by the test environment; set `CHROMIUM_PATH` and optionally `RAIL_URL` (default http://127.0.0.1:3000). Start the production server and run `node scripts/collection-expression/browser-check.mjs`, then `node scripts/collection-expression/storage-browser-check.mjs`. These scripts are external test harnesses, not runtime dependencies. Run physical/browser checks without a simultaneous heavy build.

The pinned remote interface and source footer were verified, but that remote browser lacks WebGL. The actual rendered workflow was local Chromium/SwiftShader, not an iPad test. No subjective acoustic audition has been claimed. Unpredictable live Heartwood interpretation remains deferred; discovery offers immediate recorded-phrase comparison with full known resource admission. Original live sound, Concert Marimba, historical formats, shelves and routes remain available.
