# Counterline at dusk

Open `/counterline`, choose **Chime Terraces** and try **Overview**. The copper-coloured wooden boards and blue metal plates give you a way to anticipate timbre as you aim. Under **Fine aim & starting positions**, choose **Classic dart** for your next shot. Return to **Sphere** at any time between shots. That choice lasts for the current visit. To revisit the old presentation, use `/counterline?look=classic`.

| Previous presentation | New presentation |
| --- | --- |
| ![Chime Terraces, classic launcher and clearing](evidence/chime-previous.webp) | ![Chime Terraces at dusk with the new carriage](../../public/start/counterline.webp) |

Both are actual 905 × 585 Babylon canvas captures at the same opening. The new view is the source for the music card. [See the same instrument from above](evidence/chime-terraces.webp).

## Boundaries

The finish applies only to public instrument discovery. The earlier lab routes keep their existing scenery. Three small procedural maps dress the existing surfaces, with flat base colours on prisms that lack UVs. The hills, firs and mill lights share the old backdrop mesh beyond the fence. The machine uses the yard equipment and its charge indicator. The visible shell follows the same physical sphere for either choice. These visual changes leave camera calculations, audio admission, instrument definitions, Film, capture formats and persistence alone.

## Verification

Run `node --test tests/counterline-finish.test.mjs tests/worldcraft-presentation.test.mjs`. All six tests passed. Each of 20 instrument openings ran in Havok with the old look, the new sphere and the dart on the new stage. Across each set, all 7,769 fixed-step positions and velocities, the complete event histories including 45 resonance events, terminal records and static body counts matched. The tests also check shadow removal, texture disposal, scenery bounds and geometry budgets.

| Discovery backdrop and launcher | Previous | New |
| --- | ---: | ---: |
| Meshes including hidden parts | 12 | 11 |
| Materials | 9 | 11 |
| Triangles | 4,302 | 7,538 |
| Shadow casters | 5 | 3 |
| Additional RGBA texture base levels | 0 | 640 KiB |

These Babylon scene counts exclude the physical instrument and in-flight shell. The floor uses 256 × 512 pixels, the other two maps 128 × 128 each. The texture figure excludes mipmaps, driver overhead and the unchanged shadow map.

Local Chromium with SwiftShader ran a production build based on `5f35df14275885e10c44f1ef30125fb137205b30` plus this presentation. Desktop checks covered instrument changes, launch views and Overview. A 390 × 812 emulated touch screen at device pixel ratio 3 completed a Descending Resonance opening with both the sphere and the old presentation, recording G4, E4, C4 and offering collection.

Real-time playback was unreliable under concurrent software rendering. The existing timing guards stopped other attempts on both the new and historical views, including dart attempts. One additional 1080 × 680 Chromium page crashed under load. The cause of that crash remains unconfirmed. Keep the 12-tick limit and check consecutive sphere and dart shots with live sound on physical hardware before promotion. Scripted tests cannot establish listening quality or device performance.
