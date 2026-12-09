# Direct aim: refinements and the audio-watchdog report

Branch `claude/direct-aim-refinements`, stacked on `claude/span-and-hall`. Everything from PR 104 is kept: drag to aim, exact sliders and number fields, key nudges, set power and timed charge, silent restoration and every cancellation rule. Classic pages are unchanged.

## What changed (direct-aim pages only)

- **Previous path beside the next shot.** When you fire again, the last path stays on screen, faint and warm-coloured, while the new one is drawn. Retry, a world change and every restore clear it. `open-span-floor-v1-two-shots.png` shows a lob and the next, stronger shot together.
- **A longer aim guide in Overview.** 14 m instead of 4 m, so aiming from above shows where the shot is pointing. The launch view keeps the short guide.
- **Phones.** A short hint ("Drag to aim · hold Fire, release to shoot") replaces the long keyboard hint, and the Fire button spans the stage width (`phone-stage.png`).

These are presentation only. No setup, capture or scheduling path changed.

## The "Scheduling interrupted" report

After the previous session's browser run the ensemble said *Scheduling interrupted. The ensemble stopped instead of drifting.* This is the ensemble's watchdog: if more than 120 ms pass between two of its scheduling calls, it stops rather than play late notes.

What was measured in headless Chrome (software WebGL, no GPU, no audio device):

| | Result |
| --- | --- |
| Idle frame interval at 1280 × 800 | median 33 ms, 90th percentile 50 ms |
| …at 800 × 500 | median 17 ms |
| Four consecutive shots at 1280 × 800 | first shot interrupted (four long tasks, up to 80 ms); the next three completed |
| Four consecutive shots at 800 × 500 | none interrupted, no long tasks |
| First shot after a fresh load, 1280 × 800, six loads each | direct-aim page 3 of 6 interrupted; classic page 4 of 6 interrupted |

So the interruption follows the cost of software rendering, appears on the classic page as often as on the direct-aim page, and disappears when the canvas is smaller. It is a limitation of the headless test machine, not something the new controls cause.

One fix was tried and withdrawn: compiling the projectile and trail before the first shot. It did not change the headless interruption rate, so it was not kept.

What this cannot rule out: a slow phone whose first frames are as expensive as software rendering here could hit the same watchdog on its first shot. That would be a real player-facing problem, and it should be checked on a real device. The watchdog was not weakened.
