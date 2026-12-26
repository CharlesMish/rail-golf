# The gate wind

In Autumn Court or Autumn Resonance, open **Wind** before aiming. Pick one of six pushes or choose **New wind** for a different diagonal. **Apply wind** preserves the current setup. **Set gate shot** applies the chosen wind and sets up a repeatable launch from Stone path. Fire when ready. The wind locks while charging and in flight.

For comparison, start with **Off** and **Set gate shot**. Fire, choose **Next shot**, then open **Wind**, select **SE** and **Apply wind**. The aim stays at centre rail, yaw +14.2°, elevation 28.9°, power 59%. The three reference flights below were measured in Havok.

| Push | Time | Resonance notes | 120 Hz path points including launch |
| --- | ---: | ---: | ---: |
| Off | 8.82 s | 5 | 1,059 |
| E | 6.64 s | 3 | 798 |
| SE | 11.36 s | 10 | 1,364 |

Use the direction the ball is pushed **toward**. North is the direction through the gate. The compass describes the court. The small arrow beside Wind and the across/along numbers use the launcher's heading. Values are peak acceleration in m/s². The force tapers near ground level, the gate and the upper and lateral edges of the approach. Stone path and Maple walk start in the exposed area. Inner crossing and Gallery ridge begin sheltered. A ball flying back out through the gate can pick up wind again.

## Saving and playing again

- An ordinary visit starts calm. **Next shot** keeps the chosen wind. Recall and **Restore line** recover the recorded wind. Reset returns to calm. A line kept before this change always restores still air.
- **Kept lines → Download** saves a starting setup with a trace. **Load aim & wind** reads only validated starting controls from an Autumn Court V3 line. It never drives the ball from the saved trace. Fire again to simulate it. This also works when moving from a preview to another origin.
- **Play as music** and **Back to yard** carry an explicit wind setup across the two views. For a repeatable link, append `?wind=southeast&line=gate` to either route. Links carry starting controls only. They never launch the ball.
- Resonance can collect a complete pitched take or download it as a Journey. Reopening a saved take or importing a Journey file runs the same simulation and checks the full path, contacts, notes and outcome. A changed forecast or mixer setting cannot alter the take. A verified take can be the lead or a reply in Film.
- The earlier Three Eaves study has a separate import path in Journeys. The gate profile, original court, solver rate, producing build, drift, path and strikes must match. The study's audio choices are left out.

## Replay contract

Calm court snapshots still contain just the layout. A windy snapshot also records `windProfile` and `wind`. Both ends of a kept shot must agree. The six accelerations and spatial envelope in `lib/autumn-wind.js` are fixed for `gate-apron-v1`. Change the profile ID for a different field and keep the old solver available.

Exchange v1 and calm Autumn and Timber v2 recordings retain their existing identities. Windy Autumn takes are v3 with the profile and preset in their IDs. The vault stores them and arrangements containing them under the separate `weather-v3` key in the same atomic transaction as the previous two keys. Limits apply to the combined collection. A reply's start time belongs to its arrangement, outside the shot's simulation clock.

Run `node --test tests/apron-wind.test.mjs` for shelf, import, full-flight, Film, timing, mixed-world and stale-write checks.
