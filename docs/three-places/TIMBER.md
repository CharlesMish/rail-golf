# Timber Resonance

## A first listen

Open [Timber Resonance](https://1d7b565f-rail-golf.charlesmish.workers.dev/counterline/resonance/timber) and tap the orange button once. The first line starts at Lumber Walk with set power. Listen for the descent. Change **Voice** and use **Compare voices** to replay one impact or the same short passage. **Collect journey** carries the original performance into Journeys. Try **Yard Gate** for a different reply. **Free Play** takes you back to ordinary play.

## Sound and contact evidence

Free Play was routing callbacks to the redirect trackers while bypassing the old bank and tread mechanism sounds. The new ordinary thump listens directly to solid contacts. It uses the same paired triangle and sine impulses plus a noise transient, scaled by measured face speed. A 0.6 m/s floor, five quiet solver ticks on that body and a 35 ms minimum interval across bodies keep grazing contact and callback trains quiet. The existing pad and terminal sounds remain independent. No award, notebook tick or challenge tag is required.

Timber Resonance starts on Hard Rosewood. Pitched interpretations leave space for the notes by omitting the flight whistle, the ordinary solid thump and the pad sweep sound. **Original yard** restores all three. Both keep the existing launcher and terminal cue. The music adapter shares the launcher's audio context, follows the range mute and stops on interruption or disposal. The separate Resonance entry leaves Score and the Free Play notebook alone.

The lead uses the existing public `timber-free-v1` course and stations. `timber-pentatonic-v1` places the three treads at E5, C5 and G4, with their separate supporting stacks one octave below. The banks answer in fifths. Posts rise along the mill wall, with the high roof leaves and overhead bell above them. Low target disks and the first-ground plane stay unpitched. The musical gate uses the shared 1.25 m/s incoming face speed minimum and per-piece quiet interval. Pitches have no dependence on scoring.

The v2 recording stores the exact Film descriptor digest, pad specification and landing height. Each 120 Hz solver callback uses the pre-step velocity and the measured point and normal. Two swept events explicitly carry `kind: sweep`. The pad records only a real activation, with its interpolated centre, the normal from the closest point on the box and velocity immediately before the kick. The plane records the actual first-ground crossing. The terminal path sample remains the solved centre. The plane crossing, callback points and centre path are different measurements.

## Verification

Run from the repository root.

```sh
node --test tests/timber-resonance.test.mjs tests/open-timber-physics.test.mjs tests/art-flight.test.mjs tests/intent-integration.test.mjs tests/linecraft-integration.test.mjs
```

All 60 checks passed. Eleven lines from the Open Lines fixture compared the complete pre-step and post-step state, raw callback points and normals, and game result with the extra listeners absent and present. All matched. Seven eligible lines also matched the silent verifier and survived JSON round trips. An additional pad edge case crossed just above the terminal plane. It exercised an oblique normal with a vertical kick. Tampered paths, silent contacts, origins, station names, pitches and sweep evidence were rejected.

| Fixture | Solver steps | Solid callbacks | Ordinary solid thumps | Pitched notes | Raw take bytes |
| --- | ---: | ---: | ---: | --- | ---: |
| Carry | 560 | 0 | 0 | — | — |
| High lob | 875 | 0 | 0 | — | — |
| Banks | 338 | 4 | 2 | C4 G4 | 34,420 |
| Reverse banks | 499 | 4 | 2 | G4 C4 | 49,260 |
| Bank glance | 485 | 2 | 1 | G4 | 47,018 |
| Treads | 725 | 6 | 3 | E5 C5 G4 | 58,869 |
| Pad | 518 | 0 | 0 | A4 | 49,481 |
| Mill return | 552 | 4 | 2 | D3 C3 | 54,352 |
| Saw to mill | 675 | 4 | 2 | E3 C3 | 65,881 |
| Exit | 140 | 0 | 0 | — | — |
| Roof timeout | 1,561 | 1,075 | 5 | C3 D5 C3 C3 C3 | — |

Sizes use the Node fixture build label. They exclude file wrappers and replies. The pad has its own ordinary cue. A roof stall exceeded the 1,024-contact evidence ceiling. Its audible strike list remained available, and no partial physical take was admitted.

## Browser observations

On a local production build, scripted Chromium with SwiftShader at 1230 × 750 launched and downloaded three takes. A fresh Node Havok run verified every downloaded centre, contact and note through the portable validator.

| Voice | Station and relationship | Samples | Contacts including sweeps | Solver attack times in seconds |
| --- | --- | ---: | ---: | --- |
| Hard Rosewood | Lumber Walk treads | 726 | 7 | 1.408, 2.600, 4.233 |
| Concert Marimba | Yard Gate banks | 339 | 5 | 0.925, 1.592 |
| Damped Marimba | Lumber Walk pad | 519 | 2 | 2.561 |

Oscillator instrumentation observed the live fundamentals near 659, 523 and 392 Hz on the opening take, 262 and 392 Hz on the bank line and 440 Hz on the pad. The matched first-note comparison and subsequent bank shot shared one running audio context with the launcher. Ordinary Free Play produced three paired impact oscillator starts on the same tread line. The three Resonance shots left local storage unchanged before collection.

These measurements concern Web Audio scheduling and solver time. Software rendering sometimes delayed live callbacks relative to wall time. The local vinext server also fell back from streaming WASM compilation to ArrayBuffer loading. The scripted pass preceded the first-frame camera snap and pad edge-normal refinement. The downloaded files verified against the updated solver. Subjective listening and device performance remain owner checks.
