# Exchange Yard, loading ramp — numerical appendix

**Spoilers.** Exact setups for the lines named in the report. The owner guide has none of these.

Actual Havok at 120 Hz, layout `playgrounds-exchange-yard-v4`, from `evidence.json` (`cases`). Neighbours are ±0.5° of aim or elevation and ±1 % of power. The window is every half-degree within 3° and every percent within 5 % on the same rail: the share of those setups that still do the named thing.

| Line | Notebook entry | Station | Position | Aim | Elevation | Power | Seconds | Neighbours | Window | Other rails | Structures in order |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---|---|
| opening | Ring the far wall | Forecourt | Centre | 0° | 12° | 80 % | 4.96 | 6/6 | 88.8 % | keeps / keeps | loading-ramp → far-retaining-wall |
| ramp-first | Up the ramp | Forecourt | Centre | 0° | 20° | 60 % | 8.87 | 6/6 | 87.0 % | keeps / keeps | loading-ramp → far-retaining-wall → freight-dock → loading-ramp |
| bring-one-home | Bring one home | Forecourt | Centre | -0.5° | 15° | 74 % | 6.82 | 6/6 | 28.3 % | keeps / keeps | loading-ramp → far-retaining-wall → loading-ramp |
| canopy-send | Canopy send | Forecourt | Centre | 45° | 20° | 55 % | 3.61 | 6/6 | 79.6 % | keeps / changes | maintenance-canopy → station-hall → east-abutment → station-hall |
| roof-to-roof | Roof to roof | Forecourt | Centre | 47° | 15° | 70 % | 5.24 | 6/6 | 29.4 % | keeps / changes | maintenance-canopy → station-roof → east-retaining-wall |
| roof-to-roof-freight | Roof to roof | Freight | Centre | -40° | 35° | 40 % | 7.00 | 6/6 | 49.9 % | changes / changes | station-roof → viaduct-deck → maintenance-canopy |
| grand-tour | Grand tour | Forecourt | Left | 6° | 12.5° | 74 % | 10.12 | 6/6 | 25.3 % | keeps / changes | loading-ramp → far-retaining-wall → station-platform → viaduct-deck → maintenance-canopy |
| freight-ramp | Up the ramp | Freight | Centre | -20° | 75° | 27 % | 8.13 | 6/6 | 96.4 % | changes / keeps | loading-ramp → viaduct-deck → loading-ramp |
| miss-short | (none: a miss) | Forecourt | Centre | 0° | 10° | 50 % | 1.04 | 6/6 | — | keeps / keeps | street only |
| miss-wide-low | (none: a miss) | Forecourt | Centre | 12° | 6° | 82 % | 0.93 | 6/6 | — | keeps / keeps | street only |
| miss-over-everything | (none: a miss) | Forecourt | Centre | 0° | 45° | 95 % | 3.83 | 6/6 | — | keeps / keeps | street only |

The opening line is the setup the ramp yard starts on. A line usually satisfies more than one notebook entry: the home-coming example also goes up the ramp and rings the wall.

## Earlier named lines that change

Replayed in the canopy yard and the ramp yard (`history`). The other 24 of 28 are physically identical.

| Line | Setup | Canopy yard | Ramp yard |
|---|---|---|---|
| v1 underpass-delivery | Forecourt, 0°, 15°, 85 % | freight-dock · 1.88 s | loading-ramp → far-retaining-wall → viaduct-deck · 5.23 s |
| v1 viaduct-top | Forecourt, 0°, 45°, 40 % | viaduct-deck · 3.87 s | viaduct-deck → loading-ramp → freight-dock · 14.43 s |
| v2 freight platform-hall | Freight, -60°, 5°, 15 % | station-platform → station-hall → station-platform · 3.01 s | station-platform → station-hall → station-platform → loading-ramp · 3.99 s |
| v2 freight short-ground | Freight, 0°, 5°, 15 % | street only · 1.01 s | loading-ramp · 1.66 s |

## Reproduce

```
node scripts/exchange-yard/play-measure.mjs --output docs/experiments/exchange-yard/evidence.json   # about ten minutes
node scripts/exchange-yard/play-measure.mjs --quick                                                  # coarse grids, under a minute
node scripts/exchange-yard/camera-audit.mjs --output docs/experiments/exchange-yard/camera.json
node --test tests/exchange-yard-ramp.test.mjs
```

`sourceSha` in the evidence is the parent commit the measurement ran on; `sourceFiles` holds SHA-256 hashes of the measured sources.
