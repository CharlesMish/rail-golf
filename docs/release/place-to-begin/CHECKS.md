# Release checks

[Play this version](https://25ec7775-rail-golf.charlesmish.workers.dev/) · [First round](FIRST-ROUND.md) · [Release and rollback](RELEASE.md)

Game commit `073a5a59bce88c6478e0582571a41a70c874a341` on draft [#113](https://github.com/CharlesMish/rail-golf/pull/113) produced Workers version `25ec7775-cae4-4e69-a452-2a13f76a081c` in [this build](https://github.com/CharlesMish/rail-golf/runs/150408333554). This version is the review address. The separate handoff adds evidence, review notes and browser checks only. Production still showed Timber Courtyard and build `4a2be20984` after the version was available.

![Rail Golf entrance](evidence/home.webp)

## What ran

- [GitHub verify](https://github.com/CharlesMish/rail-golf/actions/runs/48905646326/job/150407737841) passed on the pinned commit. Local typecheck, production build and 979 of 979 Node tests passed, with no skipped tests. Existing Hook dependency warnings remain in the game. The tests include actual Havok launches and disposal, gabled roof rendering, ramp contacts, notebook recognition, physical layout isolation, historical progress, malformed or changed saves, curved collision geometry and recorded Film, portable collection recovery, voice compatibility and full-lifetime audio admission.
- [Hosted route and file checks](evidence/hosted.json) cover 17 HTML addresses on the pin, including direct studio, all repertoire groups, canopy query, practice and six older lab paths. All returned HTTP 200. The three pictures, three fonts, favicon and prepared score matched local bytes. The courtyard reported build `073a5a59bc`. HTML availability of a historical lab is a smaller check than completing that lab in a browser.
- The [first-visit script](../../../scripts/release/first-visit.mjs) ran in headless Chromium 158 with SwiftShader. Each scenario opens a fresh browser context. This checks the controls, physics, visual state, storage, Web Audio and download behavior. All shots and captures are scripted. No first-time human, physical touchscreen or headphone listening test is implied.

## A fresh visit

| Path | Observations |
| --- | --- |
| Home | Opened the guide and returned to the chooser. Checked 360, 390, 820, 1024, 1280 and 1360 CSS pixels. Zero canvases, AudioContexts, storage keys or identified game engine requests. All choices fit at 390 × 844. At 360 × 740 the bottom of the workshop card takes a short scroll. |
| Timber | A previously earned Mill Bell ace resumed at Gallery. Home, direct play and Practice left seeded progress and route bytes unchanged. A fresh arrow adjustment and timed Space shot produced a miss, a saved recent shot, Adjust last line and a return home. |
| Exchange | An emulated touch at 844 × 390 fired the 80% opening. The recorded line lasted 4.958 s and ticked the ramp and far wall. Kept it, cleared the notebook, tried Next shot, changed aim, recalled the line, switched to Freight, restored Forecourt, opened the canopy layout, then returned to the unchanged ramp shelf. With localStorage blocked a new shot and a temporary Keep worked with a warning. |
| Counterline | The featured opening gave three impacts. Collected once, pinned, selected a companion, auditioned Concert Marimba and stopped. Compared the original collection data, placed the phrase in the studio, assigned Muted Bronze, saved, started and stopped Film. Exported the whole workspace, imported into a fresh context, compared both stored values, restored the instrument silently and returned home. |

## Hosted sound and recovery

[Hosted music run](evidence/music.json) · [Worlds and entrance](evidence/game.json)

The hosted round trip moved a 101,658-byte workspace into a clean browser context. The source phrase, pin, studio score and voice data survived exactly. In a separate fresh studio the prepared Bow and answer piece opened without firing a shot. When stopped early, 21 scheduled sources were accounted for. Two had ended naturally and Stop released the remaining 19. The context closed with zero active sources. The stereo 44.1 kHz PCM16 download contained 686,138 frames, 2,744,596 bytes and nonzero sample data. Its 15.559 s duration agreed with the playback plan. Reload preserved the score and opened no audio context.

Live timing is sensitive to software rendering load. On the first hosted run, while the full suite and another renderer were active, three attempts were interrupted. A second run overlapping the end of the layout checks also exhausted three attempts. The UI rejected the interrupted captures. Two subsequent isolated runs each captured the complete opening on the first try. No scheduling threshold changed. Real-device performance, latency and the sound of the mix remain listening checks. If playback stops, return to the foreground and retry explicitly. The two yards can be evaluated independently.

To repeat against this version with Playwright and its Chromium installed, use the following commands. The test also accepts CHROMIUM_PATH for a separate Chromium executable. The review environment used its HTTPS proxy and certificate store for the hosted runs and a longer network timeout. Software rendering works best with the two commands run separately.

```sh
export RAIL_URL=https://25ec7775-rail-golf.charlesmish.workers.dev
ONLY=landing,yard,courtyard node scripts/release/first-visit.mjs
ONLY=music,sample node scripts/release/first-visit.mjs
```

## Independent design review

An independent reviewer looked at the rendered pages and shot feedback without operating the game. They distinguished target play, free exploration and musical creation from the cards. Their first pass flagged a dark help-dialog button, a landscape phone that hid Counterline's Fire below the fold, and Timber controls covering the launcher. The revised help action is orange. Landscape Counterline now puts Fire next to the scene. Timber's console sits to the side on short screens, the charge instructions remain visible and the build stamp lives in Shot tools.

The second pass confirmed the introductions and firing controls in portrait and landscape. On a small phone the secondary orange marker can still sit behind the Timber HUD. The cyan target stays visible. The reviewer initially saw only “First kiss” at ground contact. A follow-up capture after the panel animation confirmed that a miss reports both distance and direction with an Adjust last line action. Its label fits tightly at 850 pixels. The existing one-part Film uses one panel of a larger stage. Empty panels can make the active flight feel small. Studio and discovery have longer scrolls below the first action. These are useful things to watch with a new player.

[Timber result](evidence/timber.webp) · [Exchange opening](evidence/exchange.webp) · [Counterline on a landscape phone](evidence/music.webp) · [Phone entrance](evidence/phone.webp)

## Website

[Website draft #80](https://github.com/CharlesMish/cmish.dev/pull/80) is separate. The local Astro check reported no errors, warnings or hints. 66 pages built. The four affected pages passed 61 local link and fragment checks. Chromium checked them at 320, 390, 768 and 1320 pixels, including links to this game pin. This used the relevant website source, dependencies and assets. Full packaging of unrelated vendored players remains unverified. The website Actions check failed before a runner started. The field-cmish-dev and dojo checks also failed as on website main. There is no hosted website preview. See the [local views and stage controls](https://github.com/CharlesMish/cmish.dev/blob/6ba70b6c1d06a38f74d0bcc2883565760a095b62/docs/rail-golf-release.md). Leave the site gated until the selected game routes are approved and verified on the public hostname.
