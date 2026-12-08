# Acoustic Foundry: Listening & Articulation

The experiment now combines recorded composition, reversible per-part voices, and both instrument collections in one non-production studio. The preferred menu is intentionally small: Original, unchanged Concert Marimba, faithful Hard Rosewood, and a separately identified damped Marimba. Bronze and Husk remain available under experimental/historical choices.

## Open the audition

- [Listening Studio](https://13b83036-rail-golf.charlesmish.workers.dev/lab/acoustic-listening)
- [Matched voice audition](https://13b83036-rail-golf.charlesmish.workers.dev/lab/acoustic-listening/audition)
- [Original seven instruments](https://13b83036-rail-golf.charlesmish.workers.dev/lab/acoustic-listening/discover)
- [Six PR100 shortlist instruments](https://13b83036-rail-golf.charlesmish.workers.dev/lab/acoustic-listening/shortlist)
- [Draft PR #103](https://github.com/CharlesMish/rail-golf/pull/103)
- [Spoiler-free owner guide](OWNER-GUIDE.md)
- [Engineering contract and donor decisions](CONTRACT.md)
- [Verification and limitations](VERIFICATION.md)

The earlier Acoustic Foundry remains at its existing preview and at this deployment's `/lab/counterline-acoustic`. Existing Musical Placement remains at `/lab/counterline-placement`. PR100's two further research studies stay separate from its six shortlisted instruments.

## Design decision

Concert Marimba is the only new voice in this commission's lineage with positive owner listening evidence. It remains the control, unchanged. Hard Rosewood is a faithful contrasting candidate, not a claim of a better sound. Damped Marimba is an optional articulation for arrangements where resonance crowds the next entrance.

I recommend owner comparisons on familiar phrases before adding more voices. Natural Marimba and Rosewood should be compared at matched level, then in the intended mix. Damping should be judged on sparse foundation notes as well as repeated phrases: its resource saving is useful, but musical body matters more than the saving.

The numerical evidence supports distinct articulation without changing the first 60 ms or physical history. In the same captured sextet, conservative peak sources fall from 215 to 93 and full output from 40.137 to 27.947 seconds. The measured browser run finished all 288 damped sources naturally. This establishes feasible implementation and cleanup, not enjoyment.

Music box was not located in the specified Stem Orchestra authority `030ef88f26c906359d657a4904947d71a0f2a892`. No substitute was invented. Hatchery Glass is deferred because the available fixed extraction would omit defining feedback/pitch behavior; a faithful further adapter is not needed to judge this palette.

## What is integrated

Each composition part has a versioned voice assignment. Original comparison remains available; tuning, rate, timing, gain, pan and immutable physical sources remain intact. Arrangement and voice changes share Undo/Redo. Saved interpretations have their own voice snapshots, independent of later draft edits. Playback, WAV and Film use one acoustic interpretation and controller clock.

The original seven and six PR100 shortlisted instruments collect into the shared Phrase Library and return to this studio. Their geometry and authored discovery sound are unchanged. Revoicing happens to captured material during composition, not to collision properties or the live physics engine. Claude's subsequent instrument/control work is not included.

The portable `rail-golf-acoustic-interpretation` v1 remains compatible. A bounded `rail-golf-acoustic-studio` v1 stores separate draft/saved assignments, and `rail-golf-acoustic-workspace` v1 packages that store with the Phrase Library. Imports and reloads are silent. Old routes and storage remain available; different preview hostnames still require deliberate export/import to transfer browser-local material.

## Source and publication authority

| Role | Exact SHA |
| --- | --- |
| Production main, verified unchanged at handoff | `4a2be20984da4e50d7f87f37e59d7d61ff384e2c` |
| PR99 starting handoff | `b2fc6a0076de45fb1aca37810041fb1f4595b638` |
| PR99 owner-played runtime | `314bb113701c2391ce3aafc229f6b4abeaab8f39` |
| PR100 preserved second parent | `e4f789d06e432dbc21a9b92fe27fa4b62a40fcaf` |
| Published integration checkpoint | `25754ef054b5a5a83697239ec40af7cc9dcf6e6b` |
| Published and browser-tested runtime | `d7d51dbbccc4fd22c9d0f1a7e13645f864cdbd1e` |
| Heartwood donor | `b034f023e7b22b99f6183cc8436ad9d564f312ca` |

Branch: `research/acoustic-listening-20261208`.
PR103 base: `research/counterline-acoustic-foundry-20261208`.
The integration checkpoint is a real two-parent merge preserving PR100 ancestry; no foundation branch was changed. Runtime tree: `b06a4bc8ad32117e343b53fb9f7f28e2e9cad0e7`.
Cloudflare non-production version: `13b83036-3e04-4ae5-a447-c43cd9bd9548`.
The final evidence commit's exact SHA is recorded in the PR body; its parent is the runtime above. It changes reports and an evidence utility only, so the pinned audition remains the tested runtime.

No production merge, production deployment, force push or historical-record rewrite was performed. PR99 and PR100 remain independent recoverable contributions.

## Acceptance boundaries

922 tests passed, TypeScript/build passed, lint has no errors, and actual Havok regressions passed (75 Foundry + 374 shortlist shots). Exact runtime GitHub verify and Workers build both succeeded. Actual browser audio and exported WAV had no clipping in the measured cases; full-lifetime admission remains unchanged.

WebGL was unavailable, so this is not a new rendered Film or instrument sign-off. No subjective listening was performed by the agent. The final browser file-import trial was interrupted, and mobile layouts were not reverified; automated serialization tests and actual exports passed. The workspace was replaced after that interruption. Published source was safe; the handoff labels the retained audio measurements as condensed observations rather than preserved raw traces.

Owner listening should decide the next step. In particular: does Rosewood complement Concert Marimba at matched levels, and when does damping improve a phrase enough to justify selecting it? Neither Bronze's exclusion from preferred choices nor a resource reduction settles those musical questions.
