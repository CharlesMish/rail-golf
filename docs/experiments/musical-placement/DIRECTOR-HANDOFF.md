# Musical Placement & Sextet — director handoff

The useful advance is a common musical language for the ruler and the editor. Bar/beat entrance and repeat-spacing controls convert explicitly into precise seconds, while complete captured flights remain the placement constraint. Six parts are a bounded expansion of recorded arrangement; they do not create additional physical simulations or a larger acoustic attack allowance.

## Authority and delivery

Starting authority: PR96 at `b49daa25a6b3723f19a45b36a4dad8298e3812d8`; owner-played runtime `b061cd1fe4273e3148c193dce85f8e182ebe3bcc`. New branch `research/musical-placement-sextet-20261130`, new route `/lab/counterline-placement`. Production main remains `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`. Published runtime: `93977744500a00643ca6434d55d2b58c0a2ea221`, [draft PR97](https://github.com/CharlesMish/rail-golf/pull/97). [Pinned audition](https://397780c0-rail-golf.charlesmish.workers.dev/lab/counterline-placement). See [publication receipt](PUBLICATION.md) for hosted checks, exact tree equivalence and final documentation authority. No production merge or deployment is performed.

See [authority and owner evidence](AUTHORITY.md). All seven instruments, historical physical/acoustic captures, prior route files and prior pinned previews remain preserved. The sole existing discovery UI change is an additional code-owned return destination. Shared model/Film changes are explicitly bounded and preserve historical defaults.

## Selected implementation

- Bar/beat/fraction entrances and seconds/beats/bars repetition controls share the timeline's reference BPM. Changing units does not rewrite an untouched time. Changing BPM changes only the grid.
- Repeat spacing snaps explicitly, independently of first-entrance snapping. Impact-anchored placement aligns the chosen impact, retaining its entire approach and negative launch pre-roll.
- Complete-flight ghosts, inline conflicts and exact timing receipts precede commit. Nearest-grid fitting includes rate, repeats, same-part flights and the complete playback bound; exact fits between grid points remain legal.
- Duplication proposes one new performance after the group's final entrance. Pending settings affect only the copy, and copy fitting moves only the copy. Separating committed repeats preserves every entrance, source and acoustic event and remains reversible through Undo.
- Explicit Score v2 admits one through six parts. Old Score v1, Intent and Chamber keep their four-part contracts. The new route's composition key is separate; legacy imports and original-source export remain supported.
- Six-view Film opts in through code-owned configuration. Quartets retain 2×2; sextets use 3×2 landscape or 2×3 portrait. One engine/scene replays original paths; no Havok instances are created.

There is no tempo-conforming command, persistent beat lock, note editing, new instrument, new synthesis engine or attack-budget expansion. This keeps the new controls directed at the owner's demonstrated task.

## Editable demonstrations

**After the rain · four-bar placement study** preserves all five owner sources, four part settings and tunings. At 60 BPM it gives the long Rain Court flight enough room for the later same-part answer without trimming or accelerating it. Its 25 impacts occupy the four-bar musical region, with complete physical pre-roll and natural tails retained.

**Six worlds · room to answer** uses six distinct validated recordings from Exchange, Hairpin, Antiphonal Arc, Chime Terraces, Descending Resonance and Rain Court. Its 90 BPM eight-bar structure introduces a returning motif, contrasting answers and a sparse foundation. All parts have genuine idle time. These are intended musical roles in this arrangement, not permanent rankings or classifications of the instruments.

| Workload | Quartet study | Sextet study |
| --- | ---: | ---: |
| Complete recorded flights | 7 | 9 |
| Musical attacks | 25 | 28 |
| Peak attacks in 2.4 seconds | 8 | 7 |
| Scheduled source nodes | 117 | 134 |

The sextet is less attack-dense than this quartet, although it schedules more total nodes and needs more rendered views. Dense controls reject a 49-overlap sextet and a rate-compressed 38-overlap quartet under the unchanged 36 limit. Lower gain does not evade admission. See [demonstration evidence](DEMONSTRATION.md).

## Engineering evidence and limits

[Placement contract](PLACEMENT-CONTRACT.md) and [sextet contract](SEXTET-CONTRACT.md) document exact conversions, bounded candidate previews, storage separation, immutable source handling and compatibility. [Independent review](INDEPENDENT-REVIEW.md) challenges grid fitting, stale editing state, source independence, old storage boundaries and invalid copy pitches.

[Film evidence](FILM.md) compares controlled four/six allocations and repeated switches using Babylon NullEngine. The six-part control uses six cameras, 96 meshes and 60 materials, with no physics bodies, shadows or textures. Repeated four/six switches and double disposal leave no resources. These CPU/resource measurements are not GPU frame-rate evidence. A narrow exact-contact presentation correction avoids inverse-clock binary64 drift at an exactly scheduled impact; it does not change a captured path or any physical outcome.

Rendered HTML/CSS controls and actual browser audio are checked separately in [browser verification](BROWSER-VERIFICATION.md). WebGL is unavailable in the research browser, so six-view physical rendering, real-phone behavior, output-device latency and listening remain owner checks. No audiovisual exporter is claimed.

The final automated check receipt is [verification](VERIFICATION.md). One historical unsupported-version test now uses future version 3 because version 2 is explicitly defined; its rejection assertion is retained, and new tests prove v1 still refuses six parts and historical entry points refuse v2. No physics expectations or acoustic budget tests are relaxed.

## Director recommendation

Keep musical coordinates as a convenient explicit interpretation of a stable seconds-based arrangement. The current task does not require tempo locking or more timing modes. The most valuable test is whether setting a two-bar repeat, seeing the physical constraint, and fitting an answer now feel like one coherent musical action.

Six parts deserve this sparse audition, with the same acoustic budget and explicit refusal of excessive density. The additional value should come from distinct gestures and useful silence, not filling all six panels. Before considering nine parts, obtain owner evidence that six-view framing remains readable and that the additional independent contributions improve the composition rather than obscure it.

Start with the [short owner guide](OWNER-GUIDE.md). The original owner JSON is unchanged; all demonstrations have separate identities.
