# Independent instrument workshop

Preserve all five exhibition instruments unchanged. The strongest result for Chamber Studio is that short, accessible material already exists alongside longer journeys; no geometry variant is needed to demonstrate that collection and arrangement workflow.

This lane starts at `9179453a28abe92d1cd20bd3e0483fe88effa5ae` on `research/chamber-workshop-20261128`. The original instrument documents, physical engine, acoustic policy and opening setups were not edited. Exchange and Antiphonal Arc were deliberately outside this workshop's modification scope.

## Findings

| Instrument | Independently measured relationship | Decision |
| --- | --- | --- |
| Descending Resonance | Both familiar three-note descents retained their piece and pitch order at every one of eight ordinary neighboring settings. The direct single-note gesture did too. Longer ramp-led answers have more variation. | Preserve. Offer it as a source of a brief answer or a compact descending gesture, rather than requiring its grandest journey. |
| Chime Terraces | All eight valid neighbors of the central rise produced related material, ranging from three to seven impacts. No neighbor retained the identical piece sequence; simultaneous plate contacts and later receivers often change. | Preserve, with an honest invitation to collect clusters and alternate endings. Exact-sequence fragility is not silence or lack of material. No tuning or geometry repair is justified by this headless study alone. |
| Hairpin | Existing cross-lane shots change the lid pitch while retaining the floor/lid rhythmic exchange. A right-origin crossing retained its full pitch/piece order in all six valid immediate neighbors. | Preserve Fable's geometry. Cross-lane phrasing deserves further owner play before a staircase successor. |

The Hairpin staircase hypothesis did **not** become a demonstrated full staircase. A coarse 315-setting scan and a focused 150-setting follow-up found no traversal through three distinct lids in a single monotone lateral order. At most two different lids were reached in those samples. The five lids share the same center height; their inclinations differ. Calling the present result a vertical stair would be misleading. The samples do not prove a longer traversal impossible.

Hairpin's author-labeled `underpowered-patter` negative also illustrates a change of context: it is five repeated timber impacts spread across nearly four seconds, with gradually declining playback gains. That failed the author's intended floor/lid exchange, but could become sparse accompaniment. This is a composition hypothesis for listening, not a declaration that the negative experiment has become enjoyable.

## The fourth example source

`workshop-fourth-phrase.json` is a complete validated Counterline recording captured from **actual Havok**, using the unchanged Descending Resonance sparse opening. It contains one E4 impact at 0.800 s and ends on first ground at 1.675 s. Its acoustic sidecar records face-speed dynamics and the established tuned-even bank interpretation. The source's full recorded samples, impact history, setup and world snapshot are included; the arrangement may reuse them without resimulation.

It was chosen to leave space among the owner's three richer phrases. It is a research capture, not an owner performance. The recording uses a stable research-fixture ID and timestamp so regenerating this appendix at the same source can reproduce its serialized capture; these metadata are not an assertion of an owner's wall-clock session time.

## Accessibility sample and limits

The same bounded 81-setting grid was applied to each reference: three origins, three yaws, three elevations and three powers. These are sampled controls, **not** human discovery frequencies.

| Reference | Silent | One or two impacts | Three or more | Total |
| --- | ---: | ---: | ---: | ---: |
| Descending Resonance | 34 | 43 | 4 | 81 |
| Chime Terraces | 31 | 24 | 26 | 81 |

These counts do not rank the instruments. Terraces more often returned several impacts in this grid, while Descending supplied robust short gestures around known accessible openings. Neither is inferior because Exchange or Hairpin is currently more interesting to the owner.

The script fired 938 actual fixed-step shots in total, including original probes, valid ordinary neighbors, bounded scans and nine fresh-versus-world-switch comparisons. Boundary rejections remain explicit. Physics stayed at 120 Hz with the existing mass, radius, gravity, charge mapping and first-ground termination. Musical impacts and sport redirects stayed separate: the original Hairpin center swell contains five musical impacts but two qualified redirects; its long western roll contains nine impacts and two redirects.

## Construction history remains a replay boundary

Seven of nine sampled fresh-versus-switched comparisons had identical complete physical hashes. Descending's three tested families and Hairpin's three tested families matched. Two Terraces families differed:

- The central symmetric cluster had the same contact timestamps but reversed the order of its simultaneous upper contacts and reached the opposite middle receiver. Its last pitch changed.
- The displaced low traversal retained its pitch, piece and timing sequence but diverged later in the physical path and reached first ground one simulation step earlier.

This is evidence for **captured trajectory playback** in Chamber Studio, not a reason to alter the original world or regenerate historical recordings. A physical Restore is a new shot; it must not promise a sample-identical historical reenactment. The exact paired summaries and path hashes are retained in `workshop-evidence.json`.

## Resources and verification

| Runtime-only NullEngine scene | Static bodies | Idle dynamic bodies | Meshes | Materials |
| --- | ---: | ---: | ---: | ---: |
| Descending Resonance | 14 | 0 | 20 | 13 |
| Chime Terraces | 23 | 0 | 41 | 25 |
| Hairpin | 14 | 0 | 24 | 17 |

Each shot adds exactly one dynamic projectile. Every measured fire/reset returns to the preceding counts. Every session disposes to zero physics bodies, meshes and materials. The report retains scene construction CPU timings, but these are accelerated headless timings and are not rendered performance evidence. Presentation meshes, draw calls, shadow casters, audio nodes, WebGL frames and tablet performance were not measured by this lane. No geometry or live resource cost was added.

The reproduction script validates original instrument/probe inputs before firing, checks every terminal, checks resource cleanup, verifies the fourth recording through the authoritative capture validator and ensures source files did not change during the run. All generated source data is JSON; no binaries are required. Run:

```sh
node docs/experiments/chamber-studio/workshop-measure.mjs
```

`workshop-evidence.json` is the concise raw evidence packet. It preserves all positive-gain physical impact times; no spacing threshold, musical grid or analysis count changes playback. The complete fourth recording also retains every original performance impact and its captured acoustics. Repository-wide TypeScript, lint, build and tests belong to the integrated director verification, not a claim made by this standalone report.

Focused verification passed: 14 tests across instrument-foundry, instrument-author-validator, instrument-exhibition and instrument-restore-policy; ESLint passed for the reproduction script; `git diff --check` passed. These checks supplement the 938-shot measurement run and do not substitute for the integrated checks or rendered/listening review.

## Spoiler-free invitation

For Descending, collect one brief answer as well as a falling gesture. For Terraces, let a clustered strike suggest the next entrance instead of insisting that every contact become a separate melodic step. For Hairpin, change where you stand and listen for a different lid answering the timber rhythm; then compare a restrained shot with a stronger exchange.

The most useful next workshop would test whether these independently collected gestures retain their character inside a composition. A new stepped instrument should wait until owner listening establishes that something is missing which the current lateral exchanges and arrangement tools cannot supply.

Numerical settings and detailed sensitivity are isolated in [workshop-recipes.md](workshop-recipes.md).
