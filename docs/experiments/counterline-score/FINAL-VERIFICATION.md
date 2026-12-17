# Final verification

Frozen local runtime: `710f38cc2cc3fb5bda77e73c0287ecb587858186`.
Published runtime: `b061cd1fe4273e3148c193dce85f8e182ebe3bcc`.
Both complete Git trees equal `b084843b929223e62102625c9908d843682d242c`.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | 0 errors; 5 inherited warnings |
| `npm run build` | Pass on frozen candidate |
| `node --test tests/*.test.mjs` after build | 850 passed, 0 failed, 0 skipped; final frozen run 33,004.615 ms |
| `node scripts/foundry/validate.mjs` | 16 entries, 75 actual-Havok probes pass |
| Seven instrument/probe validators | All pass; 73 supplied probe definitions |
| Independent focused review | 18 passed before final gesture guard; author TypeScript + 9 focused tests after guard; final full 850 includes all |
| Original physical/geometry/acoustic authorities | Unchanged; hashes in Foundry report |
| Owner original JSON | Byte-identical; SHA256 05b6df5809ab7599cc68fdd09d80381d5b949b178ca9bc1e48dcfd85ec3a0463 |
| Published source checkout | Complete tree diff is empty against frozen local candidate |

The initial direct test invocation before a build lacked `dist/server/index.js`, required by the pre-existing route smoke tests. Running the normal production build first resolved this setup dependency; tests were not changed or weakened. Final checks above ran against the built frozen source.

Existing build warnings about large chunks and incomplete Vinext route classification remain warnings. There are no new dependencies or changes to the lockfile. Rendered browser/audio checks are documented separately in [BROWSER-VERIFICATION.md](BROWSER-VERIFICATION.md), with concise measured receipts in [browser-audio.json](browser-audio.json).

No new fresh physical trajectories are claimed. The change derives musical timing from historical captures. Existing actual-Havok Foundry probes are regression checks, while rate/source/Film/audio comparisons operate on immutable recorded data.

Hosted CI and pinned-preview verification are recorded in the director handoff's publication addendum.

## Report portability follow-up

The initial hosted CI run passed 849/850 tests. Its only failure was byte-exact comparison of newly derived report gain values across Node 22 and Node 24. Report commit `2535f56100e6b6edee56237efcb00f332b9b7431` explicitly rounds only derived Hz/gain display fields to 15 significant digits. Original captures, hashes, event times, runtime plans, application files and editable comparison data are unchanged. The exact report regeneration assertion is retained, with an additional source/runtime preservation test.

- Final complete local suite: **851 passed, 0 failed, 0 skipped**, 34,687.297 ms.
- Owner evidence focused suite: **7/7** on both Node **22.13.0** (hosted CI version) and **24.22.3** (local version).
- Independent review found all 61 report JSON differences confined to declared precision metadata and derived Hz/gain display values; no blocker.
- No dependency or lockfile change. The built application remains identical to the pinned runtime above.

Final hosted CI status and the exact final publication SHA are recorded in PR96's body.
