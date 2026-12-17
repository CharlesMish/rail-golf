# Direct shooting in Counterline discovery

Start: `e4f789d06e432dbc21a9b92fe27fa4b62a40fcaf` (draft PR 100, shortlist audition). Branch `claude/direct-aim-controls`.

## What was compared

| | Counterline discovery (before) | Receiving Bow page (SpatialLab) | Counterline with `directAim` |
| --- | --- | --- | --- |
| Aim | Sliders and number fields. Arrow keys only while the canvas has focus. | Drag the scene. Arrows/WASD. | Drag the scene (the same `rangeDrag` sensitivity, mouse and touch). Arrows/WASD, Shift for five detents. |
| Fire | Button, or Space on a focused canvas. Fires on key down. | Hold Space or the orange button, release to fire. Set power or a timed charge. | Hold Space or the Fire button, release to fire. Set power or timed charge (the incumbent `chargeFromHold` curve via `launchCharge`). |
| Origin | Slider | Q/E rail (4 m steps) | Q/E, one 0.5 m detent |
| Power | Slider | Slider | Slider, or `−` / `=` one percent |
| Precision | Ordinary detents | Exact fields | Every drag, key and timed release snaps to the ordinary 0.5° / 0.5 m / 1 % detents and the instrument's window (`counterlineSetup`). The sliders and number fields are unchanged. |

The Counterline shot itself is unchanged: `fire()` still prepares synchronized audio, launches one Havok flight stepped by the audio clock, captures the acoustic recording, and offers Keep and Add phrase to Library. `directAim` only decides when `fire()` is called and with which setup.

## Safety and predictability

- A held shot is cancelled, never fired, on Escape, window blur, a hidden page, pointer cancel or lost pointer capture on the Fire button, any Stop/Retry/world change/restore (they all pass through `stop()`), and if the page has left a firing phase by the time the key is released.
- Space does not auto-repeat a charge; a second key-up cannot fire again.
- Keys typed into inputs, selects and text fields are never taken. A focused button keeps Space and Enter; only V and R pass through.
- The canvas already had `touch-action: none`; touch drag aims, and the page scrolls outside the canvas as before.
- Restoring a setup (Phrase Library return, Keep restore, Starting setup, Original opening) still loads silently. Aiming after a result no longer erases the last path: it stays as a dim reference until the next shot.
- T toggles set power / timed charge when nothing is held.

## Where it is used

- `/lab/counterline-playable/original`: the original seven, unchanged, with direct controls.
- `/lab/counterline-playable/shortlist`: the shortlist six, unchanged, with direct controls.

The existing pages (`/lab/counterline-placement/discover`, `/shortlist`, `/studies`, and every older Counterline page) keep the classic controls, so the effect of the controls can be heard apart from any geometry change.

## Verification

- `tests/direct-aim.test.mjs`: drag mapping and detents, nudges, set and timed release power, key ownership, single fire per hold, cancellation by Escape/blur/hidden page, refusal after a phase change, pointer cancel and other-pointer isolation, no aiming in flight, dispose.
- Headless Chrome (WebGL2, Babylon 9.23) on `/lab/counterline-playable/original`, Descending Resonance: a 60 × 40 px mouse drag moved yaw −1° → 3.5° and elevation 24° → 27°; Right and Shift+Down nudged to 4° / 24.5°; `=` raised power to 57 %. Holding Space showed the meter (`charging-desktop.png`); dispatching a window blur and then releasing fired nothing. A 300 ms hold fired one flight, which ended on first ground contact; Add phrase to Library collected it (A4 → E4 → D4). In timed mode a 1.5 s hold fired at 61 %.
- Nothing was heard. The headless browser has no audio device; after the flight the ensemble reported "Scheduling interrupted", which is the existing audio watchdog reacting to the headless clock, not the controls.
