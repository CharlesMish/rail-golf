# One launcher in both yards

**What changed.** A timed charge still climbs with the power meter. Fixed power makes a short latch sound when pressed. Holding the button longer cannot change power in that mode, so it no longer sustains a high motor note. MAX fires immediately. Both public yards now use the same launcher settings. The two opening presets and the physical release clock are unchanged.

## What the comparison found

The #113 runtime was `073a5a59bce88c6478e0582571a41a70c874a341`. Both yards used the same sawtooth with a 62 + 330 × power Hz target, a 25 ms smoothing constant and a 20 ms fade on release. Timber also played a low triangle at the start. Exchange routed the entire launcher through a 0.35 gain and updated pitch only after a power change greater than 0.005. Timber used unity gain and updated each render frame.

Chromium 158 rendered the two launcher paths in OfflineAudioContext at 48 kHz. The table uses the strongest frequency in the last 100 ms before release and RMS dBFS over the first 200 ms after release. Each row uses the same gesture in both yards.

| Gesture | #113 Timber Hz | #113 Exchange Hz | #113 Timber dBFS | #113 Exchange dBFS | Open Lines Hz in both | Open Lines dBFS in both |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Timed 250 ms, 10% | 84 | 84 | −23.44 | −32.56 | 84 | −28.00 |
| Set 80%, 250 ms | 326 | 326 | −23.27 | −32.39 | latch tail below −90 dBFS | −27.80 |
| Timed 2 s, 80% | 315 | 315 | −23.35 | −32.47 | 315 | −27.91 |
| Set 80%, 2 s | 326 | 326 | −23.44 | −32.56 | silent before release | −27.99 |
| Timed 3 s, 100% | 387 | 386 | −23.34 | −32.54 | 387 | −27.90 |

The owner's original comparison likely crossed the first two rows. A 250 ms timed press is still rising toward 95 Hz. Fixed 80% was already sustaining 326 Hz. This explains a possible difference without establishing exactly what the owner heard.

## Scope and limits

Both public routes now share a 54–92 Hz triangle latch, timed motor automation, and the original two launch sweeps plus a short noise burst. The launcher gain of √0.35 is the midpoint in decibels. This lowers Timber by 4.56 dB and raises Exchange by 4.56 dB. Each yard retains its own mute and cleanup, environmental mix and projectile sounds. Historical labs retain their original trim and mode behavior. No extra context is created. Exchange still caps active sources at 12.

The [measurement script](../../../scripts/release/measure-launcher.mjs) isolates the actual Timber audio closures and Exchange adapter from each revision. It supplies a scripted 60 Hz control clock and repeatable noise. It omits Timber's flight whistle, impacts, room acoustics and device processing. Across nine conditions including MAX and cancellation, the paired candidate signals agreed within 0.00000003 of full scale in this run. After a 500 ms timed charge was cancelled, the rendered signal was zero beyond 100 ms. The [audio tests](../../../tests/playgrounds-audio.test.mjs) cover voice bounds, mute, failed audio devices, cancellation and disposal.

Run from a checkout containing the baseline commit, with Playwright and Chromium available. Set CHROMIUM_PATH to use another Chromium executable.

```sh
node scripts/release/measure-launcher.mjs
node --test tests/playgrounds-audio.test.mjs
```

**Listening check.** In both yards, compare a short button press at fixed 80%, then a two-second timed hold. Listen to the beginning of the launch separately from the sound of the ball in flight. Test mute and cancelling a hold by leaving the window. Real listening and perceived loudness remain owner decisions.

## Listen to the comparison

[Six isolated launches, 12.5 seconds](evidence/launcher.mp3). Timber comes first in each pair, followed by Exchange. The first two pairs compare the yards as they open, so the power differs. The last pair matches the power and gesture.

| Start times in seconds | Gesture |
| --- | --- |
| 0.0 and 1.4 | Owner-played #113, 250 ms on each default |
| 3.2 and 4.6 | Open Lines, 250 ms on each default |
| 6.4 and 9.6 | Open Lines, two seconds of timed charging to 80% in both yards |

The clip uses the same unnormalized samples as the [measurement run](evidence/launcher.json). The MP3 is a listening copy. All comparisons use the original floating-point samples before lossy compression. To generate a copy, set LAUNCHER_MP3 to a new output path and run the measurement script with FFmpeg installed.
