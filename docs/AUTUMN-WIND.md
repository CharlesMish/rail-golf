# The gate wind

Autumn Court and Autumn Resonance open on **Stone path** with **Wind → Each shot**. Aim once, fire and choose **Next shot**. The new wind changes both direction and strength. The same aim can put the ball on a different roof. Your first automatic wind is medium, on one of four diagonals. The next one draws from the other three diagonals and the other two strengths.

- **Fixed** pins the displayed push. You can also choose any of six directions and three strengths to lock a particular combination.
- **Off** removes the force. The sound menu still controls the wind and chimes independently.
- **New wind** lets you skip a forecast before firing. **Apply wind** keeps your aim. **Set gate shot** restores the opening shot with your choice of wind.
- The arrow beside Wind turns with your aim. The bars show light, medium or strong. The centre compass needle in the menu points in court coordinates. You can see both the sideways and forward push at the current aim.

For comparison, start with **Off** and **Set gate shot**. Fire, choose **Next shot**, then open **Wind**, select **SE** and **Medium** and **Apply wind**. The aim stays at centre rail, yaw +14.2°, elevation 28.9°, power 59%. The three reference flights below were measured in Havok.

| Push | Time | Resonance notes | 120 Hz path points including launch |
| --- | ---: | ---: | ---: |
| Off | 8.82 s | 5 | 1,059 |
| E | 6.64 s | 3 | 798 |
| SE | 11.36 s | 10 | 1,364 |

Use the direction the ball is pushed **toward**. North is the direction through the gate. The compass describes the court. The small arrow beside Wind and the across/along numbers use the launcher's heading. Values are peak acceleration in m/s². The force tapers near ground level, the gate and the upper and lateral edges of the approach. Stone path and Maple walk start in the exposed area. Inner crossing and Gallery ridge begin sheltered. A ball flying back out through the gate can pick up wind again.

## Saving and playing again

- The wind locks when you charge. Only firing advances **Each shot**. While the result is on screen you still see the wind that produced it. Cancelling, aiming, switching stations or resetting before launch gives no new draw. With session storage available, a reload in the same tab also remembers your choice and whether you fired.
- Recall, **Restore line** and **Load aim & wind** pin the shot's own wind or calm. Select **Each shot** again to resume automatic changes. Pre-wind lines always restore still air.
- **Kept lines → Download** saves a starting setup with a trace. **Load aim & wind** reads only validated starting controls from an Autumn Court V3 line. It never drives the ball from the saved trace. Fire again to simulate it. This also works when moving from a preview to another origin.
- **Play as music** and **Back to yard** carry your exact setup and mode across the two views. Explicit links take precedence over the tab setting. For a repeatable link, append `?wind=southeast&line=gate` to either route. Links carry starting controls only. They never launch the ball.
- Resonance can collect a complete pitched take or download it as a Journey. Reopening a saved take or importing a Journey file runs the same simulation and checks the full path, contacts, notes and outcome. A changed forecast or mixer setting cannot alter the take. A verified take can be the lead or a reply in Film.
- The earlier Three Eaves study has a separate import path in Journeys. The gate profile, original court, solver rate, producing build, drift, path and strikes must match. The study's audio choices are left out.

## Replay contract

Calm court snapshots still contain just the layout. A windy snapshot also records `windProfile` and `wind`. Both ends of a kept shot must agree. The six accelerations and spatial envelope in `lib/autumn-wind.js` are fixed for `gate-apron-v1`. Medium retains the original field exactly. Light uses `gate-apron-light-v1` at 0.6 times the original acceleration. Strong uses `gate-apron-strong-v1` at twice that acceleration. Only the launcher chooses a forecast. No randomness, turn state or storage enters the solver or a saved take.

Exchange v1 and calm Autumn and Timber v2 recordings retain their existing identities. Windy Autumn takes are v3 with the profile and preset in their IDs. The vault stores them and arrangements containing them under the separate `weather-v3` key in the same atomic transaction as the previous two keys. Limits apply to the combined collection. A reply's start time belongs to its arrangement, outside the shot's simulation clock.

Run `node --test tests/apron-wind.test.mjs tests/autumn-forecast.test.mjs` for shelf, import, full-flight, Film, timing, mixed-world and stale-write checks.
