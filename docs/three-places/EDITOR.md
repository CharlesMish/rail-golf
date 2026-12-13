# Journeys · one place and two replies

Open `/counterline/journeys` and choose **Play journey**. The menu includes three measured examples. Add `?world=timber`, `?world=exchange` or `?world=autumn` to open that example on a different device. A link containing `?take=` refers to a local collection item. Send an arrangement file to share your own music.

1. Pick an example or record a lead in a place, **Collect journey**, then **Arrange & watch**. **Search saved** matches a title, place, station, impact name, note, voice or reply. The Journey menu groups arrangements, collected leads, earlier Exchange takes and examples.
2. Set both replies to **Silent** to hear the place alone. Switch the lead voice and play the same route. **Restore voice** returns to a known pitched capture voice. An ordinary yard recording can retain its unpitched provenance while Journeys gives it a pitched lead. Older recordings and examples may have no recorded choice.
3. Bring back one reply. Try an earlier entrance or a lower register. Keep the same lead and add a second reply if there is room. The editor offers your browser’s playable Counterline phrases with pinned entries first, plus three recorded examples. A reopened arrangement also offers its own embedded replies.
4. Name the arrangement and **Save arrangement**. A changed mix makes another copy. **Download arrangement** keeps an editable file with its sources and settings. **Import file** opens it on another device. **Download journey** takes only the lead. **Export WAV** renders the complete stereo performance, including ringing tails.

**Before leaving a preview**, download music you care about. A different hostname has separate browser storage. A temporary warning means the new copy has no durable place in this browser. The editor requests confirmation before replacing unsaved changes. Mobile browsers can close a page without asking. See [storage limits and recovery](VAULT.md) and [Film](FILM.md).

## Scope

A captured lead retains its own physical world, launch and measured contacts. The editor checks each local or imported recording before using it. It plays saved replies from their embedded records, even if a different local phrase has the same ID. The Counterline phrase collection is read-only here. Selecting another lead opens its own arrangement or proposes two starting replies where the full-tail budget permits. An existing arrangement over budget is refused intact.

Keep this editor separate from six-part Studio for now. Several simultaneous architectural leads would need independent verification, a combined full-lifetime audio budget, a Film layout for multiple buildings, and a portable score format that can identify architectural sources directly.

## Browser checks

Run `RAIL_URL=http://127.0.0.1:3039 node scripts/yard-music/three-places-editor.mjs` against a built server with Playwright and Chromium available. Set `CHROMIUM_PATH` and `REVIEW_DIR` if needed. This uses disposable browser profiles. The original `scripts/yard-music/journeys.mjs` also accepts `ONLY_EDITOR=1` for the Exchange regression.

**Local scripted result.** Chromium 158.0.8127.0 exercised the production build at 1366 × 1030 and a 390 × 844 touch layout. The test chose Hard Rosewood, brought a pinned reply in at 2.1 s on Damped Marimba and retained the second reply except on Timber. The Autumn file included a Muted Bronze capture choice to test restoring a different live voice. These figures use local build provenance and the script’s titles. Byte counts vary with the data.

| Lead | Measured notes | Flight | Arrangement file | Stereo WAV |
| --- | ---: | ---: | ---: | ---: |
| Timber Courtyard | 3 | 6.04 s | 87,709 bytes | 15.043 s |
| Exchange Yard | 12 | 13.65 s | 204,643 bytes | 27.450 s |
| Autumn Court | 12 | 13.04 s | 198,368 bytes | 25.711 s |

Each arrangement played with the Film clock advancing. Stop closed every realtime audio context. Search, reload, a silent slot and editable file re-export passed. A new profile held the same reply ID under another name. Import retained the embedded reply and left the local collection untouched. A changed flight sample failed verification without losing the open draft. The test opened an earlier Exchange shelf read-only and simulated denied IndexedDB access, then downloaded a usable temporary arrangement. No page errors were reported.

The Exchange editor regression also measured 194 offline sources for the original 17-note opening and a 44.1 kHz stereo WAV lasting 29.92254 s, matching its playback buffer. These checks do not measure listening quality, sustained hardware performance or physical touchscreen behavior.
