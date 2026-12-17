# Musical Placement: optional six-view recorded Film

Foundation: PR #96, `b49daa25a6b3723f19a45b36a4dad8298e3812d8`. Development branch: `research/musical-placement-sextet-20261130`.

The new route opts into a maximum of six views with `maxParts={6}`. Historical callers retain the four-part budget. One through four parts retain the established two-by-two viewports, including empty positions. Five or six parts use three columns by two rows in landscape, or two columns by three rows in portrait. One Babylon engine and one scene own four or six distinct cameras/layer masks; changing back to a quartet releases the additional cameras and world resources. Each camera fits its own panel aspect ratio. All seven original instrument bounds and captured trajectory samples remain in frame in the headless camera checks.

These are independent recorded views, not new Havok simulations. The exact source paths, impacts, tuning sidecars and original pitches remain untouched. Muted parts remain visible. Idle time is retained: a projectile appears only during its recorded flight or a short terminal-impact flash, and a completed world stays available as a quiet view. The new six-world example contains nine complete recorded flights; each part is idle for more than 35% of physical playback. Film consumes the same compiled start/rate clock as audio and WAV.

Caption layout has its own resize observer, independent of successful WebGL initialization. If rendering is unavailable, the error stays explicit while part names, source-world names, launch/idle descriptions and musical captions can still be derived from the actual recorded plan. Upcoming-flight captions say “Launch at” because they identify the recorded physical launch, which can precede an impact-aligned musical entrance. This fallback is not a rendered trajectory.

## A precise presentation correction

The broader six-instrument test exposed a historical binary64 boundary: inverse mapping an exactly scheduled contact could produce a local time approximately `2e-16` seconds before the captured contact. The impact flash was correct, but the sampled contact-step path could select the preceding position. At the **exact derived scheduled impact timestamp only**, Film now uses that impact's original captured timestamp. There is no tolerance, individual-note quantization or history mutation. Immediately preceding/following frames retain their existing inverse-clock mapping. Rates 0.80, 1 and 1.25, historical omitted-rate plans and the owner quartet remain covered.

## Measured resources

`node scripts/musical-placement/film-evidence.mjs docs/experiments/musical-placement/film-evidence.json` reproduces the compact raw report. It uses Babylon NullEngine and genuine saved sources. Its actual renderer switches four → six → four → six → four, then samples both published demonstrations through their complete duration.

| Measurement | Four-panel control | Six-panel control |
| --- | ---: | ---: |
| Engines / scenes | 1 / 1 | 1 / 1 |
| Cameras | 4 | 6 |
| Meshes | 61 | 96 |
| Materials | 40 | 60 |
| Physics bodies / shadow casters / textures | 0 / 0 / 0 | 0 / 0 / 0 |

The control appends two genuine instrument views to the same initial four. Different authored geometry affects mesh count. The separately published four-bar owner interpretation peaks at 37 meshes; the six-world example peaks at 96. Those examples therefore are not a controlled rendering-speed comparison.

In the recorded run, the quartet example sampled 647 headless frames with approximately 0.361 ms mean scene-render CPU work; the sextet sampled 812 with approximately 0.555 ms. Initial build costs were approximately 24.1 and 21.2 ms respectively. These noisy CPU numbers **are not rendered frame-rate, GPU, phone-performance or musical-enjoyment evidence**. Cold/warm control timings vary and remain in the raw report without a claimed speed ratio.

After repeated switching and double disposal: zero scenes, cameras, meshes, materials, textures or transform nodes remain; the scene and engine report disposed. Sources remain byte-identical. The renderer test seam accepts only a code-owned engine object and transfers its cleanup ownership to the viewer; imported compositions cannot supply engines or executable options.

## Verification boundary

The combined historical and new Film suite passes 25 checks. It covers quartet preservation, explicit bounds, landscape/portrait viewport tiling, all-seven camera framing, six independent clocks, exact impact flashes and nearby-frame behavior, immutable sources, layer separation, default refusal of six, repeated camera/world teardown, and audio-clock agreement for every event in the published sextet.

Actual rendered WebGL verification remains unavailable in the current research browser. The director's browser report records HTML/CSS and audio checks separately. Six-view readability on the owner's GPU, fullscreen behavior, real-device performance and listening remain owner checks. No audiovisual exporter or additional physical simulation is introduced.
