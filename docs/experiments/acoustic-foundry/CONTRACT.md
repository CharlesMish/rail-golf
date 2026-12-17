# Counterline Acoustic Foundry — interpretation v1

A separate recorded-audio audition at `/lab/counterline-acoustic`. This is not a change to any physical instrument, live Havok runtime, collision material or captured performance.

## Authority

- Parent PR97 final handoff: `922b371675461f2a048432953431dfd54ee48e5b`.
- Owner-played parent runtime: `93977744500a00643ca6434d55d2b58c0a2ea221`.
- Production main verified unchanged: `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`.
- New branch: `research/counterline-acoustic-foundry-20261208`.
- Heartwood donor: `b034f023e7b22b99f6183cc8436ad9d564f312ca`.
- Hatchery donor: `e85d89827280af7e728bd9718422465188668290`.

No dependency on Grok's new physical submissions. No production merge or deployment.

## Portable record

`rail-golf-acoustic-interpretation`, version 1, has exactly `format`, `version`, `score`, `assignments`. Score is the existing fully validated Score v1/v2 composition; sources retain their independent physical lines and acoustic sidecars. Assignments contain exactly one `{partId, voiceId}` per part. Unknown identities, duplicate parts, extra script/patch fields and files above 3.6 MB fail closed. Code and remote assets cannot enter through a voice file.

Legacy composition imports acquire Original assignments. Legacy exports, sources, tunings, phrases and studio storage are not rewritten. The new explicitly saved audition uses its own key, `rail-golf:acoustic-foundry:v1`. Import/load is silent. Solo and matched A/B are temporary audition settings, not modifications to the portable arrangement. WAV exports explicitly follow the selected A/B interpretation and optional matching; JSON retains the underlying part gains and voice assignments. This first format intentionally has no per-surface voice overrides or mutable patch definitions.

## Four acoustic identities

| Identity | Contract |
| --- | --- |
| `original-v1` | Existing resonance scheduler and source acoustic interpretation; unchanged tuning/rate derivation. |
| `heartwood-marimba-dry-v1` | Pinned pass-5 Concert marimba settings, contact excitation, register-dependent decay, tube resonator. Dry: room/spread omitted; existing score pan retained. |
| `heartwood-bronze-dry-v1` | Pinned pass-5 Bronze pair settings, paired beating modes, full duration from donor quiet threshold and original 45 s ceiling. Dry. No note-off. |
| `hatchery-husk-clap-struck-v1` | Pinned Husk Clap seed's exact interpreted numeric patch, fixed FM/noise, zero feedback/contour/vibrato. Defined gate = attack + decay + 10 ms (0.1552454032889214 s), then full 0.09952679263837431 s release and donor 60 ms stopping margin. Not a sustained patch silently shortened. |

Heartwood's three solver/strike/engine files are copied from the pinned donor. The scheduler follows its native oscillator/target-envelope construction and deterministic strike buffer. The adapter adds explicit complete-graph cleanup. No room/reverb is claimed. The chosen voices have no digital FM modes, entrance fade or key release. Hatchery's module is a fixed-patch extraction of `scheduleVoice`, `scheduleAmp`, saturator and noise generator; breeding, genome interpretation, feedback and application infrastructure are absent. Noise offset derives deterministically from source ID and impact index rather than Math.random. Source seeds/preset provenance are code-owned and versioned.

## Dynamics, pitch and time

The score compiler remains authority for tuning, transposition, uniform rate, impact alignment and pre-roll. Every scheduled event preserves those exact derived pitch/time values. Acoustic assignment cannot mutate source pitches, impact timestamps, gains, world identity, points or acoustic sidecars.

For a measured face speed, excitation velocity is `max(.02, min(1, normalSpeed / 32))`. This is an explicitly authored acoustic response, not a new physical measurement. Heartwood uses its pass-5 velocity response; Hatchery uses its original velocity gain/FM curves. Part gain remains independent. For a missing measurement, velocity/colour is fixed at .72 and stored impact gain scales amplitude. Historical gain is never inverted into a speed. Synthetic calibration is separately labeled and never saved as a physical performance.

New voices accept C1–C8. Out-of-range pitch fails explicitly; Original remains available. Register-dependent tails are not compressed by performance rate.

## Scheduling and bounds

Normal playback and WAV use the same code-owned voice scheduler. The existing 100 ms origin, rolling lookahead, suspension/visibility/late-event interruption and explicit restart remain. Offline rendering gains the same optional code-owned scheduler injection already supported by live playback; legacy defaults do not change.

The 36-attacks/2.4-second limit is retained. Additional admission uses each full voice lifetime, including tails: maximum 256 running source nodes, conservative 800 voice-graph nodes, 4096 total source nodes, 180 seconds including physical flight and full audio tails. These are conservative audition limits, not phone performance certification. All-bronze six-part material can fail while remaining well below the old attack limit; notes are not dropped or shortened. Routing adds at most six panners and the existing two-node mix bus beyond reported voice-graph counts.

Browsers cannot cancel OfflineAudioContext CPU work. Stop discards pending output; a module-level lock rejects another render until the cancelled context has finished. The two comparison buffers contain at most about 127 MB of stereo float PCM at the 180-second ceiling, excluding render graphs and WAV copies. Only one pair is retained; changing material/voice/solo releases it. Stop, world-navigation, and page suspension cannot auto-resume audio.

Matched A/B renders both full performances, calculates their stereo energy over a common window (the shorter one is implicitly zero-padded), then applies one scalar attenuation per complete rendering. There is no per-impact normalization and no boost. A shared further attenuation caps float peak at .8. This is energy/RMS matching, not perceived LUFS or a listening judgement. Matched playback uses one buffer source through the same transport controller and clock, and matched WAV applies the same scalar. Unmatched playback retains scheduled live synthesis.

## Deliberate boundary

Per-part revoicing is enough to test contrasting ensemble roles. Instrument-default voices and per-surface overrides should wait for listening evidence. The old studio receives only a second Play/Stop control pair beside Film, calling the original handlers and common playback state. The new audition's Film transport likewise shares its one active controller. Original physical discovery remains in the existing seven worlds.
