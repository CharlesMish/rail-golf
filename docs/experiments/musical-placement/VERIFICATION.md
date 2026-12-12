# Verification receipt

2026-11-30. Runtime code frozen at local commit `cf4ac679b190d8dbc80de267e56645456bd7284f`; later director commits add documentation only. Starting authority is PR96 `b49daa25a6b3723f19a45b36a4dad8298e3812d8`.

| Check | Result |
| --- | --- |
| TypeScript `npm run typecheck` | Pass |
| Repository `npm run lint` | Pass; zero errors, five inherited warnings |
| Production `npm run build` | Pass |
| Full `node --test tests/*.test.mjs` after build | 902/902 pass, zero skipped, 40.3 s |
| Foundry checker | 16 entries, 75 actual-Havok probes pass |
| All seven instrument and probe schemas | 73 probe cases admitted across seven instruments |
| Independent review | 10 checks pass, including 36 exhaustive grid cases; no remaining source blocker |
| Browser Web Audio | Complete 28-attack sextet, zero late scheduling, all 134 nodes finished; quartet/sextet WAV zero clipping |
| Rendered HTML/CSS | Desktop and 1280x620, 390x844, 844x390 viewport checks |
| Rendered physical Film | Unavailable: browser WebGL initialization fails |

The full build plus test invocation is equivalent to the repository `npm test` command, split only to retain concise logs. Environment Node 24; hosted CI independently passed on Node 22.13.0; see [publication receipt](PUBLICATION.md). No physics, recognition or budget expectations were weakened. The unsupported future-version fixture moves from version 2 to 3 because version 2 is now deliberately defined; explicit tests retain v1 four-part and legacy rejection contracts.

Independent final source review verified 74 baseline blobs unchanged: all `worlds/`, all pre-existing `public/` captures/compositions, physics/model/resonance/recording runtimes, Chamber/Score/Intent audio runtimes and seven-instrument registration. Historical Score route files are unchanged. The shared discovery UI only adds a code-owned return destination type. Shared Film and Score-model modifications are bounded by explicit opt-in, with legacy tests retained.

Original owner JSON SHA256: `05b6df5809ab7599cc68fdd09d80381d5b949b178ca9bc1e48dcfd85ec3a0463`. It is unchanged. Both new demos have separate names/identities and immutable embedded physical sources. No new capture is claimed from the latest screenshot.

See [independent review](INDEPENDENT-REVIEW.md), [browser evidence](BROWSER-VERIFICATION.md), [Film allocations](FILM.md), [demonstration and negative controls](DEMONSTRATION.md), and [authority](AUTHORITY.md). GPU frame rate, real touch interaction, output-device latency and subjective listening are outside this receipt.
