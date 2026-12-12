# Exchange Yard · Resonance

An independent listening study at `/lab/yard-music`, built on Open Lines handoff `1d1619b8043a0b93f4849b69f056f3935248e3a5`. The ordinary game remains at `/exchange-yard`.

**Fire once with the opening aim.** Listen for the same place answering twice. After landing, try **Play take**, switch from Concert Marimba to Damped Marimba, then choose Ricochet Hall and **Play together**. Move the entrance to vary the answer. **Original yard** restores plain physical sound. A strike list and download sit under the notes. The next launch replaces the last take. Nothing is written to a shelf or library.

[Hear the recorded duet](together.mp3) · [Measured opening](take.json) · [Audio measurements](render.json) · [Browser check](visit.json)

## What the yard plays

The unchanged loading-ramp yard supplies the complete physical shot. Each of 26 structures has a fixed C major pentatonic pitch in [the map](../../../lib/yard-music.js), from low freight dock to high signal roof. The crossing rises from abutments through piers to deck and parapets. The loading ramp leads up to the store roof. The canopy has its own high D. The street ends the line with the usual thud.

A live note requires an actual Havok callback with a point and a finite nonzero normal. Attack strength uses the absolute projection of pre-step velocity onto the unit normal. Grazes below 1.25 m/s stay silent. Callbacks within five 120 Hz steps of the previous one on the same piece extend one contact episode. A later return can sound again. Neither redirects nor notebook claims generate notes. The capture preserves simulation times, including simultaneous contacts. Live attacks follow rendered physics steps and can bunch on slow frames. Replay uses the audio clock.

## Evidence and boundaries

These ordinary and musical Havok runs agreed exactly on full paths, contact histories, records and termination. The new opening came from a search for long, varied physical lines. It visits nine structures and sounds the dock four times.

| Setup | Seconds | Redirects | Notes |
| --- | ---: | ---: | --- |
| Study opening | 13.650 | 9 | G3 E4 E5 C4 A4 D4 C3 G4 E3 C3 C3 C3 |
| Ordinary opening | 4.958 | 2 | E4 C4 |
| Grand tour | 10.125 | 5 | E4 C4 E3 G4 D5 |
| Freight roof journey | 7.000 | 3 | G5 G4 D5 |
| Canopy send | 3.608 | 3 | D5 G4 A3 G4 |
| Out of bounds | 3.825 | 0 | None |
| Short ground shot | 1.042 | 0 | None |

- The launcher and ordinary impacts share a single gesture-owned context with the pitched layer. Each live attack reserves its full donor graph until the last source ends. Another attack can be declined and reported while its measurement remains available. The study allows 240 sources and 760 graph nodes, leaving headroom within 256 and 800. Replay reserves the entire take and any companion up front, also checking 36 attacks per 2.4 s and 180 s maximum. An oversized replay is refused in full. Interrupted, timed-out and over-96-strike takes are unavailable. Stop, mute, hide, next shot and departure cancel pitched playback.
- The optional accompaniment is one validated source from the bundled Bow and Answer recording, played once at original times, down an octave in Muted Bronze at 40% level. The MP3 uses the same scheduler as replay with Ricochet Hall entering at 1.5 s. Offline Chromium rendered 15 attacks, 174 sources, 414 graph nodes and 29.923 s including full tails. Mono 44.1 kHz peak was 0.1442 before encoding. Solo used 135 sources and peaked at 0.1328. These measurements exclude launcher and thuds. They do not establish subjective balance on a real device.
- The downloaded `rail-golf-yard-music` v1 file identifies `playgrounds-exchange-yard-v4` and `exchange-pentatonic-v1`. It is inspection evidence only. Counterline requires a validated Worldcraft snapshot, physical line, performance and matching acoustic data. Film additionally needs strictly timed sphere centres and a renderer for the actual yard geometry. A surface point cannot stand in for a centre. A bridge would need a versioned architectural recording, geometry and path validation, source dispatch for collection and Studio, and a corresponding Film renderer. Existing validators reject this take unchanged.

## Reproduce

Run `node --test tests/yard-music.test.mjs` for trajectory equality, measured velocities, invalid contacts, episode separation, interruption, overflow, companion timing, budget refusal and cleanup. The scripted Chromium check uses SwiftShader, touch input at 1120 × 740 and 390 × 844, one complete shot, download, solo, duet, mute, Original yard, interruption and return home. It observes real AudioContext source starts and ends. One Chromium repeat lost its renderer at return navigation. A fresh full run passed, including closure of the sole context with zero sources remaining. The cause of the crash is unconfirmed. This is scripted evidence only, and physical-device testing remains open.

With a production build served on port 3034, Playwright, Chromium, esbuild and FFmpeg with libmp3lame available, run the following from the repository root. Set `CHROMIUM_PATH` for a custom executable.

```sh
export REVIEW_DIR=/tmp/yard-music-report
node scripts/yard-music/visit.mjs
COMPARE_TAKE="$REVIEW_DIR/take.json" node scripts/yard-music/render.mjs
```
