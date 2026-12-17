# Exchange Yard journeys

## A short route through the music

1. Open Resonance at `/counterline/resonance` and fire the opening shot. Leave the ball to finish. A take needs a pitched encounter.
2. Choose **Collect journey**, then **Arrange & watch**. The small download marked **Download journey** is a portable copy. The older strike-list download remains useful for inspection but lacks the flight.
3. In Journeys at `/counterline/journeys`, give the yard a voice and place short Counterline replies around its pauses. Earlier saves live on the origin where they were made. Download the journey to move it between hosts.

The example runs a real shot on demand. Opening the example writes nothing. A new shot replaces the unsaved live take. Collect or download first.

## Two kinds of recording

Ordinary playground Keeps preserve a setup, a sparse path, a compact contact history and evidence for recognition. They cannot recover a measured pre-impact velocity for every callback. Counterline recordings validate a complete Worldcraft line and, when available, a matching acoustic sidecar. Their world model cannot express all Exchange solids. Neither source is converted.

The Resonance study still produces its earlier strike list. A second recorder observes the same Exchange v4 session and emits a frozen `rail-golf-yard-recording` v1 with the following evidence.

- The exact street and 26 authored solids, including wedge direction, three gables and the segmented canopy. Film uses these shapes. The geometry excludes cosmetic scenery.
- Build tag, layout, pitch map, station, selected rail, angles, power, rail position, aim, muzzle, measured launch velocity, gravity, mass, radius and solver frequency.
- Every sphere centre from launch at zero through the final resolved step at 120 Hz, ending reason and elapsed time.
- Every contact admitted by the existing session through first ground, including unpitched encounters. The event time is the start of the step. The next centre is the solved result. Callbacks within one step share its incoming and outgoing velocities. The recorded point and normal come directly from the callback.
- Actual strikes from the existing pentatonic map, with measured normal speed and original clock. Weak brushes, closely repeated contact and street landings can be silent. Scoring plays no role.

A take requires a complete first-ground, out-of-bounds or settled resolution with at least one pitched strike. Stopped shots, safety timeouts, invalid evidence, more than 96 strikes, more than 1,024 contacts or more than 7,201 centres are refused. There is no partial-film fallback.

## Validation and recovery

Only live measured or reverified immutable objects can enter the journey audio plan. Reading storage performs structural, geometry, clock, launch and strike checks. Opening a stored or imported take also replays its setup in a disposable silent Babylon NullEngine using Havok and the same v4 world and session. The complete measured trajectory, raw contacts, notes and terminal state must agree. The original build tag is retained. JSON normalizes signed zero. The recording drives playback and Film after verification. The solver is never their clock.

This conservative check can refuse a genuine file if another browser or future solver gives a different result. It checks reproducibility under this solver. Authorship remains unknown. Keep the original export. The browser may pause briefly while verifying. No verifier runs during ordinary yard play.

The separate localStorage key `rail-golf:exchange-journeys:v1` accepts up to eight journeys or 1,800,000 UTF-16 code units in aggregate, whichever comes first. A single compact JSON export is limited to 1,200,000 UTF-8 bytes. Import verifies and collects one file at a time. Repeating an identical station, rail, angle and power setup with matching measured evidence reuses the first capture. Different evidence under that identity is refused.

A full shelf rejects additions. Unreadable shelves stay untouched. Storage denial, write failure or a detected concurrent change leaves new takes temporary with a warning to download. Quota is shared with other on-origin storage and can be smaller than these application limits. The read-before-write check is best effort across tabs. Keep a downloaded copy before deleting any entry. This key is independent of Counterline's collection, studio and historical shelves.

## Evidence

Run `node --test tests/yard-music.test.mjs tests/yard-recording.test.mjs`. The opening measured 13.650 seconds, 1,639 centres, 25 admitted callbacks and 12 pitches on nine pieces. Its compact JSON occupied 165,220 bytes under Node with build tag `unknown`. A build with a ten-character tag adds three bytes.

The tests compare every measured position and contact to an independent ordinary Exchange run from both stations, including a pitched departure beyond the bounds. They also exercise silent misses, interruption, re-simulation, edited geometry, altered interior samples, false dynamics, fabricated endings, conflicting identity, blocked writes, quota failure, competing tabs, malformed data, fresh-storage restore and refusal of a ninth entry. This is scripted solver evidence. It does not establish how the mix sounds on a particular device.
