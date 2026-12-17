# Counterline: Score & Timing — director handoff

The useful step here is to make the constraints visible where the musical decision happens. A phrase block now shows pitch contour and its complete recorded flight; placement previews distinguish the last note from landing. Exact fitting removes arithmetic without removing the physical relationship. This is an arrangement study, not a DAW or a redesign of the instruments.

## Authority and preservation

- Start: PR95 final handoff `e722e9950d86e0943daaff033e20366db6d959c1`.
- Owner-played ancestor: `e54fc3378a9d54e7e3e93706b372e25a5e400097`.
- New branch: `research/counterline-score-20261129`.
- Route: `/lab/counterline-score`; discovery: `/lab/counterline-score/discover`.
- Production main verified unchanged at `4a2be20984da4e50d7f87f37e59d7d61ff384e2c`.

Published runtime SHA, draft PR and pinned preview are recorded in the publication addendum below. No production merge/deployment is authorized or performed. PR95 and its preview remain preserved.

All seven instruments, their probe documents and physical authority files are unchanged. Your submitted After the rain is preserved byte-for-byte at `public/counterline-score/after-the-rain-owner-original.json`. The separate comparison `after-the-rain-owner-fit-v1` moves one entrance to the exact preceding-flight boundary; sources, tuning, mix and all other placements remain unchanged. Both public documents retain Intent v1 compatibility. The new audition imports them additively.

## What changed

- Direct pointer movement, conflict ghosts, keyboard/touch-sized nudge controls, exact numerical editing and explicit Apply/Discard.
- Candidate-aware Fit after previous flight and Find next fitting gap. The proposed rate, part, anchor and repeats participate in fitting. Invalid moves do not displace other performances.
- Shared 30–240 BPM reference grid, bars/beats in 4/4 or seconds, beat subdivisions, optional snapping, zoom and horizontal navigation. BPM never silently retimes clips. Negative approach pre-roll is distinct from musical zero.
- Pitch contours and an optional read-only impact table show actual tuning/transposition. Silent contacts remain distinguishable. All lanes share an absolute pitch range; range may expand to include the current score, never normalize each clip independently.
- Reversible 0.80–1.25× per-phrase playback. Internal impact and captured-path times scale uniformly; pitches and natural synthesis decays do not. Repeated entrance spacing stays in composition seconds and is explicitly validated.
- Visit-local Undo/Redo, each stack bounded to 16 snapshots and 16 MB. Phrase Library operations remain separate. A new bounded Score store preserves historical keys and imports. Four parts, 128 performances, 120 seconds, 24 phrases and the existing 36-attack budget remain unchanged.

Score v1 is an explicitly versioned musical interpretation, with original-source copies kept independently valid. Audio uses the existing scheduler/synthesis; Film samples the original capture at the derived local time. No scaled trajectory is exported as a fresh physical shot. Old solo, Counterline, Chamber and Musical Intent remain recoverable. The new discovery route adds only a code-owned return destination to the existing collection bridge.

## Evidence and limits

The owner's exact regression independently reproduces an 11.350 s legal impact entrance and 11.250 s conflict. Browser testing confirms preview, fit, commit, undo, redo, free drag, rejected drag, keyboard movement, candidate-aware rate fitting and silent persistence. See [owner evidence](OWNER-EVIDENCE.md), [numerical appendix](OWNER-TIMING-TECHNICAL.md) and [browser/audio verification](BROWSER-VERIFICATION.md).

Actual browser audio preserves 25 attacks and has zero clipped samples in measured 1.25× and 0.80× cases. The 0.80× live scheduler completes all 25 attacks at exact scheduling targets, 117 nodes finish, and no active nodes remain. This does not establish musical enjoyment or output-device latency.

The independent review exercises 96 ordinary placement combinations, multiple rates, pitch/mute/transposition, source conflicts, persistence and changed attack density. Its findings led to explicit fixes for stale previews and pending settings. [Independent review](INDEPENDENT-REVIEW.md), [model contract](MODEL-CONTRACT.md), [audio contract](AUDIO-CONTRACT.md), [Film](FILM.md), [Foundry verification](FOUNDRY-VERIFICATION.md).

Prepared placement previews use cached source metadata; the reproducible Node benchmark is approximately 0.009 ms median and 0.034 ms p95 for this owner score. This is CPU-only evidence, not browser frame-rate evidence. Full source validation remains at commit/import boundaries. Pointer previews perform no Havok work.

The cloud browser cannot initialize WebGL. Rendered Film, GPU performance, physical-phone touch behavior and owner listening remain unverified. CSS portrait/landscape controls were inspected. No new video exporter is claimed. Four-panel resource limits are retained; the film's panel constant and derived-instance interface provide a natural future boundary, but six/nine parts need measured audio/render admission work first.

## Director recommendation

Prioritize the visible flight boundary, pitch contour and exact fitting together. They help a musical idea lead to a concrete arrangement decision while retaining the original physical source. Rate deserves this bounded audition, with original 1× always available; it should earn its place through listening rather than becoming the default way to regularize every discovery.

Keep free-time composition first-class. The strongest next owner question is whether this view helps you hear a missing answer and return to an instrument to discover it. If editing becomes faster but feels disconnected from the recorded movement, reduce controls before adding more. Do not expand part counts or add note-level editing from this session's numerical evidence.

Start with the [spoiler-free owner guide](OWNER-GUIDE.md).


## Publication checkpoint

- Draft PR: https://github.com/CharlesMish/rail-golf/pull/96
- Pinned playable preview: https://52b8b1a6-rail-golf.charlesmish.workers.dev/lab/counterline-score
- Pinned runtime source: `b061cd1fe4273e3148c193dce85f8e182ebe3bcc`.
- Local runtime equivalent: `710f38cc2cc3fb5bda77e73c0287ecb587858186`; complete shared tree `b084843b929223e62102625c9908d843682d242c`.
- The final PR head adds report portability and handoff documentation; it does not change the playable application relative to that pinned runtime. The PR body records the exact final HEAD.

The pinned page was opened at build `b061cd1fe4`. The owner arrangement loaded, exact fit returned 11.350 seconds, Apply placed the launch at 10.275, and explicit Play/Stop worked. Discovery listed all seven original/study instruments and returned to the new Phrase Library route. Film and live 3D again reported unsupported WebGL in this research browser. [Rendered score screenshot](score-view.jpg).

Workers Build succeeded. The initial hosted CI run passed 849/850 tests: its sole failure compared a newly generated acoustic report byte-for-byte across Node 22 and Node 24. A derived gain differed by one binary64 rounding step (`0.15839369125275798` versus `0.158393691252758`). Captured source bytes, historical pitches, runtime audio and flight timing were unchanged. The follow-up makes only the report's derived acoustic display precision explicit; exact original-source and comparison checks remain intact. The final local suite passes 851/851, and focused owner evidence passes 7/7 under both Node versions. Independent review found no new blocker. Final CI status is recorded in the PR body.
