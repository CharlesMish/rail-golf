# Reply Benches — controlled short contributions

Recommendation: admit as a small experimental instrument for owner audition.
Its useful addition is a compact, readable choice of **note order and return**:
a timber punctuation, a metal-to-timber answer, a timber-to-metal return, or a
return to the same metal surface. It does not need a new geometry or audio feature.
This recommendation is about a physically verified opportunity, not demonstrated
musical enjoyment or a ranking above the original instruments.

## Owner invitation

Two timber walls stand behind low metal benches. Choose a side, or find the open
lane between them. A direct knock can be a complete contribution; a returning
bounce may find a second voice. Aim, carriage position and power are yours.

Start by firing the opening and watching which surface answers which. Make a
small elevation or power change. Try moving the carriage to face the other bay.
Keep a phrase that leaves an interesting space, then take it into another
instrument as accompaniment. A single note is a complete contribution.

The numerical recipes are deliberately separate, in [TECHNICAL.md](TECHNICAL.md)
and the [probe file](../../../../worlds/instruments/reply-benches-v1/probes.json).

## Scope and authority

- Branch: `research/intent-short-20261129`.
- Starting authority: `1605088c9d13642a78e2d2fd6851e74391ae188c`.
- Instrument/harness source checkpoint: `8543c34ef6d3698a32fe38cc8d4a9e6b4bd6a7f5`.
- New physical identity: `reply-benches-v1`; no historical layout is overwritten.
- New files only; all five original instruments and all engine/audio code remain
  unchanged. This lane does not register the instrument or publish a preview.
- `sourceBuild` declares the unchanged engine foundation. Captured line snapshots
  identify the actual instrument/harness checkpoint above.

The four pieces are existing validated boxes: two voiced timber banks and two
low, horizontal metal plates. Render and collision geometry use the same stock
builder. There are no touching authored solids or faceted seams. The benches
float at their declared height with the existing height guides; they are not
claimed to have decorative supports or a hidden curved collider.

## What actual Havok established

The authoritative author validator accepts the instrument and thirteen probes,
including their ordinary neighboring controls. Representative single timber,
timber-to-metal return, and repeated-metal figures preserve piece order in all
eight neighbors. The single metal-edge knock has seven valid neighbors; lowering
its elevation one detent leaves the allowed controls and is explicitly rejected.

The outward two-note answer is less stable: increasing power one ordinary detent
adds a further metal/timber return. Preserve that boundary as a useful caution
when asking for exactly two notes. A central gap, a shortfall and a high overshoot
remain genuine silent outcomes. High arcs are intentionally not this instrument's
strength.

The wall-only control retains the direct timber note, loses the second note of
the timber-to-metal return, and is silent for the representative repeated figure.
Thus the receiving plates create a short physical relationship, rather than
adding decorative contacts to an already complete route.

Descending Resonance already supplies an equally stable single-note reference.
Its unchanged sparse opening and all eight neighbors remain one note here. Reply
Benches' rationale is the small, inspectable two-surface relationship and the
ability to reverse the order or revisit one surface, not a claim that the
existing repertoire cannot produce short material.

A deliberately broad 144-setting grid per layout gave 58 sounding candidate
shots (40 singles, 12 doubles, 6 triples) and 48 sounding wall-only shots (all
single). The candidate still had 86 silent settings. These samples include the
empty middle lane and high/short misses; they are **not** estimates of player
frequency, discoverability or musical quality. No contact-count objective was
used to choose the layout.

## Physical and acoustic memory

Four representative full physical records are byte-identical across fresh
construction, reset, visiting/firing every original instrument, and deliberate
restoration. This is bounded evidence for these cases, not a promise of universal
Havok construction-history independence.

Six complete source captures in `recordings/` retain original trajectories,
contact events, pitches and timestamps, plus the measured acoustic sidecar.
They round-trip through `validateCounterlineRecording` without mutation and are
suitable sources for the director's tuning/alignment demonstration. They are
individual physical performances, not fabricated ensembles.

The existing face-speed interpretation and H tuned timber-bank voice are used.
The spaced returning figure has three musical impacts but only two qualified
sport redirects. The front-edge metal knock has one musical impact and zero
sport redirects. Neither is suppressed or inflated to fit sport recognition.
The six captured examples use at most three attacks within the existing
2.4-second overlap window. This is comfortably bounded source material; a final
composition still needs its own full-arrangement density and loudness check.

## Cost, cleanup and verification boundaries

| Runtime-only measure | Reply Benches | Walls-only control |
| --- | ---: | ---: |
| Static bodies ready | 6 | 4 |
| Dynamic bodies during flight | 1 | 1 |
| Ready meshes (including height guides) | 8 | 4 |
| Ready materials | 9 | 7 |
| Registered shadow casters, including tee | 5 | 3 |
| Textures | 0 | 0 |

The captured run built these runtimes in 6.70 ms and 2.48 ms respectively;
subsequent candidate fresh builds were 1.64–2.12 ms and candidate reloads
1.10–1.32 ms. These noisy NullEngine CPU observations include no GPU rendering.
Every fire/reset returns to the prior resource counts; disposal removes all
bodies, meshes, materials and registered casters. Eleven harness lifetimes cover
repeated shots and switches. Heap/GPU memory, draw calls, rendered frame timing,
shadow quality, sound and phone performance were not measured.

No rendered WebGL or listening claim is made. The authored Overview orbit and
ordinary launch framing need owner inspection, particularly whether the low
metal receivers are visually legible. The two bays are spatial alternatives;
they are not an architectural world with a hidden larger route.

Reproduction:

```sh
node scripts/musical-intent/short-measure.mjs
node scripts/instrument-foundry/validate.mjs worlds/instruments/reply-benches-v1/instrument.json --probes worlds/instruments/reply-benches-v1/probes.json --output /tmp/reply-validation.json
```

`validation.json` is the authoritative probe receipt. `evidence.json` adds
callback normals/velocities, wall-only controls, the survey, complete source
hashes, historical construction comparisons and lifecycle counts. The director
runs the combined candidate's build and full regression suite. This lane passed
34 focused Foundry/Counterline tests and TypeScript. Lint passed with five
inherited warnings and no errors; no changed file was warned about.

## Owner questions that can change the recommendation

Can you intentionally keep a short answer without feeling forced to reproduce
a technical recipe? Does having a returning surface make the new per-surface
tuning easier to understand? Is the front-edge knock a useful punctuation, or
merely an unappealing abrupt stop? If this feels like an impoverished Exchange,
retain it as a diagnostic teaching study rather than permanent repertoire.
