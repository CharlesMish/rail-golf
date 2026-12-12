# Exchange Yard discoveries

[Architectural study](../../experiments/exchange-yard/REPORT.md) · [Public observer](../../../lib/open-yard.js) · [Havok tests with setups](../../../tests/open-yard.test.mjs)

The opening already connects the ramp and far wall. The new invitations give players a reason to try another direction, change height or turn the yard around from Freight. They use the same v4 solids, rail transforms, restitution, camera, end rules and layout ID. The canopy fallback and lab continue to use their earlier configurations.

| New invitation | Evidence from one completed line |
| --- | --- |
| Through the arch | The entire ball clears one of the three gaps for the full depth of the viaduct, travelling in either direction without touching a solid in the passage. |
| Return ticket | A clear outbound passage from Forecourt precedes a qualified far-wall rebound and a later qualified bounce on top of the deck. A strike underneath or against its front face misses the relationship. |
| Freight transfer | From Freight, a qualified rebound off the station hall or west gallery precedes a qualified ramp rebound. Another feature can intervene. |

The six earlier notebook entries keep their IDs. A roof touch is still a touch even if the ball barely turns. Ordered contacts must occur at different times. Grand tour now distinguishes five landmarks, so the deck, piers and parapets together count as one railway. These changes leave earlier credits in place. An interruption, invalid shot or safety timeout earns no new entry.

## How it is measured

The observer reads the previous completed 120 Hz step at the start of the next one. It uses the actual sphere radius and the visible viaduct's bounds, requiring clearance of both entrance and exit even for the trailing edge of the sphere. Contact, a changed gap or a retreat invalidates the attempt. Checking both ends of each step within the same opening is conservative near its corners. A successful transit is recorded once per direction. The coarser saved trail cannot establish a crossing.

RUN uses the existing tracker. Only a confirmed redirect can arm it. It excludes the approach, contact steps, the free-flight waiting interval, slow movement and the terminal segment. One distance snapshot and at most two crossing observations fit the existing evidence list. The summary counts distinct tracker-confirmed features. Neither raw callbacks nor notebook entries receive points. A clean passage with no rebound can be discovered, kept and worth zero points.

## Scripted evidence

Run `node --test tests/open-yard.test.mjs`. The seven tests use the shared Havok session with Babylon's NullEngine.

- All nine entries were attained. Each of 14 examples also held its intended relationship at all six ordinary neighbours across yaw, elevation and power. These are local robustness checks. They do not estimate how often players find a line.
- Full paths, observed impacts, previous evidence, completion reasons and contact records matched the unchanged ramp configuration at every sampled step for five controls, including both stations and a shot leaving the yard.
- A shot that brushed a pier and still reached the ramp and far wall earned no clear passage. A return against the deck edge missed Return ticket despite the same three qualified features as a successful return. All three openings, the reverse direction and both Freight banks have positive examples.
- An independent step integral matched the opening's eligible distance of about 76.4 m. The opening produced two qualified redirects. A real stop after the first redirect earned no discovery. The Keep round trip passed the earlier validator, and Recall restored the launch setup without firing.
