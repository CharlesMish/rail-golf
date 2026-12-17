# Counterline — Play & Compose integration authority

This is an experimental integration of PR103 and PR109, not a production promotion or a ranking of the unplayed candidates.

## History

- Production main: `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`, verified unchanged at start.
- Acoustic parent, PR103: `2da7018b57c63d944c3c8417c61b5d37825fef59` (tested runtime `d7d51dbbccc4fd22c9d0f1a7e13645f864cdbd1e`).
- Physical/control parent, PR109: `62ea0233bd0f41fb4a963f0c25bee69cd6ff63f6`.
- PR109 includes PR107 `9cfaf7c1a80088c92772a73c9041b37742ea6712` and PR108 `fdc99416d39ed701a587c6eb76241c0da216f8b0` by ancestry.
- Common ancestor: PR100 `e4f789d06e432dbc21a9b92fe27fa4b62a40fcaf`.
- New branch: `research/counterline-play-compose-20261209`.
- Two-parent integration checkpoint: `fc63cc089a36abb111bffa0687652bf27ca880a9`.

Only the discovery component conflicted textually. The merge retained both direct-aim controls and Listening Studio's destination option. No prior branch or preview was overwritten. See PUBLICATION.md for the tested runtime, draft PR and pinned deployment once checks complete.

## Semantic integration

The former Listening Studio restoration expression replaced a `/lab/counterline-placement` prefix. Claude's new collection correctly returns `/lab/counterline-playable`, which does not have that prefix. A textual merge alone would therefore send a restored new instrument into the previous composition workflow.

`playComposeRestorePath` explicitly maps the existing collection classification to the integrated discovery routes. The same discovery component accepts `/lab/play-compose` as its return destination. All eighteen main instruments and both research comparisons are covered by route tests. Unknown but valid physical snapshots still use the existing exact-snapshot restoration bridge; no geometry is inferred from a route or name.

The integrated studio and matched audition are parameterized views of Listening Studio, not copies of its playback engine. They share its bounded acoustic workspace and the existing Phrase Library on the same origin. The old routes keep their original defaults and links. New collection selection adds no schema fields to physical or musical records.

All three main discovery collections use Claude's direct controls. The original seven, Grok shortlist, five Claude instruments and two research comparisons retain their definitions. The curved geometry contract, live collider and recorded Film representation are taken unchanged from PR109. No physics, voice engine, watchdog, resource limit or ensemble size is changed by the integration work.

## Example and evidence

`public/play-compose/bow-and-answer.json` is an acoustic interpretation with its own identity. Its three physical sources were freshly captured in actual Havok at 120 Hz from the integration checkpoint's unchanged physical modules. The generation script uses authored opening settings. It never predicts paths. Answering Bow's recorded D–A remains intact; an optional C–G surface tuning belongs to the score. Natural Marimba, Rosewood and damped Marimba belong to the parts.

Successful numerical setups and exact contact data are in `capture-evidence.json`, separate from the owner guide. `scripts/play-compose/make-study.mjs` reproduces the capture procedure; rerunning intentionally records the current source build and creates new capture identity where applicable. It must not overwrite the shipped study casually.

`tests/play-compose-integration.test.mjs` connects real capture, collection, tuning, rate, revoicing, save/load, export/import, silent restoration, re-fire and Film mesh construction. It asserts that the physical source is unchanged, that the Film contains the bow's actual triangles with no collider, and that unsupported geometry is refused by the pinned older validator.

`scripts/play-compose/validate-collection.mjs` compares all five Claude collections' original probes and ordinary neighbors against their submitted evidence. Exact trajectories, surface identities, pitches and timestamps remain mandatory. A first strict gain comparison found one-last-bit floating-point evaluation differences; the report records maximum differences and a 1e-14 gain-only tolerance. No existing test or runtime rule was weakened.

Read `VERIFICATION.md` for completed checks and browser limits, and `OWNER-GUIDE.md` for the spoiler-free visit.
