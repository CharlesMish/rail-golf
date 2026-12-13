# Journey collection and portable arrangements

**Keep an arrangement file when taking a piece to another browser or preview.** A different hostname has a different collection. In Journeys, Download journey saves the lead. Download arrangement includes the lead, both reply slots and their settings. Import file accepts either. WAV carries sound only.

## What is saved

| Item | Contents |
| --- | --- |
| Historical Exchange take | Unchanged `rail-golf-yard-recording` v1. The earlier local shelf is read-only. Earlier raw files import directly. |
| Timber or Autumn take | `rail-golf-yard-recording` v2 with an exact supported place and geometry authority. |
| Named or voiced journey | `rail-golf-journey-take` v1 wraps the raw recording with a title and the choice heard in the yard. A raw file may lack a known voice. |
| Arrangement | `rail-golf-journey-arrangement` v1 embeds a complete lead, optional original `captureVoice`, current pitched lead `voice`, title and two independent reply slots. |

A slot contains a complete Chamber phrase or explicit silence, an interpretation, an entrance in seconds from 0 through 60 and a one-octave-down switch. Silent slots keep their settings. A mix embeds its sources even when they already appear in another collection. Deleting or renaming the original journey or reply cannot change a saved arrangement. Opening an arrangement imports nothing into the Counterline phrase library. An original unpitched yard choice can be retained as provenance while a pitched interpretation plays in the mix. Historical captures with no known voice stay unknown.

A repeated Collect or raw import of the same physical take keeps its first stored name, build and voice. This also works with the earlier Exchange shelf. An identical setup with different physical evidence is refused. If both storage areas already hold conflicting versions, both remain visible for independent verification or recovery.

Save arrangement creates a snapshot with its own local identifier. Repeated saves or imports with the same title and complete contents reuse the earlier snapshot. A changed setting creates another arrangement even under the same title. A portable file has no authority to replace a local identifier.

## Limits and recovery

- The new IndexedDB database `rail-golf:journeys:v1` holds up to **32 combined leads and arrangements** or **16,000,000 UTF-8 bytes** of compact JSON including its envelope, whichever comes first. The displayed size includes temporary rows. A full collection refuses additions and retains every prior entry.
- The original `rail-golf:exchange-journeys:v1` localStorage key keeps its own eight-take and 1,800,000-character limits. Read-only results sit outside the new budget. Nothing migrates, rewrites or clears that key. Rollback leaves it available to the earlier app. The earlier app cannot read new arrangements.
- A single raw lead has a 1,200,000-byte ceiling. A portable file is capped at 4,000,000 bytes. Each reply passes the existing Chamber source limits. Titles allow up to 64 UTF-16 code units after trimming.
- Each write checks the previously observed snapshot and puts the replacement in one read-write transaction. The app waits for transaction completion. A failed write, stale tab or unavailable database marks new entries as temporary. Stored entries cannot be renamed or removed on that path. Download temporary work before leaving, reopen the collection, then import the file. An unreadable or newer database is left alone.
- These caps describe application data. Browser storage overhead and available device space vary. Browser policies, eviction or clearing site data can still erase local copies. Save files independently. There is no server backup or synchronization.

## Verification boundary

Listing data checks structure and supported identities. It never authorizes playback. Opening a reloaded lead or importing one requires an independent silent Havok run with the authored setup, exact path, contacts, pitch evidence and termination. The build tag is historical provenance. It does not authenticate an author. A physically inconsistent entry that passed structural checks remains downloadable for recovery after refusal.

Every active reply passes the existing physical and acoustic source validators. Historical replies without measured face speeds can retain their recorded voice. They cannot be assigned invented speeds. Opening, saving or importing an arrangement and preparing a new arrangement file use the same full-tail journey admission as playback and WAV. The recovery download can preserve an unverified file without playing it.

## Measured examples

Run `node --test tests/journey-vault.test.mjs`. The three-world test records real Havok examples using Node's `unknown` build tag. Each journey adds the live Concert Marimba choice. Each arrangement uses the title “Bell tower”, preserves that original choice and embeds the same two Bow and Answer replies. These are **UTF-8 bytes**, including JSON envelopes where applicable.

| Place | Raw lead | Journey | Arrangement |
| --- | ---: | ---: | ---: |
| Timber Courtyard | 58,869 | 58,970 | 80,193 |
| Exchange Yard | 165,221 | 165,322 | 186,545 |
| Autumn Court | 158,901 | 159,002 | 180,225 |

The six combined entries used **830,313 bytes** including the snapshot and local IDs. The owner-played Exchange fixture in `docs/places-in-harmony/evidence/exchange-journey.json` is 165,224 bytes. The tests exercise that prior recording, all three new file round trips into an empty database, original versus arranged voices, silent settings, independent sources after removal, admission failures, tampering, duplicates, malformed data, entry and file limits, quota exceptions, stale tabs and an abort after a successful put request. The database tests use `fake-indexeddb` with injected failures. They measure serialized data and behavior under those conditions. Actual browser quota and device performance require separate checks.
