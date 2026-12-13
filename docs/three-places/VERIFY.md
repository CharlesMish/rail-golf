# Candidate verification and rollback

[Owner guide](README.md) · [Pinned non-production audition](https://1d7b565f-rail-golf.charlesmish.workers.dev/) · [Draft #122](https://github.com/CharlesMish/rail-golf/pull/122) · [Separate court draft #121](https://github.com/CharlesMish/rail-golf/pull/121)

## Sources

| Authority | Exact commit |
| --- | --- |
| Production main, unchanged | `4a2be20984da4e50d7f87f37e59d7d61ff384e2c` |
| Earlier independent court #119 | `cb6806888ef006859e251ae7027257db2dba9fb0` |
| Places in Harmony owner audition | `fd3a4424cb29c3bf716dda4cbef3490011399a44` |
| Places in Harmony #120 base | `8e6d8a4bfc460112716ef9251a11ad8a46dcb21a` |
| New independent court #121 | `c09a3f1751fa0ed7e280780974195730407a0045` |
| Two-parent integration, #120 plus #121 | `2cf2eb8073f349a5fb82e3a210969df6eed35081` |
| Audition runtime, including listening room return link | `4138f6d0d23b96010c329a6d4d4c3c18e025589c` |

Both drafts target the #120 branch. Only #122 includes the shared musical path. Its history includes all of #121. Do not apply that patch a second time. Neither draft targets production.

The pinned runtime passed [GitHub verification](https://github.com/CharlesMish/rail-golf/actions/runs/49049340020) and Workers Builds. Local production build, typecheck and ESLint passed with six warnings and no lint errors. All 1,100 tests passed with no skips using `node --test --test-concurrency=4 tests/*.test.mjs` after the build. The initial comparison page missed a home link. The release test caught that. Lint then required the app link component. Both checks passed on the pinned source.

## Hosted browser checks

[46 HTTP and asset checks](evidence/routes.json) passed including ten byte comparisons with repository assets, direct and historical routes, deep links to prepared examples and a separate read of production. Public Rail Golf still served build `4a2be20984`. No deployment or source change to the personal site.

[Scripted Chromium 158.0.8127.0](evidence/browser.json) with software WebGL and emulated touch fired the three actual openings, including [Autumn in portrait](evidence/autumn-open.jpg). **Collect journey → Arrange & watch** brought each recording into Film at its live voice. Each yard used one AudioContext and reported zero unavailable attacks on its opening. Each Film advanced on its audio clock, and Stop closed the realtime playback context. All three finished at first ground. The different numbers of notes, contacts and sporting redirects are deliberate.

| Pinned download | Centres | Contacts | Notes | File bytes including original voice |
| --- | ---: | ---: | ---: | ---: |
| [Timber](evidence/timber-film.jpg) | 726 | 7 | 3 | 58,974 |
| [Exchange](evidence/exchange-film.jpg) | 1,639 | 25 | 12 | 165,325 |
| [Autumn](evidence/autumn-film.jpg) | 1,566 | 34 | 12 | 159,010 |

The downloaded files were separately checked in Node with fresh Havok runs. Import into one fresh test database, close, reopen and exact value comparisons passed for all three. Their [combined footprint](evidence/recordings.json) was 383,353 UTF-8 bytes in the collection envelope. The database for this cross-runtime test used fake-indexeddb. The browser tests used real browser storage.

![Autumn lead in the hosted Film with two smaller replies](evidence/autumn-film.jpg)

The [hosted editor test](evidence/editor.json) selected Hard Rosewood, embedded a local reply, saved and reloaded each arrangement, generated stereo WAV, then imported into clean profiles with a conflicting local phrase ID. Timber used a silent second slot. The portable files measured 87,712 bytes for Timber, 204,646 for Exchange and 198,371 for Autumn. WAV durations were 15.043, 27.450 and 25.711 s respectively, including full tails. Altering a measured centre blocked import and retained the open edit. Denied IndexedDB left temporary work downloadable. The older Exchange shelf remained read-only.

The [listening room](LISTEN.md) scheduled the expected 766 sources cumulatively across twelve separate auditions on a single context. The count includes sources already stopped. Each activation stayed within its own bounds. The local three-yard browser test also compared every voice on the first note and the closest group of up to four attacks from each live take. See [capture](CAPTURE.md), [sound](TIMBER.md), [full-tail editor](EDITOR.md), [storage failures](VAULT.md), [Film geometry and rendering costs](FILM.md) and [the 2,436-shot court comparison](../experiments/autumn-v3/README.md).

[The landing and original Studio checks](evidence/landing-and-studio.json) covered six viewport widths. The entrance requested no scenes, canvases, audio contexts or saved keys. The existing Bow and answer performance stopped cleanly, exported a 44.1 kHz stereo file with 686,138 frames and reloaded silently.

## Reproducing the checks

Run the production build before the full test suite. For browser runs provide Playwright and Chromium, plus `CHROMIUM_PATH` when needed. Use separate disposable browser profiles. The editor test fills only test-browser storage.

```sh
npm run lint
npm run typecheck
npm run build
node --test --test-concurrency=4 tests/*.test.mjs
export RAIL_URL=https://1d7b565f-rail-golf.charlesmish.workers.dev
node scripts/yard-music/three-places.mjs
node scripts/yard-music/three-places-editor.mjs
node scripts/yard-music/visit-listen.mjs
ONLY=landing,sample node scripts/release/first-visit.mjs
node scripts/yard-music/compare-voices.mjs
```

## Before promotion

- Listen on speakers and headphones. Try a return and compare it with a dense run. Decide if the ordinary Timber impacts sit naturally under the launcher.
- Try the gallery approach and reverse gate tradeoff from Inner crossing. Check the new roof junctions at close range. The previous four-station court retains the entire old approach.
- Check actual phone and tablet touch targets, mute and tab switching, and the first opening of Autumn Film. Two shared-runner measurements of the first static drawing took 426–695 ms. Real hardware performance, device audio latency, personal preference and long-term storage availability are unverified.
- Export valued takes and arrangements. Check an imported copy on the destination origin. Keep the existing hostname and storage keys. Never clear an older collection as part of promotion.

**Rollback.** No production action is needed today. Return to [#120](https://e025d4e9-rail-golf.charlesmish.workers.dev/) for the earlier release path or use [the earlier court on this preview](https://1d7b565f-rail-golf.charlesmish.workers.dev/autumn-court/original). Leave the new IndexedDB, v3 physical shelf and all older keys intact. #120 cannot read a new arrangement, wrapper or v2 recording. Retain #122 and its pinned preview for recovery. A future decision to make the old court the default must retain the v3 solver and Film authority for existing v2 takes.
