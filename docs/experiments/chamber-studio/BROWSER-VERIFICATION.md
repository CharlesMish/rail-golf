# Browser verification

Actual cloud Chromium, normal CSS zoom 1. No SwiftShader performance claim: WebGL initialization explicitly reports `WebGL not supported` for both the unchanged exhibition and the new film. No rendered collision/camera/framerate, physical phone, tablet, or subjective listening certification is made.

## Audio and downloads

The actual browser OfflineAudioContext rendered the editable example through the shared acoustic engine: stereo 44,100 Hz, 1,052,888 frames, 23.875011 s including tails. It contains 39 audible attacks, a maximum of nine overlapping attacks in the unchanged 2.4-second window, and 191 total scheduled oscillator/noise sources across the whole arrangement. Left/right peaks were 0.1004631 / 0.0799146; neither channel clipped. One render took 364.2 ms on this environment. See offline-initial.json.

The Export WAV button produced a real downloaded 4,211,596-byte stereo PCM16 file. Its parsed header, duration and SHA-256 are in wav-download.json. The large binary is intentionally not committed; the same example can be rendered through the app.

An initial real-time run exposed a defect: a late UI callback during the final already-scheduled tail caused a needless interruption. The preserved negative receipt is tail-interruption-before-fix.json. The correction keeps the 120 ms guard for unscheduled notes, but lets already-scheduled tails complete. The subsequent browser run scheduled all 39 events exactly at their intended AudioContext targets, with zero late entries, finished at 23.875 s and retired all 191 sources. See clock-after-tail-fix.json. This establishes browser scheduling and cleanup, not hardware speaker timing or audiovisual output latency.

## Editing and memory

Observed in the actual UI: load genuine example; Save composition; reload silently; split a repetition group and move one occurrence while its other entrances stay unchanged; reopen saved original; remove a source from the phrase library; reload with three library phrases while the saved composition and draft retain all four sources and their Exchange blocks; restore the example into the library. Entire-library JSON download and re-import through the paste control both succeeded and retained the saved composition.

Stop cancels playback. A Restore link entered the dedicated discovery route silently, but full physical restoration/firing could not be browser-verified because WebGL failed. The queued request is preserved by the bridge, and headless tests cover validated handoff, failure recovery and fifth-phrase collection without changing a full old Keep shelf.

An iframe-based export wait timed out in the browser controller; the equivalent top-level library download completed successfully. This is retained as a test boundary, not presented as a verified iframe export.

## Viewports and controls

Actual CSS iframe viewports tested at nominal 1280×620, 390×844 and 844×390; this is layout testing, not device emulation. In each, the main application had `overflow-y:auto`, scrollHeight greater than viewport height, and scrollWidth equal to clientWidth. The timeline alone intentionally scrolls horizontally. Exact dimensions (after borders and desktop scrollbars) are in browser-viewports.json.

The portrait library/export controls and landscape transport were reached by keyboard focus and ordinary scrolling at zoom 1. Screenshots: portrait-controls.jpg and landscape-controls.jpg. The latter captured a false idle focus warning during the test fixture's parent-frame interaction; the final UI only emits a focus interruption warning when an audio context is actually open. Real playback remains cancelled on blur.

No browser permissions, WebGL flags or physical rules were changed to obtain these checks.
