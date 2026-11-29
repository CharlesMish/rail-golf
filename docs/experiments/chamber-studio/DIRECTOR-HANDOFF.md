# Counterline Chamber Studio — director handoff

**Director judgment:** the strongest next step is composition with the physical material already worth collecting. This checkpoint gives that material a larger memory and a small arrangement space. It does not require a new instrument geometry, a denser phrase, or a replacement for live Counterline.

The owner has supplied enjoyment evidence for the original exhibition. Chamber Studio has engineering and browser workflow evidence; whether arranging these gestures creates a sustained reason to return and play is still an owner question.

## Start here

- [Publication and exact authorities](PUBLICATION.md): draft PR, branch, immutable runtime preview and recoverable lane commits.
- [Spoiler-free play guide](OWNER-PLAY.md).
- [Independent final verification](FINAL-VERIFICATION.md).
- [Actual browser checks](BROWSER-VERIFICATION.md).
- Numerical shot setups are confined to [the workshop appendix](workshop-recipes.md).

## The playable result

`/lab/chamber-studio` collects up to 24 named physical phrases and arranges up to four recorded parts. Each part has gain, mute, pan and ±12 semitones; each entrance has a start in seconds and optional repetition. Repeated blocks can be separated into individual entrances. Optional beat snapping changes a new launch's placement only. It never quantizes the captured impacts or stretches the phrase.

A phrase can be auditioned, exported, renamed or deliberately restored into the physical player. Compositions save their own source copies, so library or Keep removal cannot erase material from saved arrangements. There are eight saved composition slots, an automatically saved draft, a 120-second physical timeline and an overall 3.6 MB serialized library limit. The byte limit can be reached before the nominal slot counts with long captures; failure is explicit and leaves previous bytes intact. Export JSON for recovery or transfer between preview origins and devices.

`/lab/chamber-studio/discover` is the original five-instrument exhibition with a small opt-in bridge. **Add phrase to Studio** collects a completed physical shot without consuming one of the old four Keep slots. **Restore setup** is silent and requires a new explicit Fire. It neither substitutes a resimulation for the historical path nor edits the old record. `/lab/instrument-exhibition` retains the previous live solo/duet/trio interaction as a first-class comparison.

Edits are applied deliberately; they stop playback before validating/persisting potentially large histories. Local input buffers allow intermediate numeric values while typing. Storage errors stay visible, exports remain available, and a failed save activates a leave-page warning. The storage check detects stale reads but is not a transactional multi-tab database; concurrent editing is not a supported collaboration mode.

## Room for answers

The editable example uses the exact owner Exchange, Hairpin and Antiphonal Arc line objects and acoustic sidecars recovered from the supplied ensemble. The original file SHA-256 is `2e417a804a9a41eebb662a3f813825f12aefc5fc8f06ebe615ab978ec20abe5d`. Independent review compared the source copies exactly; the original source build remains `e5a984d25d` in each capture.

The fourth source is an independently reproduced actual-Havok Descending Resonance performance. It contributes one E4 at 0.800 s and reaches first ground at 1.675 s. All eight ordinary neighboring settings retained its one-piece phrase. The arrangement lowers this fourth part by one octave; the captured E4 is unchanged.

The example has 11 physical performances across 21.475 seconds, with staggered entrances and repeated gestures, followed by natural tails. Its 39 sounding attacks require at most nine simultaneous attack lifetimes. Exchange's compact lateral gesture, Hairpin's close opening and later spaces, Arc's longer spatial journey, and the single Descending response offer different densities without redesigning any instrument. Those descriptions follow these actual recordings, not permanent categories assigned to the worlds.

This is a starting arrangement to alter, not a claimed finished piece. Headphone listening and musical balance remain owner judgments. Source timings, complete captured histories and the reproducible example builder are retained separately from the play invitation.

## Audio, timing and export

Playback has one AudioContext clock and the original 100 ms preparation buffer. The film's zero is the audible launch origin after that buffer. Original contact times are preserved exactly; arrangement offsets and transpositions are derived copies. No recorded part enters Havok, live resonance history, sport recognition, or a physical trajectory ledger.

The existing resonance engine now accepts an optional explicit output route; its old default call path is unchanged. Four stereo panners feed one shared original final limiter. The existing limit of 36 attacks within a 2.4-second lifetime remains. A dense four-Hairpin test requiring 40 is refused before playing anything. No notes are silently dropped. The supported maximum is 216 simultaneously scheduled oscillator/noise sources, given six per attack. Offline export preallocates the accepted arrangement's graph, so its total allocation can exceed rolling playback's active graph; the duration limit bounds audio buffers, not all browser memory overhead.

Actual browser OfflineAudioContext synthesis and a real stereo PCM16 WAV download succeeded. The example rendered 1,052,888 stereo frames at 44.1 kHz (23.875011 s), with left/right peak 0.1004631 / 0.0799146 and zero clipped samples. A measured run took 364.2 ms in this environment. The downloaded file was 4,211,596 bytes. These are browser measurements, not phone benchmarks or subjective listening approval.

A real-time check caught and corrected a tail-only interruption: delayed JavaScript no longer cuts already-scheduled resonator tails merely because no pump ran for 120 ms. Unscheduled attacks still retain the original timing guard. The corrected full example scheduled every attack at its target, reported no late entries, naturally finished all 191 sources and left zero active. The negative and successful receipts are both preserved. Stop, navigation, suspension and pending audio unlock are explicitly cancellable; nothing automatically resumes after loading or returning.

## Performance Film and its limit

The in-app film uses one Babylon engine/scene with four separate instrument views. Each view follows its own recorded line in its original saved world, with independent staggered entrances, repetitions, idle periods and musical flashes. There is no Havok initialization. The owner paths remain the recorded 149/257/170 points; their maximum sample interval is 25 ms. Free-flight interpolation is linear; intervals containing collision events step between captured samples. This deliberately avoids a smooth curve that invents a rebound, but it is still sampled visual replay, not exact continuous physical reconstruction. Hairpin's 25 ms opening pair remains two musical events.

Stock geometry uses the existing oriented-box authority and honest displayed surfaces. Target worlds outside the film's supported subset are labelled unsupported rather than approximated silently. The intended quartet costs 61 meshes and 40 materials, with zero bodies, textures or shadow casters. Twelve repeated per-instrument NullEngine build/disposal cycles returned meshes/materials/textures to zero. Single-world controls ranged from 10 to 26 meshes; warm builds were about 2–3.4 ms in that headless environment. These results do not establish draw-call count, rendered frame timing, occlusion quality, or tablet performance.

The available browser explicitly cannot initialize WebGL. Therefore rendered quartet appearance, camera readability, fullscreen behavior, and hardware audiovisual latency remain owner-side checks. Audio and editing continue when film initialization, resizing, context loss or rendering fails.

**Video export is deferred.** A trustworthy next proof would render frame n at n/fps from the same composition plan, pre-render the WAV with the same acoustic engine, and verify muxed timestamps and the complete tail. Real-time canvas capture alone would not establish repeatable frame timing under load. No unverified exporter or four-ball simulation is included.

## Independent workshop disposition

All five original instruments are preserved. No geometry or tuning variant was justified in this round.

| Instrument | Measured finding | Decision |
| --- | --- | --- |
| Descending Resonance | Two three-note descent openings and the sparse E4 source each retained the same piece sequence across eight ordinary neighbors. | Keep as a useful source of short, approachable material. A complete phrase is not required from every shot. |
| Chime Terraces | Related clusters remain accessible; one central rise changed its final pitch and trajectory after switching through other worlds. | Preserve its distinct behavior; captured playback must use stored paths and acoustics. Do not advertise exact resimulation across construction history. |
| Hairpin | Existing two-lid lateral crossings produce useful pitch changes; one direction retained full piece/pitch order in six valid neighbors. 465 sampled settings did not establish a three-lid monotone staircase. | Preserve Fable's original rhythmic relationships. No staircase variant is shipped. This bounded negative result is not a proof of global impossibility. |
| Exchange / Antiphonal Arc | Exact owner captures are preserved; no physical revision was commissioned for them. | Keep both originals. Simplicity and architectural character are different useful possibilities. |

The bounded workshop comprises 938 actual-Havok measurements with a reproducible script and raw receipts. Coverage is author diagnostics, not human play frequency or a contact-count success score. The numerical appendix preserves successes, nearby variants and negative cases.

## Recommendation

Prioritize one owner composition session before another geometry round. The useful test is whether arranging an entrance reveals a missing contribution that sends the player back to discover a new physical phrase. Ask which part should answer, where silence helps, and whether source restoration is an invitation to further play or an interruption to composing.

Then invite independent authors to make contrasting **short, accessible gestures with useful silence**, while keeping their choice of architecture and physical relationship open. Do not prescribe artificial instrument roles from world names or demand longer note sequences. A small source that earns a place beside another performance is valuable.

Evidence that would change this recommendation: if arranging remains enjoyable but returning to physical discovery feels cumbersome, improve the collection/return loop before adding instruments; if the film genuinely clarifies musical relationships in owner play, prioritize a verified audiovisual export proof; if a new physical geometry makes short outcomes more accessible across neighboring settings, reconsider the deferred geometry vocabulary. None of those decisions follows from sweep size or implementation success alone.

Production, the original exhibition preview, historical source records and original author identities remain preserved. No production merge or deployment is authorized or performed.
