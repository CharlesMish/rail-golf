# A Place to Begin

[First round](FIRST-ROUND.md) · [Release checks](CHECKS.md) · [Game draft #113](https://github.com/CharlesMish/rail-golf/pull/113) · [Website draft #80](https://github.com/CharlesMish/cmish.dev/pull/80)

## Starting point and design decision

The game repository's main branch was `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`. The live root returned HTTP 200, the Timber Courtyard game, Yard Gate and build `4a2be20984`. Its existing direct address was already `/courtyard`. Website main was `5bd1e9aa122bbab89937bcc104e898f8f7bec0e1`. The game candidate is isolated on `release/a-place-to-begin-20261212`.

Timber teaches a player to adjust a shot toward a target. Exchange Yard asks what else a shot can reach after its first bounce. A fixed opening shows the ramp, and the optional notebook gives a player something to try without prescribing a route. No separate scoring ladder or Linecraft curriculum is needed here. The research routes retain those experiments. Counterline is useful even for a listener who only wants to hear a sample piece and make music.

The root is a small entrance with three real canvas stills. The two yards lead, and the musical workshop has its own invitation. The help dialog uses the browser's modal behavior. Static pictures were captured from Timber Survey, the v4 Exchange Survey, and Chime Terraces Overview with overlays hidden. They were resized and encoded to WebP. Locally served Barlow Condensed and Manrope use the SIL Open Font License included with the assets. No remote font fetch or game player starts on the entrance.

| Address | Behavior |
| --- | --- |
| /courtyard | Existing Timber game, all three cards, stations, practice range, shot tools and route book |
| /exchange-yard | Loading ramp v4, both stations, saved lines, optional notebook |
| /exchange-yard?layout=forms | Canopy v3 with corrected gables and separate records |
| /counterline | Featured instrument ready to fire |
| /counterline/explore, /counterline/variants, /counterline/studies | The other public repertoire groups, all 20 original definitions across four groups |
| /counterline/studio | Compose, tune, revoice, watch Film, import and export |
| /counterline/audition | Compare recorded voices |
| /practice and /lab/* | Prior practice and research addresses remain in place |

## Integration boundaries

Main is an ancestor of both inputs. The merge base was `10b09baafc9d85eef0d87a630b55600d623dcde0` (#89). Merge `1e88fa5b01814f455495e7b96967dcbfe030e571` has both source parents. It can be reviewed separately from the public presentation.

- #111 handoff `2bbf3f36a06959916c83b6c31258d1d90e0145b8`, runtime `60c0280806e0a24bca561bd00ef4514aa0af33e6`, following the owner-played #110 runtime `7d2d23bbbe6fcba2b4782e62fa7599c15e1483ca`.
- #112 `d63fbd6f0abde117ac66e7405182918c251814d7` descends from #90 `bf471fab52b4584362dd03d2816d6433e878236b`, which repaired gable drawing.

Only SpatialLab and its session type declarations changed on both sides. The merged scene accepts an optional instrument audio adapter and exposes optional completed-record intentions. Exchange supplies the latter, so it continues to use the existing playground sounds. The indexed gable drawing, ramp, barrel geometry, spatial session and collision constants match the architectural source. Counterline's recording, curved geometry, Film, acoustic planning, export and collection implementations match the musical source. Public pages share these implementations and supply their own navigation and introductions.

The camera and launch settings are preserved. Earlier [yard measurements](../../experiments/exchange-yard/REPORT.md) show the tradeoff. Four of 28 named paths meet the new ramp, clean dock landings are rarer, and long roof shots can take time. Aiming south from Freight offers fewer interesting continuations. Survey and Stop remain available. Keep the canopy route available for owner comparison. Neither the ramp nor the #111 refinement has owner acceptance yet.

## Save continuity

- The same production host shares browser storage across / and /courtyard. Existing progress, recent lines, winning families and delivery records use the same keys. Opening no longer writes out a normalized route book. The old v1 power conversion is used for reading, and v2 is written on earned progress. Malformed or externally changed records refuse replacement. The established recent-three and six-family Timber history policy is unchanged.
- Each Exchange layout retains a four-line shelf under its original layout ID. A Keep cannot replace a full shelf. A changed raw shelf is preserved, and the unsaved local copy remains downloadable. The notebook belongs to v4. Blocked storage falls back to a temporary notebook. Clear does not immediately count the last line again. Local comparisons protect against already-observed stale data. Simultaneous writes in separate processes are not atomic.
- Public discovery and studio use the #111 collection, voice assignments, restore payloads and editing lease. Up to 64 phrases within 3.6 MB, 12 pins, two companions and one live shot, six composition parts, 24 sources per composition. The old four-slot Keep and 24-phrase Chamber formats stay recoverable. Collection and studio writes use separate keys. If only one saves, export the in-memory whole workspace before leaving. [Collection contract and donor measurements](../../experiments/collection-expression/CONTRACT.md).
- A Workers version, another preview and production are separate browser origins. A previous preview cannot see this preview's storage. Use a workspace export from the old host and import into the new studio. A historical Keep outside that library needs a separate recording export or explicit recovery on the old host. Traditional progress stays on its original origin. There is no automatic cross-host migration or cloud save.
- Fire retains authored sound. Voice selection applies to recorded material. The same known plan drives playback and WAV, including full tails. Admission still checks 36 attacks per 2.4 seconds, 256 simultaneous sources, 800 nodes, 4096 total sources and 180 seconds of output. No watchdog or validator was relaxed.

## Promotion gates and rollback

1. Have a new player try a target and an open shot on the pinned build. Check hold/release, short misses, camera, Retry, Recall, practice return and one previously saved game in a disposable profile. On a real phone, check both orientations and rotated safe areas. Compare the ramp with the canopy. If the ramp is unsuitable, choose the canopy default in the Exchange wrapper, retain the original v4 lab and its own data, rebuild and recheck. Never assign a v4 line to v3.
2. Audition Counterline independently on a real audio device. Check an original, a changed voice, paired play, a saved composition, Film and WAV. The landing page links to all three by default. To hold back music, omit the Counterline link on the entrance and its help paragraph in a separate reviewed build, retaining the direct workshop for testing. Recheck the reduced home navigation contract and use only the traditional website setting. The website setting alone does not change the game.
3. With explicit owner approval, promote the selected game version first. Verify public entry, direct reloads and prior browser saves on the unchanged subdomain before promoting website links. The deployment uses the existing vinext Worker and static assets. No database migration, hostname change, extra engine or separate app deployment is needed.
4. Website candidate `6ba70b6c1d06a38f74d0bcc2883565760a095b62` keeps the current link by default. After game promotion, `RAIL_GOLF_RELEASE=worlds` advertises the yards. Use `complete` for Musical Toys after workshop approval. Keep the preview override unset on production. Verify Games, folio, home and Workshop filters. See the [website instructions](https://github.com/CharlesMish/cmish.dev/blob/6ba70b6c1d06a38f74d0bcc2883565760a095b62/docs/rail-golf-release.md).
5. To roll back, disable the new website links or restore the earlier site deployment first, then restore the last known good game deployment for the production main above. Verify root play and /courtyard on that host. Preserve every newer key and backup intact. Newer records may be invisible in an older build. Use the pinned candidate to inspect portable exports. Leave the original branches, previews and draft PRs available.
