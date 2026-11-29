# Performance Film — recorded quartet

The film presents up to four independent captured performances. It does not fire four projectiles. All five original Exhibition instruments remain physically unchanged.

Source authority: PR #93 handoff `9179453a28abe92d1cd20bd3e0483fe88effa5ae`; lane branch `research/chamber-film-20261128`, forked directly from that SHA. The owner's three histories remain the captured `e5a984d25d` performances; no Antiphonal Arc re-simulation supplies a replacement path.

## What is implemented

- One Babylon engine, one scene and four independent cameras/viewports, with layer masks separating the four source environments. Each pane uses its source's saved world, launch and projectile radius.
- Display boxes use the existing catalogue dimensions and `worldcraftPose`; exact transformed corners are compared with `worldcraftBox` for every solid in all five instruments. No Havok initialization, body, physics step or scoring event occurs.
- The renderer reads the audio scheduler's elapsed clock. It does not accumulate frame delta time. A repeated instance restarts its actual captured path; staggered entrances and gaps show a resting instrument.
- Fixed orthographic framing includes the authored instrument and captured flight, with a margin. A growing sample trail helps follow the projectile at quadrant scale. No future path is drawn.
- Every recorded musical impact has its own indexed, timestamped flash; the display does not filter through qualified sport redirects. Hairpin's 25 ms opening double is retained as two events, even though two flashes can overlap visually.
- A muted part stays visible and is labeled muted. Muting the music does not rewrite its physical history. Film controls are silent; expanding the view never starts audio.
- Unavailable WebGL produces an explicit local message. Unsupported target/moving-target worlds produce a per-pane message rather than silently omitting the target. Their recorded audio remains available.
- Initialization, plan edits, resizing, animation-render failure and context loss all release the film's renderer/observer/animation request locally. Film failure does not call the audio engine or disable composition editing. A lost graphics context requires reloading to initialize a new film; it does not secretly resume later.

## Interpolation and limits

Historical Worldcraft paths are normally sampled every 25 ms (40 Hz), while physical simulation runs at 120 Hz. Film cannot recover the missing physical frames. It uses linear interpolation only when the bracket contains no recorded collision boundary. Around contact boundaries it steps between the two captured sphere centers instead of rounding off a rebound. Surface contact positions are never substituted for projectile-center samples.

This introduces a small visible step around some impacts. It is intentional disclosure of historical resolution, not a claim of exact continuous physical motion. Missing or non-monotonic sample timestamps disable that pane's trajectory instead of fabricating timing. A terminal musical contact receives its brief flash after physical flight ends; the ball then remains at the last captured sample during that flash.

The pane changes environments if a later phrase on the same part comes from another world. Same-part physical overlaps are rejected by the composition model. Acoustic tails can continue during rests; the film does not extend the physical trajectory to fill them.

## Evidence

`node --test tests/chamber-film.test.mjs` passes nine focused checks: free-flight interpolation versus contact stepping; malformed timestamp rejection; explicit unsupported-target handling; stagger/repeat/idle boundaries; a 25 ms two-impact case and terminal flash; all five instrument/path frusta at aspect ratios 0.75, 1.1, 1.6 and 2.2; visible-box correspondence; repeated four-world disposal; and immutable original records after replay queries.

The owner's actual imported ensemble was also passed directly through the path reader and replay queries: Exchange 149 samples / 3.6916666667 s; Hairpin 257 / 6.3833333333 s; Arc 170 / 4.2083333333 s. Each retained a maximum 25 ms sample gap and byte-identical source afterward. At Hairpin's second opening impact plus 1 ms, the film returns two distinct flashes: G4 at 0.7916666667 s and E4 at 0.8166666667 s. This checks that specific captured double, separately from the synthetic boundary fixture in the unit suite.

`node scripts/chamber/measure-film.mjs` uses previously measured public Havok fixtures, not a new simulation. See `film-measure.json` for the raw resource and CPU construction results. Each instrument was built/disposed 12 times; a quartet was then constructed and disposed together.

| Instrument | Display meshes | Materials | Triangles | Line segments | Warm build mean |
| --- | ---: | ---: | ---: | ---: | ---: |
| Exchange | 10 | 10 | 660 | 113 | 3.36 ms |
| Hairpin | 17 | 10 | 744 | 87 | 2.15 ms |
| Antiphonal Arc | 17 | 10 | 744 | 65 | 2.27 ms |
| Descending Resonance | 17 | 10 | 744 | 76 | 2.04 ms |
| Chime Terraces | 26 | 10 | 852 | 162 | 2.73 ms |

Exchange + Hairpin + Arc + Descending allocate 61 display meshes and 40 materials, with zero physics bodies, shadow casters or textures. Disposal returns meshes, materials and textures to zero. The first Exchange build took 21.82 ms; warm means are not substituted for startup cost. The canvas is capped at 1.5 device-pixel ratio and a 1600-pixel maximum dimension.

These are NullEngine allocation/construction checks. They do not measure GPU draw calls, visible frame rate, browser memory or phone/tablet performance. Render CPU statistics are exposed through the component callback for a supported browser, but no rendered performance result is claimed here.

The director's browser could not initialize WebGL even in the original Exhibition (`WebGL not supported`). Therefore camera-frustum tests are mathematical evidence only. Actual quartet appearance, panel-scale readability, composited rendering and fullscreen behavior still require owner-side WebGL inspection. TypeScript passes; repository lint has zero errors and the five existing unrelated warnings.

## Video export decision

No unverified video-export button is shipped. The first practical future experiment is a short fixed-resolution composite canvas with audio from the shared offline composition render, not a microphone recording and not a second live performance. A deterministic encoder path would render film at `frameIndex / fps`, retain the complete audio tail and encode the same zero-origin PCM used by WAV export. Replaying these timestamps is already deterministic at the data level.

`canvas.captureStream()` plus MediaRecorder is a possible real-time fallback, but dropped rendered frames and background throttling would make it inappropriate to advertise deterministic export. Browser codec support, muxing accuracy, frame delivery, actual pixels and resource cost remain unverified. WebCodecs/offline encoding would need a separate bounded browser test and a muxer decision; neither is required to preserve the useful in-app recorded quartet.

## Owner check

Play the editable example and watch the independent entrances. Listen through a rest: a note tail may continue while its instrument is idle. Repeat a phrase and check that its own physical path restarts. Mute one part and confirm that its physical history remains visible. On a supported WebGL device, check whether the overhead Arc journey and Hairpin's compact opening contacts are understandable at normal size and with **Expand film**. Report visual ambiguity separately from the musical arrangement.
