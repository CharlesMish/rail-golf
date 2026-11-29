# Chamber Studio model contract

Additive `rail-golf-chamber-composition` version 1 holds complete physical source copies and their captured acoustic sidecars independently of arrangement metadata. Existing Worldcraft, recording, pair, ensemble and Contact Loops formats are unchanged.

A source has a stable content fingerprint and editable name. A part has gain, mute, stereo pan and integer semitone transpose. Clips reference sources and parts, with launch-relative start, repeat count and repeat interval in seconds. Internal physical contacts and paths are never quantized, stretched, transposed or rewritten. Transpose affects only arranged playback.

`compileChamberComposition` returns one sorted instance per repetition, its original source, part, start and physical end. Its duration excludes audio tails. Flights cannot overlap on one part; different parts may overlap, and previous acoustic tails may continue. This keeps each visual panel unambiguous without shortening a historical flight.

Limits: 24 named library phrases, eight saved compositions plus one draft, four parts, 24 sources per composition, 64 clips, 128 expanded instances, 16 repetitions per clip, 120 seconds of physical timeline, ±12 semitones, gain 0–0.45 and pan −1…1. The audio lane separately checks the unchanged bounded attack budget before playback or export. A valid composition can still be too dense to play; it must fail explicitly, never drop notes.

The library is an independently versioned envelope, stored under a new key with a 3.6 MB serialized bound and an optimistic expected-bytes check against already-stale tabs. Corrupt, oversized or unavailable storage remains untouched and read-only. Quota errors are surfaced; no success claim or source eviction occurs. Saved compositions and drafts contain independent source snapshots, so removing a library phrase cannot erase saved music. Imports run the original physical and acoustic validators before becoming sources.

The write is atomic at the single-key browser-storage boundary, but the preceding expected-bytes check is not a multi-tab transaction: simultaneous competing writes can still race. Keep one editing tab and export important work.

The fingerprint is a deterministic identity aid, not a cryptographic authenticity proof. Full canonical source data is also compared when identities meet. Actual-Havok provenance comes from the captured records and evidence, not from a fingerprint alone.

Historical Contact Loops imports preserve their original repetitions and offset when the complete arrangement fits 120 seconds. A longer valid loop imports only its unchanged physical phrases with an explicit warning; no repetition is silently shortened.
