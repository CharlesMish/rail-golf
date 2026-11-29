# Phrase collection, return and discovery assessment

Foundation: `1605088c9d13642a78e2d2fd6851e74391ae188c`, the final PR #94 Chamber Studio handoff. Isolated lane: `research/intent-workflow-20261129`.

## The collection change

The opt-in `/lab/musical-intent/discover` route reuses the existing single-projectile Counterline player. **Add phrase to Library** sits beside Fire, Stop and Overview. It is available only for a completed, acoustically captured physical line. A successful collection displays the actual saved phrase name, original notes, instrument and library count, with **Return with this phrase**. The receipt persists through instrument changes and a new visit. The return URL carries the phrase identifier and targets the Phrase Library; the Studio can focus that source without guessing which capture was newest.

The four-slot live Keep shelf remains available for Counterline companions and has a more explicit label in this route. Its capacity does not limit the established 24-phrase Library. The original Chamber, Exhibition, Foundry and Counterline routes do not enable `intentBridge`; their labels and physical/audio behavior remain the previous defaults. The discovery catalog is supplied through the existing `exhibitionInstruments` prop, so admitted studies can join the new route without changing the original exhibition.

Physical phrases retain the existing validated `ChamberPhrase` representation and Chamber storage key. Collection preserves old compositions, the old draft and existing edited phrase names. Duplicate collection points to the existing phrase rather than replacing its name or creating another copy. Nothing changes physical world identity, acoustic sidecars, recorded contact times, trajectory samples or source pitches.

## Small handoff API

`lib/intent-bridge.js` supplies:

- `saveIntentCapture(localStorage, recording)` → `{phrase, count, added, warning}`. Saves the validated source first, then writes a small latest-source receipt. If only the receipt write fails, collection still reports success with an explicit warning.
- `readLatestIntentCollection(localStorage)` → `{phrase, count, warning}`. Resolves the receipt against the current validated library. A renamed source uses its current name; a removed source is not recreated. Corrupt marker bytes remain untouched when read.
- `queueIntentRestore(sessionStorage, phrase)`, `readIntentRestore(...)`, and `acknowledgeIntentRestore(...)`. The restore request uses a separate Musical Intent key and cannot consume Chamber's pending request. It is acknowledged only after the player's existing world/setup restoration succeeds. It neither fires nor auditions.

The latest-source receipt is a versioned reference, not another history: `{format: 'rail-golf-musical-intent-collection', version: 1, phraseId}`. Readers cap it at 512 UTF-8 bytes. The existing phrase library remains bounded at 24 sources and 3.6 MB. A restore request is capped at 300,000 UTF-8 bytes. Full/unreadable library and quota failures remain explicit and preserve existing stored records. The library uses its existing optimistic stale-read protection; this does not establish atomic multi-tab transactions.

## Assisted discovery judgment

There is already a sound implementation pattern for retrospective assistance. `lib/worldcraft-range.js` has `recordedTrail`, `workshopTrailStep` and `latchRecordedComparison`; the original Worldcraft route renders an amber dashed previous line and cyan latest line from actual samples. The Theatre study similarly distinguishes recorded comparison paths from the launch arrow. Neither requires a second physics scene.

Counterline currently draws the completed shot's cyan path, then disposes it on Retry, aim adjustment or a new Fire. A future **Show previous recorded line** toggle could retain one path while the player refines the next launch, gated by exact physical world identity and explicitly labelled as history. It should clear on world changes, offer a hide action and keep its marks separate from live contacts. This is a smaller and more honest next assistance experiment than full prospective musical prediction.

No new trajectory predictor or history overlay is included in this lane. The new workflow first makes existing phrases easy to find and restore. This choice also avoids claiming that a recorded line guarantees a subsequent identical shot: the Chamber workshop documented construction-history sensitivity in some Terraces and Antiphonal Arc cases. A future isolated Havok preview would need its own setup-construction protocol, performance evidence and visible uncertainty; it must not advance or alter the live scene.

## Verification and limits

- Six new bridge tests pass: separate/stale restore requests; invalid sources; current-name deduplication; old composition/draft preservation; renamed and deleted receipt resolution; partial marker quota failure; corrupt bytes; interrupted capture rejection; existing 24-source bound.
- The five historical Chamber bridge tests and 35 existing Counterline tests also pass. The latter include actual-Havok physical-record equality for solo/duet/trio under equivalent step partitions; this lane did not modify their physics or audio implementation.
- TypeScript and targeted ESLint pass.
- No physics body, render mesh, shadow caster, audio voice or simulation step is added. New costs are one bounded library read at discovery initialization, a small DOM receipt and a small metadata write after collection. These are code-level resource observations, not measured rendered frame-rate results.
- The director's integrated check must still cover rendered desktop/mobile collection and return/focus behavior, keyboard access and actual WebGL restore. This lane has not claimed visual or listening verification. If WebGL initialization fails, the physical restoration request stays pending and collection cannot fabricate a shot.

## Spoiler-free protocol

1. Enter Discover, choose any instrument, and find a physical gesture that interests you.
2. After the shot ends, choose **Add phrase to Library** beside Fire. Check the named confirmation and count.
3. Choose **Return with this phrase**. Find the highlighted source in the Phrase Library, audition it, then place or tune it.
4. Restore its physical setup when you want to investigate a related shot. Restoration is silent; Fire is deliberate and makes a new physical attempt.

A single note can be useful. No tested launch recipes are exposed by this workflow.
