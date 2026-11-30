# Musical placement demonstrations

These are separately named, editable interpretations of existing validated physical captures. They create no shots, contacts or trajectory samples. They do not reproduce the owner's latest screenshot: that image supplies interaction evidence, while the last submitted JSON remains the source authority for the quartet.

## After the rain · four-bar placement study

File: `public/counterline-placement/after-the-rain-four-bars.json`.
Identity: `after-the-rain-four-bars-v1`, Score v2, 60 BPM, 4/4.

The musical intention is to establish the Exchange gesture, answer it, repeat it, then make room for the higher answer over a returning low foundation. The owner's long Rain Court gesture remains present as a continuous background thread. All five original source objects, four part settings and tuning objects remain unchanged. Only arrangement entrances/repeat spacing and the distinct demonstration identity change; rates stay at 1×.

| Part / gesture | First musical entrance | Repetition |
| --- | --- | --- |
| Exchange motif | Bar 1, beat 1 | Twice, every two bars |
| Western Reply | Bar 2, beat 1 | Once |
| Owner's seven-impact Rain Court | Bar 1, beat 1 | Once |
| Higher Reply, after Rain Court's complete flight | Bar 4, beat 1 | Once |
| Low Rain Court foundation | Bar 1, beat 1 | Twice, every three bars |

60 BPM gives the long Rain Court capture and later same-part Reply enough physical space without trimming or speeding them up. All 25 musical impacts lie inside the four-bar region. The complete approach is retained before bar one, and natural sound continues beyond bar four. This is a four-bar entrance structure, not a quantization of the internal physical rhythm.

## Six worlds · room to answer

File: `public/counterline-placement/six-part-study.json`.
Identity: `six-worlds-room-to-answer-v1`, Score v2, 90 BPM, 4/4.

Six distinct captures from six worlds form an eight-bar study. Each part has its own physical line, acoustic sidecar, mix, trajectory and idle time. An entrance means its first qualifying captured musical impact; the film retains the approach preceding that moment.

| Part | Musical placement | Intended contribution |
| --- | --- | --- |
| Exchange | Bars 1 and 3 | Returning C–D–A–D–A surface-tuned motif |
| Hairpin | Bar 2 | Irregular answering gesture with a close opening pair |
| Antiphonal Arc | Bar 4 | A longer contrasting crossing gesture |
| Chime Terraces | Bar 6 | Short response containing its actual simultaneous contact pair |
| Descending Resonance | Bar 7 and bar 8, beat 3 | Sparse lower-register E answers |
| Rain Court | Bars 1 and 7 | Low C foundation, with a long empty interval |

Exchange's two-bar repeat at 90 BPM is stored as the exact JavaScript result `8 × 60 / 90` seconds, using the same helper as the editor. No rounded decimal is typed into the fixture. All internal contacts retain their captured timing at 1×. The C/D/E/G/A material gives a common tonal palette, but it does not establish musical enjoyment. The owner should judge whether the quiet gaps and late answers feel purposeful.

The first three contributions draw on genuine owner captures retained in *Room for answers*. Descending's single response is the established captured study from that composition. Chime uses the previously validated centre-climb capture; Rain uses the established western-foundation capture. Exact source IDs, original builds and physical/acoustic hashes are in [demo-evidence.json](demo-evidence.json).

## Workload and negative controls

| Arrangement | Parts | Complete flights | Attacks | Max attacks within 2.4 s | Source nodes scheduled |
| --- | ---: | ---: | ---: | ---: | ---: |
| Four-bar owner-source study | 4 | 7 | 25 | 8 | 117 |
| Six-world study | 6 | 9 | 28 | 7 | 134 |
| Dense Hairpin control, original rate | 4 | 4 | 40 | 36 | 176 |
| Same dense quartet, 1.25× | 4 | 4 | 40 | 38 | Rejected before scheduling |
| Dense Hairpin control, original rate | 6 | 6 | 60 | 49 | Rejected before scheduling |

The six-part study has more total attacks but less peak attack density than the quartet. Both 0.80× and 1.25× sextet comparisons preserve all 28 attacks and still peak at seven overlapping attacks. The common 36-attack budget is unchanged. Lower gain is not used to bypass it. These are plan/resource counts, not listening or measured PCM headroom.

A one-bar Exchange repeat at 90 BPM is a useful failure: its next flight starts before the prior full flight ends. The editor must reject it; no musical convenience justifies clipping that physical record. Changing the reference BPM alone leaves every event exactly unchanged.

Playback includes 3.733333333 s of pre-roll in both examples. Quartet physical playback lasts 19.108333333 s plus the existing 2.4 s tail allowance; sextet lasts 24.608333333 s plus that allowance. Every sextet part is physically idle for at least 35% of the complete playback, with most idle much longer. Idle film panels are intentional rather than discarded source material.

## Reproduction and evidence boundary

Run `node scripts/counterline-placement/demo-evidence.mjs`, then `node --test tests/counterline-placement-demo.test.mjs`.

The script uses the authoritative score compiler/audio planner and musical-coordinate helpers. It checks the original owner JSON SHA256 before doing anything, verifies each source against its stored capture authority and writes only the new fixtures/report. The report rounds only displayed derived Hz/gain to 15 significant digits for Node portability; runtime values, event times, captures and editable compositions remain unrounded.

The tests establish exact regeneration, source/mix/tuning preservation, complete-flight spacing, impact anchoring, independent sextet voices, unquantized internal timings, BPM-only invariance and dense negative admission. Separate integrated browser evidence is required for PCM peaks, actual audio scheduling, visual Film framing, cleanup under WebGL and listening. No claim of a fresh Havok run or musical quality is made here.
