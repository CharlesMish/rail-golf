# Publication receipt — Counterline Acoustic Foundry

2026-12-08. Experimental draft; no production merge or deployment.

- [Draft PR99](https://github.com/CharlesMish/rail-golf/pull/99)
- Branch: `research/counterline-acoustic-foundry-20261208`
- Base: `research/musical-placement-sextet-20261130`, PR97 final `922b371675461f2a048432953431dfd54ee48e5b`
- Owner-played starting runtime: `93977744500a00643ca6434d55d2b58c0a2ea221`
- Final playable runtime: **`314bb113701c2391ce3aafc229f6b4abeaab8f39`**
- Runtime tree: `3289a60fa2c6158606bf1ab426d5d1f1a6a22cb6`
- [Pinned acoustic audition](https://d25a2e8d-rail-golf.charlesmish.workers.dev/lab/counterline-acoustic)
- [Same runtime's composition studio, with Film transport](https://d25a2e8d-rail-golf.charlesmish.workers.dev/lab/counterline-placement)
- Cloudflare version: `d25a2e8d-8da2-4cf6-8471-c9d75ee8aece`
- Workers build: `67e89650-e36b-4f8d-92c6-6ccc56414636`, **success**.
- GitHub `verify` on exact runtime: **success**, including lint, TypeScript and `npm test` (production build and repository suite).

The final documentation commit follows this runtime and changes only reports. Its exact SHA is recorded in the PR description and director's chat handoff. Keep the pinned runtime URL above for the tested audition; the branch alias is mutable.

## Recoverable checkpoints

1. `d5da533f28e62001b30801ab95e39487820f3e30`: first hosted acoustic runtime. [Pinned checkpoint](https://dd51da1d-rail-golf.charlesmish.workers.dev/lab/counterline-acoustic). GitHub verify and Workers build passed. Complete live playback, calibration, WAV and storage evidence were collected here.
2. `314bb113701c2391ce3aafc229f6b4abeaab8f39`: evidence plus two UI corrections (Film Play disabled conditions match the original transport, final elapsed label uses the completed clock). **All `lib/` acoustic code is identical to checkpoint 1.** Final preview opened, A/B render/preparation, shared Play/Stop and portable JSON import were checked; import restored the deliberately changed assignment silently.
3. Documentation-only handoff: publication receipt and final report links, no runtime changes.

Repository publication used native GitHub objects, comparing every uploaded blob and final tree to the checked local tree. The private donor files were read at their exact specified commits. Local development/checkpoint commit IDs differ from GitHub-created commit IDs because commit metadata differs; verified trees are identical. No force push or foundation-branch write occurred.

## Checks and boundaries

- Local full suite: **911 passed, zero failed/skipped**.
- Focused acoustic suite: **9 passed**.
- Foundry validator: **75 actual-Havok shots, 16 worlds, all pass**.
- TypeScript and production build: pass.
- Lint: pass, zero errors, six warnings (five pre-existing repository warnings plus one unused parameter in the unchanged Heartwood donor).
- Actual browser: 27 synthetic voice/register/strength cases, two renders each; complete mixed live run, 28 exact scheduled attacks and 222 naturally finished sources; zero clipped PCM in tested renders; explicit dense negative; matched WAV and silent JSON/storage recall.
- Desktop, short desktop, portrait and landscape CSS layouts inspected. These do not certify real touch hardware.
- WebGL initialization unavailable. No rendered Film quality, subjective listening, physical-phone performance or microphone-measured live/offline equivalence claim.
- Repeated browser PCM has small measured differences; deterministic event/noise plans are not claimed as bit-identical audio. See [verification](VERIFICATION.md).

Source donors, portable format, dynamics fallback, tail definitions, resource admission and matching are documented in [CONTRACT.md](CONTRACT.md). [OWNER-GUIDE.md](OWNER-GUIDE.md) is spoiler-free. No original instrument, physical capture, tuning, saved composition, previous branch or pinned preview was overwritten. Grok's physical submissions remain independent.
