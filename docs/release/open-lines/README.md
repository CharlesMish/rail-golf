# Open Lines

[Play the pinned build](https://2d04a9e2-rail-golf.charlesmish.workers.dev/) · [Spoiler-free first round](FIRST-ROUND.md) · [Draft #114](https://github.com/CharlesMish/rail-golf/pull/114)

## What to try

In [Timber Courtyard](https://2d04a9e2-rail-golf.charlesmish.workers.dev/courtyard), the original three cards still teach the yard. [Free Play](https://2d04a9e2-rail-golf.charlesmish.workers.dev/courtyard/free-play) is the fourth choice from the first visit. A free shot ends when it hits the ground, leaves the yard or reaches the existing cutoff. Aim from either end. Save any finished attempt, even an uneventful one. A line across three stacks and a line along their top faces are different discoveries.

[Exchange Yard](https://2d04a9e2-rail-golf.charlesmish.workers.dev/exchange-yard) opens in unrestricted play as before. Start by watching where the ball goes after the ramp. Then pick a notebook idea or change ends. A clean passage and a rebound answer different questions, so a discovery can be worth zero points.

## Design decision

[Open Line](../../line-feel-run.md) and [recognition v2](../../line-recognition-v2.md) showed that a line can be interesting before it ends. The [Intent review](../../LINECRAFT-SPINE.md) and [Learn, Explore and Open study](../../LINECRAFT-LAB.md) separate learning, evaluation and voluntary memory. Here each yard offers one short suggestion after a shot. The player can ignore it. All stations are immediately available in open play. There is no preliminary lesson, minimum score, rank or required sequence of discoveries.

- [Timber evidence](TIMBER.md) covers the eight discoveries, both established stations, physical comparisons and the roof stall. The challenge game retains its active targets. Free Play leaves the landing disks passive, has no target or Sky token, and uses the existing rails and single skip pad. No experimental receiver, adjustable origin, second pad, hidden roof fill, movable dock or longer timeout came over.
- [Exchange evidence](YARD.md) covers all nine discoveries, including the six earlier intentions. A real 120 Hz observation of the whole ball passing through one opening is needed for **Through the arch**. A wall return must land on the upper side of the crossing to earn **Return ticket**. **Freight transfer** starts at the opposite end. Different pieces of the railway now count as one landmark for Grand tour. Prior credit stays valid.
- [Launcher comparison](LAUNCHER.md) and [measurements](evidence/launcher.json) isolate the actual Web Audio paths. The earlier 250 ms default gestures measured 84 Hz in Timber and 326 Hz in Exchange. Matched settings put the pitch together, but launch levels differed by about 9.12 dB. Set power now gives one short latch. Timed charging rises as before. The common release level splits the previous difference. The two default controls remain distinct.

**Line score** starts closed and is provisional. Each distinct feature with a qualified redirect earns 100 once per shot. Timber also retains its evidence-based relationships and single pad award. A strict tread run supersedes the broader stack sequence. Exchange notebook entries add no points. RUN adds 25 per 20 m of eligible travel after recognition, capped at 250. VARIETY adds 50 per additional distinct claim, capped at 200. Waiting, approach flight, repeated callbacks and the number of notebook ticks pay nothing. There is no total across shots or comparison between the two yards.

## Saves and recovery

| Data | Boundary |
| --- | --- |
| Timber challenges | The existing progress, delivery routes and shot library stay on their original keys. Free Play skips their loaders and writers. |
| Timber visits | The last three attempts per station are transient. With Previous Line on, compare the selected trail and two others. Ordinary Next shot keeps the chosen control mode. Explicit Recall selects the recorded power. |
| Timber Keeps | `rail-golf:timber-keeps:v1` holds four voluntary lines across the two stations. Each has a fresh ID, the exact setup, receipt and up to 320 sampled path points. Download saves one JSON record for inspection. This release has no file importer for that shelf. |
| Notebooks | Timber uses `rail-golf-yard-notebook:timber-free-v1`. Exchange retains `rail-golf-yard-notebook:playgrounds-exchange-yard-v4` for the earlier six and adds the suffix `-open` for the three new ones. Clear notebook leaves Keeps alone. |
| Exchange Keeps | The v4 layout, record format and shelf remain in place. Older records missing step evidence stay usable. A restored path cannot retroactively award a passage. |

A full Timber shelf requires explicit removal. A blocked or unreadable store, failed write or detected intervening change gives a warning and leaves the saved copy alone. A later successful write can persist pending changes. Use one editing tab because localStorage cannot make a read and a write atomic across tabs. A different hostname has its own saves. The preview cannot access production or #113 saves. Production paths on the same origin share storage.

## Verification

- Local production build, typecheck, lint with six warnings and no errors, and **1,000 passing tests**. The [runtime workflow](https://github.com/CharlesMish/rail-golf/actions/runs/48932477963) runs a clean installation, lint, typecheck, build and tests. The project retains existing large bundle warnings.
- [Havok in Timber](../../../tests/open-timber-physics.test.mjs) and [Havok in Exchange](../../../tests/open-yard.test.mjs) check both successful and near-miss relationships. The Exchange examples have 84 nearby variations and five unaffected full-path controls. [Keep tests](../../../tests/timber-keeps.test.mjs) exercise invalid, full, blocked, quota-limited and stale storage. [Audio tests](../../../tests/playgrounds-audio.test.mjs) cover cleanup, mute and source bounds.
- [HTTP checks](evidence/http.json) returned 200 on 20 candidate pages and eight assets. The eight assets matched the checkout byte for byte. Both Courtyard routes identified build `063fbc1107`. The live root still identified `4a2be20984`. HTTP checks of historical and musical routes test access only. The landing files, public assets and Counterline source were left alone.
- [Hosted browser visits](evidence/visits.json) ran against the [first Open Lines build](https://aa6728f5-rail-golf.charlesmish.workers.dev/) in Chromium 158 with SwiftShader. They exercised an uncleared save, station changes, survey, blur cancellation, a real tread sequence, a zero-point Keep, comparison, recall after reload, untouched old keys and a returning ace. Emulated touch checked both orientations, mute, ordinary timed retry, an actual Exchange crossing, earlier notebook credit, separate new credit, restoration, clearing, canopy isolation and return navigation. No page errors or failed same-origin responses were recorded.
- [Earlier public checks rerun on the same build](evidence/returning.json) verified the landing page at six widths with zero canvases, scene requests, audio contexts or storage keys. They also verified Practice, a timed challenge shot, Adjust, history, and an Exchange shot with local storage denied. These are scripted checks. They do not measure human enjoyment, real-device performance or listening comfort.

The first browser pass used gameplay commit `008d32611db2ce0095d429cce00d17656fdf1730`. The only application changes since then concern how Timber displays storage warnings and positions its panel on short phones. The screenshots below show that first pass. The physics, launcher, stored formats, Exchange behavior and landing page are unchanged.

A separate [recovery check](evidence/recovery.json) runs against the final pin. On a 360 × 740 screen two long warnings originally covered the sound switch. The [revised panel](evidence/recovery.webp) shows a short notice on each closed section. Expand a section for the full explanation. At 320 × 568, 360 × 740 and 844 × 390, actual scripted taps reached the switch. With an unreadable notebook and a future shelf version, a temporary line could be kept, downloaded and restored without changing either saved value.

A separate Chromium check on the first build cancelled two charges by blurring the window in each of the challenge game, Free Play and Exchange. Each visit used one active audio context and one canvas. On returning home the observed context closed and the canvas count returned to zero.

| Timber at 960 × 660 | Exchange and touch |
| --- | --- |
| [Challenge entry](evidence/challenge-entry.webp) · [Survey](evidence/lumber-survey.webp) | [Phone 390 × 844](evidence/phone.webp) · [Recall 844 × 390](evidence/landscape-recall.webp) |
| [Completed line](evidence/timber-line.webp) · [Restored line](evidence/restored.webp) | [Completed line](evidence/exchange-line.webp) · [Notebook](evidence/exchange-notebook.webp) |

To repeat, use the handoff checkout with Playwright and Chromium available. Set RAIL_URL to the pinned address without a trailing slash or use a local production server on port 3000. Set CHROMIUM_PATH for a custom executable. The audio check requires the earlier revision in local Git history.

```sh
npm ci
npm run lint
npm run typecheck
npm test
node scripts/release/measure-launcher.mjs
node scripts/release/open-lines.mjs
ONLY=landing,yard,courtyard node scripts/release/first-visit.mjs
```

## Release decision

Recommend an owner round on this pin. Leave #113 available as the fallback. Do not promote automatically after CI.

1. Play from both ends in each yard. Try to find a second line without opening the score. Decide whether the suggestions help after the first few shots. Check the folded score on a narrow screen. At 960 × 660 the expanded Timber receipt can cover part of the station row. Collapse it or choose Next shot to aim again.
2. Compare matched modes through speakers and headphones. Verify on real touch hardware, especially landscape rotation, scrolling, returning from background, cancellation, mute and the audio restart gesture. No listening or physical-device certification is implied by the measurements.
3. Recheck a returning player's saves at the intended origin before release. Confirm the older mill roof stall and its 13-second cutoff remain acceptable. Keep the [#113 readiness gates](../place-to-begin/RELEASE.md) for Counterline. Its musical audition and owner sign-off remain independent.
4. Only with owner approval, prepare the reviewed combined history for production, then smoke-test the stable paths on the existing subdomain. Leave the [website candidate](https://github.com/CharlesMish/cmish.dev/pull/80) gated until the matching game routes work there and separate approval is given.

**Rollback.** For this audition, return directly to the [owner-played build](https://25ec7775-rail-golf.charlesmish.workers.dev/). If a later release needs rollback, restore the previous approved Worker version and its matching website links. Avoid clearing browser storage. The older game ignores the new keys. Its v4 notebook still sees the original six credits. [Earlier canopy yard](https://2d04a9e2-rail-golf.charlesmish.workers.dev/exchange-yard?layout=forms) remains separately available.

| Authority | Exact revision |
| --- | --- |
| Unchanged Rail Golf production main at review | `4a2be20984da4e50d7f87f37e59d7d61ff384e2c` |
| #113 owner-played runtime | `073a5a59bce88c6478e0582571a41a70c874a341` |
| #113 handoff and branch point | `17d297e8e2682a6f6dfcb8c99ec4fff042cfd2a2` |
| [#114 runtime](https://github.com/CharlesMish/rail-golf/commit/063fbc1107619ac12e3a367ed4ed27d331d5a3a6) | `063fbc1107619ac12e3a367ed4ed27d331d5a3a6` |
| [Pinned Worker](https://2d04a9e2-rail-golf.charlesmish.workers.dev/) | `2d04a9e2-f1e7-441f-afff-21a5481ebc2b` |
| Unchanged website draft #80 | `6ba70b6c1d06a38f74d0bcc2883565760a095b62` |

The follow-up branch is `release/open-lines-20261212`, based on `release/a-place-to-begin-20261212`. The last commit updates only this handoff and its evidence. The versioned link above stays tied to the tested gameplay commit.
