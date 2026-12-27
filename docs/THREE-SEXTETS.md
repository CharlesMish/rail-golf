# Three sextets

Open **Sound → Arrange three sextets** from any yard, or visit `/counterline/sextets` from Counterline or Journeys. Use `?piece=night` to start with the Exchange canon.

## Listen and rearrange

**A Change of Air** brings the mill in under the Exchange clock and leaves Autumn's bronze chime at the end. The entrances follow the original film, rounded to milliseconds. The browser uses the game's compressed stems and its own mix, so the original offline master and this preset sound slightly different.

**Night Service** plays the same six Exchange shots three times. Passing Freight opens on the left, Roof Reply answers on the right with a bronze ensemble, and the centre answers on wood with the clock. To hear the two calls together, try bringing the second entrance earlier. To hear three copies of precisely the same mix, choose Original ensemble and the same train, clock, levels and pan in every part.

- Choose a numbered row to edit its yard. Drag the start handle or enter a time in seconds. Edits pause the preview at its playhead. Move the playhead or return to the start, then press Play.
- A new Exchange part takes the first unused train among overlapping parts or starts without a train. Explicit choices always win. The overlap message is a listening hint.
- Each part has its own level, pan and scene balance. Station adjusts gear, clock and nearby carriage sounds. Train level also affects the whistle. Mill adjusts the wheel, beams, pegs and runout. Wind & chimes adjusts the court ambience and percussion. Gameplay mute and physical forecasts are separate.
- Solo and listening volume only affect monitoring. Mute affects playback and export. The last part's time is reserved even if muted.
- Save downloads a three-part JSON file. Open reads that format only. Save before switching pieces. Existing Journey and gameplay files still open in their original editors.
- Export WAV produces 48 kHz stereo PCM. Export Film uses the same buffer and a separate 1080 × 1350 canvas at 30 fps. MP4 needs browser support for AVC and AAC. Otherwise the exporter tries WebM with VP9 or VP8 and Opus. No microphone, screen capture or upload is involved.

## Content and replay

This editor arranges the three recorded Sound menu performances. It does not assemble arbitrary groups of six player saves. Each instance has an independent start and mixer, including exact unison. The file contains no media, arbitrary URLs, replay evidence or simulation inputs.

- The three WebP backdrops are prints from the Journeys renderer with a camera fitted to all six paths in each yard. Their JSON companions are display-only projections of the original sampled tracks. They preserve time, screen coordinates, hidden segments and strike locations. The Autumn print includes the two seconds of breeze before the shots.
- The existing scene cue sheet and MP3 sprite index supply the stems. The two additional Exchange prints use the Station Hours study's original six lines and voice engine, mixed without station or train layers. In original line order, bronze uses muted bronze, open bronze, muted bronze, rosewood, rosewood and open bronze. Wood uses rosewood, rosewood, damped marimba, damped marimba, marimba and damped marimba. Both files include their own leading silence.
- A bounded offline render keeps the stereo channels together under peak limiting. Only the final buffer and decoded source files are reused. The editor and Journeys share the encoder. Neither editor changes the other's recording or storage limits.

Run `node --test tests/three-sextets.test.mjs` to check the cue sheets, all 27 yard orders, repeated entrances, file validation and camera prints.
