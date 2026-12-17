# Counterline — Collection & Acoustic Expression

This is an opt-in experiment at `/lab/collection-expression` and its discovery routes, branched from Play & Compose handoff `4ca88b9626bcba7da6b7f2e18d3badad293ee10a`. The owner-played runtime remains `7d2d23bbbe6fcba2b4782e62fa7599c15e1483ca`; PR110 and every old route remain available. Production main started at `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`.

## Collection and capacities

| Object | Candidate limit | Meaning |
| --- | ---: | --- |
| Shared collection | 64 phrases, 3,600,000 UTF-8 bytes | Original physical paths and captured acoustic sidecars; no eviction |
| Pinned working set | 12 references | Ordering/filter only; no duplicate physical copies |
| Live companions | 2 recorded sources | Alongside exactly one new physical shot |
| Studio | 6 composition parts | Unchanged; 24 source phrases per individual composition |
| Historical Keep shelf | 4 entries | Unchanged key, schema and original routes |
| Historical Chamber library | 24 phrases | Unchanged; explicit read-only recovery bridge |

`rail-golf:phrase-collection:v1` holds one atomic JSON value containing phrases and pin references. Discovery and this studio use that same key. A phrase does not have to be copied into the Keep shelf to become a companion. Composition source snapshots remain self-contained intentionally: removing a collection entry cannot erase saved music. New collections do not rewrite the legacy library, shelves, receipts, recordings or ensembles. Recovery is explicit, repeatable, and never deletes old entries. Imported/current names win on exact duplicate source identity.

Phrase identity retains the established fingerprint of the entire immutable physical source plus captured acoustics. Full canonical data are also compared: a hash is not proof of equality. Repeated collection of the same shot is idempotent. A new shot with a new physical ID is a separate performance even if its path happens to repeat. Same physical ID with different history fails closed; same history with a distinct valid acoustic sidecar stays a separately identified interpretation. Companion menus carry phrase IDs so those interpretations cannot collapse to one line ID.

The new studio forks the earlier acoustic workspace on its first write into `rail-golf:collection-studio:v1`. The older acoustic workspace remains readable and unchanged. On a different preview hostname, export/import is necessary; browser storage does not cross origins.

## Persistence and backup

A page holds the origin-wide Web Lock `rail-golf:collection-editor:v1` while editing. A second candidate page is read-only; browsers without this locking capability refuse durable writes. The synchronous localStorage compare/write occurs under that lease, with an exact expected-raw check. External changes produce a visible stale-page refusal. Corrupt original bytes are not overwritten. Quota/security failures leave saved data untouched, retain validated changes in page memory, show an export warning, and register a before-unload guard. Collection and studio are separate keys: a whole-workspace import can persist one and fail the other; the warning and full in-memory export remain available. This is explicitly not a multi-key transaction.

Portable formats:

- Collection JSON: originals, names, pins; up to 3.6 MB.
- Individual original phrase: unchanged historical Chamber phrase format.
- Whole workspace v1: collection plus the acoustic studio, draft, saved compositions, tunings and independent voice assignments; up to 8 MB. Both sides and all source conflicts are validated before applying. Historical composition/workspace imports remain accepted.
- Audition WAV: chosen voice, full physical pre-roll and full natural/damped tails through the existing acoustic renderer. Original JSON never adopts the audition voice.

Measured compact serialized sizes of the three real Bow and answer captures are 10,584, 10,419 and 28,565 UTF-8 bytes. A size-only projection of 64 captures in that mix is 1,051,650 UTF-8 bytes (2,103,172 bytes as a UTF-16 estimate). It is not a valid collection of 64 distinct performances. Count and byte limits are independent: 64 maximum-size 300 KB phrases will not fit. The count ceiling improves practical capacity for current captures without promising a larger browser quota.

[MDN's storage quota documentation](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) describes about 5 MiB of localStorage per origin. Accounting and usable capacity vary, and earlier work shares that budget. The UI reports both actual UTF-8 serialization and an illustrative UTF-16 size; neither is advertised as free space. The much larger IndexedDB quota and `navigator.storage.estimate()` are not used as a localStorage guarantee. No application code silently evicts saved performances. Browser clearing, private-session expiry and browser storage eviction are outside that guarantee; portable backups remain necessary. IndexedDB is a future capacity option, not required for this bounded experiment.

## Acoustic expression

After a completed shot, Hear latest shot can play Original, Concert Marimba, Hard Rosewood, damped Marimba or Muted Bronze without collecting it or visiting the studio. Each collected phrase has the same audition. Selecting a voice is silent. Fire, restoration and voice change stop audition; blur, hiding, navigation and unmount cancel playback/preparation. Late async results cannot start sound or download after cancellation.

This is recorded audition, not live revoicing. Immutable collision history, physical material, captured interpretation and synthesis voice remain separate. Existing companion and live-strike audio remains unchanged. Original is always available. No world-default or per-surface acoustic assignment was added.

Live interpretation was considered and deliberately deferred. Recorded admission sees all future attacks; a live projectile does not. A safe future live scheduler would need incremental reservation of full source/node lifetimes, including both known companion tails and each newly arriving impact, plus total-work and timing admission. It must explicitly stop/refuse when a new strike cannot be admitted, not truncate earlier natural tails or silently drop notes. Reusing the old 2.4-second attack-window check alone would undercount long Heartwood tails. This experiment obtains immediate discovery comparison without that unsafe shortcut.

Recorded audition, studio playback and WAV use the same existing acoustic plan/voice adapters and full-lifetime limits: 36 attacks per 2.4 seconds, 256 simultaneous sources, 800 conservative graph nodes, 4096 total sources, 180 seconds full output. No limit or watchdog was relaxed.

## Donor comparison

Actual `CharlesMish/heartwood` `synth.js` at `b034f023e7b22b99f6183cc8436ad9d564f312ca`, blob `3cfd83f85dc4c41de44b33b9e1333ab2f20bda96`, supplies the compared presets. `measurements.json` retains their exact settings and plan measurements at C3/C4/C5. All comparisons use the already-vendored pass-5 engine, with dry room/spread routing. This is numerical comparison, not subjective listening evidence.

| Donor preset | C4 full plan lifetime | Choice |
| --- | ---: | --- |
| Concert marimba | 14.360 s | Existing control, unchanged |
| Hard rosewood | 12.084 s | Existing brighter wood, unchanged |
| Soft wood | 9.949 s | Another wood contrast; not added |
| Silver bell | 35.470 s | Contrasting but long resource occupancy; not added |
| Bronze pair | 27.158 s | Existing experimental historical voice |
| Bronze — muted | 4.058 s | Added as `heartwood-muted-bronze-dry-v1` |

Muted Bronze uses the donor's paired metal modes, damping .8, length .25, beat .18, and complete computed natural tail. Its shorter life comes from that actual preset, not an invented hard gate. The music-box donor remains unlocated; no substitute is labelled as it. Per-part revoicing remains one menu. Historical acoustic identities and Concert Marimba parameters are unchanged.

## Repertoire

Featured: Descending Resonance, Chime Terraces, Hairpin, Ricochet Hall, Far Floor, Cloister. Further listening: Exchange, Antiphonal Arc, Answering Bow, Rain Garden. Variants: the six second-foundry shortlist instruments. Studies: Rain Court, Reply Benches, Glass Shelves, Faceted Arc. All twenty definitions are byte-identical to their prior catalog entries. No geometry, opening setup, pitch, identity, physics rule or larger ensemble was introduced. Answering Bow's surrounding-environment work remains a separate question.
