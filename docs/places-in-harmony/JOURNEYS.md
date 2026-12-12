# Journeys · one lead and two replies

Open [Journeys](https://e025d4e9-rail-golf.charlesmish.workers.dev/counterline/journeys) for a performance without a prior save. On a returning visit the newest saved journey opens first. Choose the example from the menu to hear the opening line.

Press **Play journey**. Watch Exchange Yard at the top and listen for the first reply on the left. When stopped, scrub the Film in silence. Set either reply to **Silent** to give the yard more room. Try a different voice on the lead, move one reply earlier, then play again. **Export WAV** keeps the sound including the final ringing note.

To replace the lead with your own shot, visit [Resonance](https://e025d4e9-rail-golf.charlesmish.workers.dev/counterline/resonance). Leave the ball to finish, then choose **Collect journey** and **Arrange & watch**. See [recording and recovery](RECORDING.md) for setup verification, the eight-place shelf and backup limits. **Download journey** saves the measured lead alone. Changing journeys or leaving the page resets the mix. The arrangement is temporary.

## What plays

The default take has 12 strikes. Ricochet Hall answers at 2.0 seconds, an octave down in Muted Bronze, and Answering Bow joins at 6.4 seconds in Hard Rosewood. The lead uses Concert Marimba. All three shots keep their measured timings. Replies come from the validated *Bow and answer* score or the current origin's Counterline collection. Pinned phrases appear first. Older recordings without face speeds retain the recorded voice. No architectural data is written to a Counterline collection, workbench or score.

The audio adapter requires a verified yard recording and validates both replies and their identities together. Entrance, octave and voice affect only the interpretation. The whole mix must fit at once within 240 voice sources, 760 voice graph nodes, 36 attacks per 2.4-second window and 180 seconds. A rejected mix stays editable. No recorded attacks are silently discarded. The separate live Resonance scheduler and its audible capacity warning remain in place.

An offline stereo render uses the existing acoustic scheduler and includes the longest physical or acoustic lifetime. Playback uses that buffer with the existing Chamber transport, and [Film](FILM.md) follows its audio clock. Export uses the same stereo buffer when the mix is unchanged. Cancelling discards the result. The shared render lock stays busy until an in-progress offline job actually finishes. Changing tab or leaving stops playback. Rendering takes time before the first play, especially on slower devices.

## Verification

- Run `node --test tests/journey-audio.test.mjs`. Three tests cover true Havok events, four lead voices, reply offsets, source immutability, missing dynamics, malformed inputs, the part cap and rejection of two long replies before any audio context is opened.
- With Playwright and Chromium available, run `RAIL_URL=http://127.0.0.1:3039 node scripts/yard-music/journeys.mjs`. Set `CHROMIUM_PATH` as needed. `ONLY_EDITOR=1` exercises the example and file path without WebGL. `ONLY_YARD=1` starts with a new shot.
- A local vinext build in Chromium 158.0.8127.0 rendered the example at 1330×925 and 390×844. Its three parts gave 17 attacks, 194 actual offline sources, 464 planned voice graph nodes and peak overlap of five attacks. Stereo PCM16 export measured 44,100 Hz, 29.92254 s, 5,278,380 bytes, peak magnitude 3,078. The scheduled buffer duration matched the WAV. Stop closed the context. An independent browser pass imported the exported lead, reloaded it, selected a pinned reply, moved its entrance, played 204 sources and verified the collection bytes and the reimported journey. These are scripted checks, without a physical device or a listening judgment.
- In a 390×844 touch-emulated WebGL pass, the initial dock sent a synthesized touch click to Retry after firing. A keyboard launch completed. Touch controls then collected the 165,221-byte take, navigated to Journeys, reloaded the verified path, played a pinned reply and round-tripped the portable take without errors. This pass preceded the dock fix. The saved link now takes the place of the Collect button so it remains in view on small screens.

## Hosted retest

On the [pinned build](https://e025d4e9-rail-golf.charlesmish.workers.dev/counterline/resonance), the flight controls require their own pointer press before accepting a pointer click. The 390 × 844 WebGL touch test opened and closed Yard music, **tapped Fire**, observed the roll during flight and reached the take without an accidental retry. It then collected and [downloaded the actual 165,224-byte flight](evidence/exchange-journey.json), followed the arrangement link, reloaded, selected a pinned reply, played, stopped, removed the test journey, reimported the file and compared the exported JSON. The Counterline collection bytes were unchanged. [Browser measurements](evidence/journeys.json) include both the initial arrangement and a new reply.

![On a phone, the recording roll, collected take and a reply chosen from the local collection](evidence/phone.webp)

The [MP3 listening copy](evidence/through-the-railway.mp3) is a variable-rate encode of the hosted example WAV. No loudness processing was added. The [example](evidence/through-the-railway.webp) and the later [fresh launch](evidence/exchange-journey.json) use the same opening. The MP3 contains the two example replies, while a journey file holds the physical lead alone.
