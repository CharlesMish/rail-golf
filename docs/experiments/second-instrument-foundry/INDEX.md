# Second Instrument Foundry

Experimental studies measured on kit `922b371675461f2a048432953431dfd54ee48e5b`.
The seven existing instruments are unchanged. Nothing here is registered, merged, or deployed.

Official evidence is actual Havok through `scripts/instrument-foundry/validate.mjs` at 120 Hz. Each file in `evidence/` records that authority, the physics-source hashes, and per-shot musical impacts. `ok: true` means the inputs ran. It is not a musical score. These notes use the validator's voiced gains and neighbor counts (eight ordinary single-control neighbors; a rejected control is not clamped).

## Read next

- [Audition guide](AUDITION.md) — spoiler-free. The six recommended instruments are pinned at `/lab/counterline-placement/shortlist`.
- [Shortlist](SHORTLIST.md)
- [Departure, compared with Exchange](exchange-comparison.md)
- [Rain Step, compared with Rain Court](rain-court-comparison.md)
- [Plain Song](plain-song.md)
- [Clap Wicket](clap-wicket.md)
- [Open Span](open-span.md)
- [Far Bells](far-bells.md)
- [Glass Shelves](glass-shelves.md)
- [Faceted Arc](faceted-arc.md)
- [Studies that were not shipped as instruments](unsuccessful.md)
- [Geometry the kit cannot do](missing-geometry.md)

## What was listened to and looked at

The validator does not render audio or pixels. Its reports say so.

Overview cameras were inspected in a local foundry page (`/lab/instrument-foundry`) with headless Chrome, WebGL2, Babylon.js. Desktop canvas 739×520 from a 1280×800 window, and a 390×844 phone window for Departure, Rain Step, Plain Song, and Far Bells. Every piece and the tee were inside the frame after two camera pullbacks: Far Bells (the tee had been cut off at the bottom) and Glass Shelves (same). Side banks, the raised Rain Step plate, the far bell, and the three glass plates were readable. This was a screenshot pass, not a hosted audition.

Nothing was listened to. The machine has no audio device, and no shot was played back as sound.
