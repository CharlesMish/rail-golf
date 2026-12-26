# Sound in the three yards

Open **Sound** (sliders on a small screen). **Play sextet** gives the mix a repeatable reference. Stop it or close the menu to return to live play. The game keeps running behind the menu. Launch and game effects are live only, so **Game only** will silence a sextet. **Reset mix** restores this place's layers while respecting the listener's master and mute.

| Yard | Listen for | Reference |
| --- | --- | --- |
| Exchange Yard | Switch between Passing Freight and Roof Reply during a pass. The whistle, rail bed, nearby carriage, ticks and bell have separate controls. | Station Hours |
| Timber Courtyard | Compare the mill wheel and runout on a saw strike with the beams, posts and skip pad. | Second Shift |
| Autumn Court | Each flight can ring the gate, inn and pagoda once each. Air, gusts and individual leaf taps are independent. | Under the Eaves |

## How it fits

- The public game and Resonance versions share one menu. M and existing quick switches change the same global mute. Master level and mute follow the listener in this browser on this origin. Other controls belong to the yard. The versioned local key is `rail-golf:scene-sound:v1`. Storage failure leaves an in-memory mix.
- The game owns its AudioContext and unlocks it on a gesture. The mixer inserts gains into that graph, with short ramps. At entry, only the current yard's live clips are prefetched when unmuted. A sextet's recorded layers are fetched on request. Silent tracks still run in sync. Closing the menu cancels pending playback. Hiding the tab stops the scene, and unmounting releases the graph and requests.
- The live observer receives elapsed times, positions and contacts. The existing Heartwood voices use the yard pitch maps in regular play. Resonance keeps its own voice selection, recorder and playback. The observer never supplies a force or writes a shot. Autumn air is audible only. No changes to physical wind, setup, replay JSON, film export or saved score formats.
- The MP3 packs in `public/scene-audio` are compressed excerpts and mixes of the Rail Golf scene studies used for Weather and Sound. Live samples and rendered layers share the clip table in `lib/scene-bank.js`. Each entry gives the pack name, offset, length and original lead in seconds. When replacing a pack, update all of its entries together.
- `sextetCues(world, startSeconds)` in `lib/scene-cues.js` returns pure time-stamped layer cues. In a future film, keep the world with each cue, use a common origin and add the clip's lead once. Keep each world's bus gains separate. These references include a rendered instrument stem per yard. For editing the individual eighteen lines or synchronizing ball paths, use the original takes and an explicit arrangement. A listener's local settings should never silently change an exported mix.

## Regression checks

Run `node --test tests/scene-mixer.test.mjs`. In a browser, try switching trains halfway through Station Hours, reducing master, moving to Timber and verifying that its mill layers still have their own values. Start a shot, adjust a level, close the dialog, and check that the flight continues. Also try closing the menu while the first sextet is loading, muting before a reload, and blocking a clip request. A shot must still launch.
