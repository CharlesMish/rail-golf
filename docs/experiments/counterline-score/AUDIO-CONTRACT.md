# Counterline Score: rate and acoustic authority

Foundation: PR #95, `e722e9950d86e0943daaff033e20366db6d959c1`. This layer is a recorded musical interpretation. It imports no Havok runtime, creates no projectile, and writes no historical physical record or acoustic sidecar.

## One derived event clock

For each recorded performance, an attack occurs at `instance.start + originalImpact.time / playbackRate`. The original contact timestamp is separately retained as `originalTime`; the original frequency remains `originalHz`. Surface tuning and whole-part transposition determine the derived frequency exactly as in Musical Intent. Rate alone never changes pitch, velocity, strike interpretation, voice, gain or pan.

The complete recorded flight has the same rate transformation. Film consumes the same instance start and rate, while sampling the untouched captured trajectory at `(compositionTime − instance.start) × playbackRate`. Musical entrance placement, physical pre-roll and repeat spacing are resolved by the score compiler before this audio plan is built. Repeat intervals remain explicit arrangement seconds.

The exported score contains independently validated immutable sources. Derived events and film instances are runtime plans, not fabricated physical performances.

## Natural decay remains natural

The existing resonance engine synthesizes each derived attack. Oscillator frequency and envelope duration do not receive the playback-rate factor. A faster physical phrase therefore leaves its resonators ringing for the same duration and can create denser overlapping sound.

This has a concrete resource consequence. The actual dense Hairpin capture, copied into four parts at launch times 0, 0.45, 0.90 and 1.35 seconds, requires 36 attacks within the existing 2.4-second window at original rate. At 1.25× it requires 38. The latter arrangement is rejected before scheduling. Lower gain does not bypass admission, and notes are not silently removed. Muting a part deliberately removes that contribution.

The bounds remain 36 attacks per 2.4 seconds, at most six nodes per attack, a common limiter, four parts and the existing physical timeline ceiling. No voice limit, synthesis engine or register expansion is introduced.

## Live, offline and interruption behavior

`createScoreAudio` uses the unchanged Chamber controller with a code-owned plan compiler. It retains the 100 ms startup buffer, 80 ms look-ahead, 20 ms scheduler checks, 8 ms lateness bound and 120 ms pending-event interruption bound. Frame zero in a WAV is recorded playback zero, including complete physical pre-roll; the live startup buffer is not written into the file.

Stop, page hiding, navigation, audio suspension and disposal release scheduled voices and routes. Return to the page never resumes playback without an explicit action. A new Play validates and snapshots the complete score before scheduling. A later edit cannot alter the running snapshot.

Offline export uses the same derived event planner, shared resonance engine and stereo routes. Its report snapshots clip rates and pre-roll before awaiting the render. Cancellation discards the completed result; it cannot portably abort the browser's offline render CPU work. WAV remains stereo PCM16 at 44.1 kHz. A complete 2.4-second tail allowance follows the final physical flight, just as in the existing Chamber export.

## Verification boundary

Focused tests compare original-rate events with the previous Musical Intent planner; test uniform rate, preserved pitch/timbre/dynamics and unscaled envelopes; exercise the compression-induced budget refusal; and inspect live scheduling, immutable snapshots, interruption, disposal, offline/WAV agreement and cancellation.

The test audio contexts are deterministic graph doubles that return silence. They establish event timing, graph construction and lifecycle behavior. They do not establish rendered clipping, browser performance or musical enjoyment. Actual browser measurements and listening, if available, are reported separately in the integrated handoff.
