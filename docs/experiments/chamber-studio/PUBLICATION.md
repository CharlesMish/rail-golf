# Chamber Studio publication

- Draft PR: https://github.com/CharlesMish/rail-golf/pull/94
- Branch: `research/chamber-studio-20261128`
- Pinned audition: https://80e22b51-rail-golf.charlesmish.workers.dev/lab/chamber-studio
- Dedicated physical discovery: https://80e22b51-rail-golf.charlesmish.workers.dev/lab/chamber-studio/discover
- Previous live exhibition on this build: https://80e22b51-rail-golf.charlesmish.workers.dev/lab/instrument-exhibition
- Owner-played previous exhibition remains: https://dfd18621-rail-golf.charlesmish.workers.dev/lab/instrument-exhibition

The pinned runtime is **`761b6067344170703d667277ef0a2bee8d36bd2f`**. Its complete Git tree is `352ec0b786e60e664c0e195206274e46c3d3ad38`, exactly equal to locally verified `f6d9b6783c671508045c50b6cfbec647a1c4a91d`. Published commits use the GitHub connector; identical tree comparison transfers the complete local verification without pretending the separately created commit hashes are equal.

GitHub CI and Workers Builds both completed successfully for that runtime. Cloudflare version `80e22b51-4d6a-44b6-b59b-c73d24ccd0f0`, build `f0f4dd08-cbbc-4477-95ea-81a62549dc9d`. This is an immutable non-production version preview, not a production deployment. The browser loaded the pinned app, opened the genuine example and visibly reported `Build 761b606734`. See hosted-studio.jpg. Later documentation-only handoff commits leave this pinned runtime authoritative for play.

## Preserved authorities

| Authority | Exact SHA |
| --- | --- |
| Production main at start and publication check | `4a2be20984da4e50d7f87f37e59d7d61ff384e2c` |
| PR93 final handoff / branch origin | `9179453a28abe92d1cd20bd3e0483fe88effa5ae` |
| Owner-played exhibition runtime | `e5a984d25de70057536342c30041a4114da91eda` |
| Published Instrument Foundry baseline | `8278fee69fb1bd0c196c2d6fa258faaaaec452e6` |
| Authors' declared starter source | `3c67ceb9de1739c23092f6fdd8680b9047536a9f` |

PR93 remains open, draft and unmerged on its original branch. PR94 is based on PR93's branch, not production main. The exhibition, Foundry and their earlier ancestry remain explicit unmerged dependencies. No existing foundation branch was modified, force-pushed or merged.

## Recoverable published lanes

All published lane commits descend from PR93's exact handoff:

| Checkpoint | Published commit |
| --- | --- |
| Phrase model, storage and physical discovery bridge | `34bc750c022b9f2457acda05f63038b3a2cd5aa2` |
| Bounded audio scheduler, shared routing and stereo WAV | `4911e7f0ab91d2d5eca00b330f37567df7e4d76f` |
| Four independent captured-trajectory film views | `e6b6af242c224b8122a9d01366eb8d16aeda7b08` |
| Integrated workspace, genuine example, workshop and browser receipts | `761b6067344170703d667277ef0a2bee8d36bd2f` |

The local lanes independently originated at `9179453a28abe92d1cd20bd3e0483fe88effa5ae`:

| Local research branch | Final lane commit |
| --- | --- |
| `research/chamber-model-20261128` | `3ed9f02117262704a3f89578c8b72f18cc6f1b11` |
| `research/chamber-audio-20261128` | `ed13e98b8f334682149f87113d055909abb50f3b` |
| `research/chamber-film-20261128` | `d5ea1a39e9be066211216939c111a0b6e73379df` (see local lane history; equivalent content preserved in published film checkpoint) |
| `research/chamber-bridge-20261128` | `7fc43eeefd10a986ea90b08da5379aed857aaef7` (bridge plus buffered editor correction; integrated checkpoint retains both) |
| `research/chamber-workshop-20261128` | `2d60ad1339c672753c3e7a644bb8ff4d40dbf166` |
| `research/chamber-review-20261128` | `f8ddf859aab36aa1a612a50b9d1df803c6a079ad` (independent verification; delivered in final documentation commit) |

The published lane checkpoints are the durable recovery authorities; local lane hashes document authorship and integration history. See FINAL-VERIFICATION.md, BROWSER-VERIFICATION.md and DIRECTOR-HANDOFF.md for evidence and limitations.
