# Open Span, Far Floor · Ricochet Hall

Branch `claude/span-and-hall`, stacked on `claude/curved-receiver`. Nothing existing is changed: Open Span, Cloister, Rain Garden, Rain Step, the original seven and the shortlist keep their files and pages. Both instruments are in the unchanged Foundry v1 format and play on `/lab/counterline-playable`.

## How they were measured

Three kinds of evidence, each with explicit thresholds: a note is audible at voiced gain ≥ 0.05, and onsets within 80 ms are one beat.

1. **Replay** — the unchanged validator: a centre and its eight ordinary neighbours (origin ±0.5 m, aim ±0.5°, power ±1 %).
2. **Broad sweep** — `scripts/playable-instruments/survey.mjs --grid broad`: 47,175 shots per instrument over origin, yaw ±45°, elevation 10–80°, power 20–100 %. Sampled setups, not the odds that a person finds something.
3. **The player's neighbourhood** — new `--grid local`: every whole degree of yaw and elevation within ±6°, power within ±0.08 in 2 % steps and origin within ±1 m of a setup (7,605 shots). It also reports, per piece:
   - **first / any**: how often the piece is the first note, and how often it sounds at all;
   - its gains (10th, 50th and 90th percentile), so dynamic range shows;
   - **nearest first**: the fewest steps from the anchor to a shot that starts on that piece;
   - **neighbour contrast**: of one-step changes where something sounds, how many keep the phrase, give a *different sounding* phrase (a meaningful change), or fall to silence.

A straight-ahead map (yaw fixed, elevation × power) was also drawn for Open Span: it shows its three distances as separate diagonal bands with silent ground between them.

Short, isolated contributions are still legitimate: a single loud note scores zero relationships and can be exactly what a composition needs.

## Open Span, Far Floor (successor)

`worlds/instruments/playable/open-span-floor-v1`. Open Span's three pieces and its original opening are unchanged (tested). One addition: a floor at z = 36 m that leans back toward the far bank (metal G).

The hypothesis from the last session was that a floor leaning back toward the bank would let the far landing continue. Floors at 36, 37 and 38 m were compared straight ahead; 36 m kept the continuations and gave the shortest bank–floor rallies (2.3 beats on average, against 3.1 at 38 m). The clearest new phrase is not a rally: the floor sends the ball from the bank all the way back to the near ramp.

**Validator** (`evidence/open-span-floor-v1.json`):

| Probe | Centre | Neighbours |
| --- | --- | --- |
| Starting setup: bank, floor, back to the near ramp | A4 1.77 s (0.82), G4 2.12 s (0.52), C4 4.76 s (0.40) | 8/8 |
| Ramp alone (lower and flatter than Open Span's) | C4 | 8/8 |
| Open Span's skip, now answered by the floor | C4 0.49, A4 2.61, G4 2.92 s | 7/8 |
| Plate alone, by lob | E4 1.77 s | 8/8 |
| Bank alone, harder and higher | A4 | 7/8 |
| Bank, then floor | A4, G4 | 8/8 |
| Floor first, into the bank and back | G4, A4, G4 | 7/8 |
| Floor, bank, floor, plate, floor, bank | G A G E G A | 7/8 |
| Gap between ramp and plate; wide miss; high carry | silent | 8/8 each |

**What it costs.** Open Span's own probe file run on the successor (`evidence/open-span-floor-v1-with-open-span-probes.json`): its short shot (ramp alone) now continues onto the floor (5/8), and its low hard drive at the bank now lands on the floor first. Ramp-alone and bank-alone notes still exist, at other settings. Long bank–floor rallies of two pitches happen (6 or more beats in about 4 % of straight-ahead shots).

**Comparison** (`evidence/survey-*`):

| | Open Span | Far Floor |
| --- | --- | --- |
| Broad: relationship / return | 0.4 % / 0.08 % | 1.8 % / 0.55 % |
| Broad: different-sounding neighbour change | 5.9 % | 13.8 % |
| Same neighbourhood (the successor's opening): audible | 66 % | 68 % |
| …relationships | 1.9 % | 34.9 % |
| …returns | 0.5 % | 4.1 % |
| …different-sounding neighbour change | 7 % | 25 % |
| …pitches per sounding shot | 1.03 | 1.71 |

The far floor does **not** make the plate or the bank easier to hit first: broadly they stay about 1 % and 1.5 % of shots, as in Open Span. What it changes is what happens after a far landing. A player who finds the bank now hears more, and small changes now change the phrase instead of just moving the silence.

## Ricochet Hall (new)

`worlds/instruments/playable/ricochet-hall-v1`. Two lines of timber and metal walls converge as they run away from the tee (half-width 7 m to 3.5 m over 36 m). Six walls, alternating material, a different pitch each. Nothing leans and nothing is lifted: it is a horizontal instrument for hard, low drives, where Rain Garden is for lobs and Cloister for courts.

Because the walls converge, each bounce steepens the ball's sideways angle, so the zigzag tightens as it travels. Where you stand and which way you aim decide which wall it meets first.

**Validator** (`evidence/ricochet-hall-v1.json`):

| Probe | Centre | Neighbours |
| --- | --- | --- |
| Starting setup, a drive to the left | C4 0.23, G4 0.77, A4 1.16 s (0.74, 0.72, 0.80) | 8/8 |
| The same to the right | D4 0.23, E4 0.77, C4 1.16 s | 8/8 |
| A soft shot meets the first wall | C4 | 8/8 |
| From the west end, four walls, faster and faster | C4 0.12, G4 0.63, E4 1.02, C4 1.38 s | 3/8 |
| From the west end, across and back | C4, D4, C4 | 1/8 |
| Straight down the middle; over the walls | silent | 8/8 each |

The three-wall drive is broad: 41 % of detent combinations within ±3° and ±0.05 power of the opening play exactly that phrase. The longer ricochets come from grazing the near end of a wall and are fragile; they are listed as discoveries, not as reliable phrases.

**Survey.** Broad: 15 % audible, 3.4 % relationships (Rain Step 2.1 %, Cloister 8.6 %), 17 % different-sounding neighbour changes. Around the opening: everything sounds, 95 % of shots play two or more walls, 2.5 pitches per shot, and 22.5 % of one-step changes give a different phrase.

**Candid limits.** It is mirror-symmetric, like Cloister, though the symmetry is across the hall, not court by court. Close to the opening almost every shot starts on the same wall, so the first note is fixed until you move the origin or swing to the other side. The four-wall phrases are hard to keep.

## Studies not shipped

- **Chains of bows** (four layouts: a far bow with two side bows facing in, out, or angled): at most 0.6 % relationships. A convex surface scatters, so a second convex surface rarely receives. The bow needs flat receivers, as in Answering Bow.
- **A vertical tower of tilted plates** (eight layouts, four levels, 3–4 m apart, ±50–65° tilt): three or more distinct plates in under 0.5 % of lobs. Plates do not pass a ball down, which confirms the earlier Glass Shelves finding in the vertical.
- **A parallel hall** (six layouts): mostly one wall; at most three bounces, at full power. Converging the walls (Ricochet Hall) produced the four- and five-wall ricochets the parallel hall never did.
- **Open Span gap fillers** (moving the ramp forward, re-tilting the plate, a second floor): each changed straight-ahead silence by a few points or overlapped. Not worth the extra difference from Open Span.

## Looking and listening

Rendered in headless Chrome at 900 × 560 and 390 × 844 (`screenshots/`). Firing the openings in the browser produced the validator's notes. Nothing was heard: the machine has no audio device.

## Retain or reject

- **Open Span, Far Floor:** audition beside Open Span. Keep it if a far landing that comes home is worth losing Open Span's clean short single.
- **Ricochet Hall:** retain for owner play. It is the most different-feeling of the new instruments: fast, low, and about where you stand.
