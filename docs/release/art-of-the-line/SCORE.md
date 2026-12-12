# Reading a line

**Explore** leaves the shot and notebook at the centre. **Score** puts an accumulating total and the latest recognized move over the same flight. Keep works at zero. The score belongs to one launch. There is no score target, multiplier, leaderboard, persistent best or comparison between yards.

## A gap, a departure and a journey

The [Open Lines notebook](../open-lines/YARD.md) can recognize a roof touch. An arcade rebound requires a clean departure. For example, a measured journey between two roofs collected its notebook tick but earned no two-roof bonus because one impact was too shallow. Another shot qualified on both roofs. The notebook is still useful to a player hunting for passages or gentle touches.

**Timber** retains `placeholder-v5`. Short captions rename outcomes for display. The original [qualification gates](../../line-recognition-v2.md), single skip, ordered banks, saw-to-mill transfer, horizontal mill reversal and broad versus strict stack sequence retain their earlier values. The top-face sequence supersedes the broader three-stack award.

**Exchange** uses `exchange-arcade-v1` only in the ramp yard. All previous Keep and notebook keys and data contracts stay in place. Scoring reads the fixed-step evidence of the active flight or its new result. Recall sets up another attempt. A saved trace, an audible impact and a notebook tick cannot supply a missing departure or passage.

A clean underpass earns **150 once**, whichever direction comes first. The existing observer requires the whole ball to clear the full depth of a single opening without clipping it. The gap pays more than a single rebound and does not start RUN or add Variety. Going back through the opening can complete a route.

The shot also earns **one route bonus**. The strongest completed relationship wins. A later, stronger route replaces the earlier bonus. Equal values keep the first. Each listed rebound requires a tracker-confirmed departure. Other surfaces can intervene.

| Route | Points | What qualifies |
| --- | ---: | --- |
| Canopy send | 250 | Rebound from the maintenance canopy, then the deck, station hall, station roof or platform. |
| Freight transfer | 300 | From Freight, rebound from the hall or west gallery, then the loading ramp. |
| Roof to roof | 350 | Rebound from two distinct roof bodies, including the canopy. |
| Return ticket | 400 | From Forecourt, pass cleanly under the crossing, rebound from the far wall and land a downward arrival with an upward departure on top of the deck. |
| Round trip | 400 | From Forecourt, pass cleanly under the crossing, rebound from the far wall and make a second clean passage back under the crossing. |

The common score remains 100 per distinct qualified feature. RUN adds 25 per 20 m of eligible free travel, capped at 250. Its existing tracker starts only after recognition and omits contact steps, the contact recovery interval and slow movement. Variety adds 50 per extra distinct eligible claim, capped at 200. Exchange counts only departures for these two bonuses. This deliberately keeps the gap and route from increasing the score twice. Timber retains its [established claim counting](../../line-feel-run.md).

## What actual shots earned

These are selected examples from Babylon's NullEngine with Havok at 120 Hz. They test the scale and meaning of the scores. They do not estimate how often players make each shot.

| Yard and line | Flight, s | Open Lines | Score | Why |
| --- | ---: | ---: | ---: | --- |
| Timber, direct carry over the inactive landing disk | 4.67 | 0 | 0 | No rebound |
| Timber, high lob | 7.29 | 0 | 0 | No airtime award |
| Timber, wall and roof stall | 13.01 | 250 | 250 | 1,075 raw callbacks, two departures and just 2.5 m of eligible travel |
| Timber, A to B | 2.82 | 850 | 850 | Two departures and an ordered pair |
| Timber, three tread tops | 6.04 | 1,125 | 1,125 | Stronger traversal paid once |
| Exchange, short miss | 1.04 | 0 | 0 | No completed passage |
| Exchange, clean passage from Freight | 1.45 | 0 | 150 | No rebound and no RUN |
| Exchange, pier brush then ramp and far wall | 4.95 | 350 | 350 | No gap credit |
| Exchange, opening line | 4.96 | 325 | 475 | A clean passage plus the same two departures |
| Exchange, glancing roof journey | 5.24 | 350 | 350 | One roof failed the turn gate |
| Exchange, two qualifying roofs | 7.00 | 475 | 825 | Both roofs yielded clean departures |
| Exchange, Freight transfer | 2.93 | 425 | 725 | A short connection across the loading court |
| Exchange, return under the bridge | 6.82 | 350 | 900 | Two passages but only one gap award, plus Round trip |
| Exchange, deck edge | 5.23 | 475 | 625 | A clean passage and three rebounds without the deck-top bonus |
| Exchange, upper deck return | 7.55 | 550 | 1,100 | Same three features plus Return ticket and longer eligible travel |
| Exchange, five landmarks | 10.13 | 850 | 1,400 | Five departures, a gap and Return ticket. The Grand tour tick adds nothing. |

Run `node --test tests/line-arcade.test.mjs` to repeat the [physical checks](../../../tests/line-arcade.test.mjs). They compare both accounting paths without changing a stored receipt, reject invalid examples, and verify running totals against completed receipts. Interrupting Exchange clears the tentative score. Notebook completion and storage remain independent of the mode. The owner playtest should judge whether the balance feels right.

## Using and checking the display

Use **Explore** or **Score** at the top of either open yard, before a shot or on its result. **Line score** opens the full breakdown after a completed line, including in Explore. The caption shows the most recent award in flight and the largest individual award at the end. A caption can give way to a later move quickly. The total includes all awards, RUN and Variety.

The only new saved value is `rail-golf:line-display:v1`. Neither visiting a yard nor taking a shot writes that key. Choosing a display writes `explore` or `score` for that origin. A missing value defaults to Explore. An unreadable or unknown preference stays untouched and a failed save leaves the choice active for the visit. A second tab cannot change the display mid-flight. Changing the choice leaves past receipts, notebook ticks and kept lines untouched.

With a production preview running, use `RAIL_URL=http://localhost:3035 CHROMIUM_PATH=/path/to/chromium LAYOUTS=1 node scripts/release/line-arcade.mjs` to exercise the controls, record live totals, inspect the final score and Keep using [scripted Chromium](../../../scripts/release/line-arcade.mjs). Omitting `LAYOUTS` skips the extra viewport sweep. This uses a fresh browser session, software WebGL and emulated touch. It cannot judge motion feel or performance on a phone.
