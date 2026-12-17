# One line, four voices

Open the [listening room](https://1d7b565f-rail-golf.charlesmish.workers.dev/counterline/resonance/listen) on decent speakers or headphones. Tap **Concert Marimba**, wait a beat, then **Damped Marimba**. Listen to the space after the tap. Next, switch from **Concert** to **Hard Rosewood** and listen right at the start. Try **Closest four** for the same comparison in a phrase. Muted Bronze gives a more pronounced change of material.

The room uses the [actual #120 Exchange opening](../places-in-harmony/evidence/exchange-journey.json) from build `fd3a4424cb`. The release test verifies the recording with Havok. The page only receives the measured pitches, face speeds and times. It has no physics canvas or saved collection to load. The same comparison is available under **Compare voices** after shooting in any of the three places.

**First note** starts the G3 from the west abutment immediately. Its measured incoming normal speed was 12.352 m/s. **Closest four** chooses consecutive attacks with the shortest span, breaking ties by the earliest onset. Here that gives E5, C4, A4 and D4 at 0, 0.967, 1.867 and 2.667 s. Only the initial silence is removed. **Whole line** retains the launch lead-in. No reply, launcher, transposition or extra level matching is used. A new button press deliberately stops the last audition. Each uninterrupted audition includes the whole scheduled release.

## Measured in Chromium

These are uncompressed offline Web Audio samples at 44.1 kHz, mono. Levels are RMS dBFS using one as the full-scale reference. The windows are relative to the first G3 attack. Last source time is the end of the scheduled audio graph, which includes very quiet decay. It is a poor estimate of audible sustain.

| Voice | First 60 ms | 300–800 ms | Last source, s |
| --- | ---: | ---: | ---: |
| Concert Marimba | −30.51 | −32.64 | 15.712 |
| Hard Rosewood | −29.07 | −33.15 | 13.232 |
| Damped Marimba | −30.51 | −43.86 | 4.113 |
| Muted Bronze | −32.96 | −51.74 | 4.354 |

Damped uses the same Concert attack, then adds damping. The RMS difference between their sample streams over the first 60 ms was 0.0000000371. Over 300–800 ms, Damped was 11.22 dB quieter. Hard Rosewood's first 60 ms were only 1.44 dB louder than Concert here. At the first E5 of the four-note group that difference was just 0.53 dB. The similarities are plausible, especially under speech. These numbers cannot establish what a listener heard. All donor and damper settings stayed fixed.

The same measured strike feeds the live attack builder, recorded replay and Journey lead. The three opening leads in each of four voices produced identical acoustic plans for solo playback and the corresponding solo Film/WAV render. The mix can sound different because of stereo routing and the replies. The full arrangement renders once. Playback uses its stereo buffer and WAV writes that buffer to PCM. A changed setting invalidates the previous mix.

See [sample measurements](evidence/listening.json), [live clock tests](../../tests/three-place-voices.test.mjs) and [the original voice definitions](../../lib/acoustic-voices.js). Reproduce with Playwright, Chromium and esbuild available.

```sh
node scripts/yard-music/compare-voices.mjs
RAIL_URL=http://localhost:3000 node scripts/yard-music/visit-listen.mjs
```
