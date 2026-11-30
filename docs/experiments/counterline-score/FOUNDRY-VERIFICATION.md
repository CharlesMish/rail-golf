# Foundry and instrument preservation verification

Baseline: `e722e9950d86e0943daaff033e20366db6d959c1`. Observed integrated HEAD at the start of this independent check: `1e259f08b1d2fe6ea5f29d3143c4af62c56c2b70`. Other lanes were editing the Score interface concurrently, so this is not a claim of a frozen whole-repository snapshot. The physical authority, instrument and validator files listed below were byte-identical to the baseline; the report records their exact hashes.

## Existing actual-Havok regression

`node scripts/foundry/validate.mjs` completed with exit code 0: **16 entries / 75 actual-Havok probes passed**. The existing validator compares exact terminal reason, elapsed time and terminal position, outcome, and specified contact-body relationships against the original manifests. It uses the established fixed-step range harness; no expected results were weakened or regenerated.

| Foundry entry | Passed probes |
|---|---:|
| foundry-template | 1 |
| overpass | 7 |
| crossing-house | 5 |
| bell-loft | 6 |
| return-address | 8 |
| right-angle | 2 |
| open-contacts | 4 |
| ricochet-garden-loop | 6 |
| descending-resonance | 7 |
| descending-resonance-flat | 3 |
| the-carry | 2 |
| the-other-way | 4 |
| soft-landing | 1 |
| chime-terraces | 7 |
| chime-fan | 6 |
| chime-garden | 6 |

This is actual Havok running with Babylon NullEngine. It establishes existing physical regression results, not rendered performance, visual correctness, device frame rate or musical enjoyment. The new Score timing and rate interpretations never participate in this physics run.

Runtime: Node `v24.22.3`, Babylon core `9.23.0`, Havok `1.3.14`. The installed `HavokPhysics.wasm` SHA-256 is `026917766f534c156286f07975850978dabf17c42e742bbfaaebbcb2215e4e11`. Package and lock inputs have no diff from the baseline.

## Seven instrument/probe admissions

The authoritative `validateInstrument` and `validateInstrumentProbes` functions were applied to every existing instrument JSON and its supplied probe JSON. **Seven instruments / 73 probe cases pass schema and ordinary-control-detent validation**. All 14 instrument/probe files are byte-identical to the baseline. These 73 cases were not rerun as new instrument physics sweeps in this lane; prior physical evidence remains in the preserved source reports. The separate 75-probe Foundry run above is a new actual-Havok regression run.

| Instrument | Cases | Family probes | Negative probes |
|---|---:|---:|---:|
| descending-resonance | 7 | 5 | 2 |
| chime-terraces | 7 | 5 | 2 |
| exchange | 9 | 7 | 2 |
| hairpin-fable-v1 | 19 | 14 | 5 |
| antiphonal-arc-v1 | 9 | 7 | 2 |
| rain-court-v1 | 9 | 5 | 4 |
| reply-benches-v1 | 13 | 10 | 3 |

Reproduce schema/probe admission from the repository root:

```js
import {readFile} from 'node:fs/promises';
import {validateInstrument} from './lib/instrument-foundry.js';
import {validateInstrumentProbes} from './scripts/instrument-foundry/validate.mjs';
const directories = ['descending-resonance', 'chime-terraces',
  'exhibition/exchange', 'exhibition/hairpin-fable-v1',
  'exhibition/antiphonal-arc-v1', 'studies/rain-court-v1', 'reply-benches-v1'];
for (const directory of directories) {
  const root = `worlds/instruments/${directory}/`;
  const instrument = validateInstrument(JSON.parse(await readFile(root + 'instrument.json', 'utf8')));
  const probes = validateInstrumentProbes(instrument, JSON.parse(await readFile(root + 'probes.json', 'utf8')));
  console.log(instrument.preset.id, probes.cases.length);
}
```

Run this code with `node --input-type=module`. The full instrument audition command `node scripts/instrument-foundry/validate.mjs instrument.json --probes probes.json --output report.json` also executes each supplied setup and ordinary neighbors in Havok; that broader sweep was not necessary for unchanged instrument geometry in this arrangement-only commission.

## Byte preservation receipt

Each SHA-256 below is over the original on-disk bytes. Every entry independently equals `git show e722e9950d86e0943daaff033e20366db6d959c1:<path>`. The entire `worlds/foundry` and `worlds/instruments` trees also have no Git diff from that baseline.

| Physical/validator authority | SHA-256 |
|---|---|
| `lib/rail-golf-v02.js` | `10a661ecf7231869991825d23094ab26f3d46e26ce4391959827c7200f428f92` |
| `lib/worldcraft-model.js` | `49adfdd7511abfbbeba78323d113e12c47c9209ad72c6b33d8216ac337bc103d` |
| `lib/worldcraft-runtime.js` | `de7fcc629b648a3b9df1ab7ebece4f437eab424dab5f524af0a884b54acd98f2` |
| `lib/worldcraft-scene.js` | `4eee65c5fcffb5ae110c855be1870f5c8d40b092325a68999997fb60fe3d93a5` |
| `lib/worldcraft-resonance.js` | `df997b0795d85f97df361edc137912dda140224f5bc6f7951c9b4f4f5d0a2c9d` |
| `lib/counterline-recording.js` | `2c435e0004ac76b78f2aacde6b867acae8035ff2733d62774b4749df53bd535f` |
| `lib/worldcraft-range.js` | `dc0770257d481549444a5d04db029e842eedeb6b6c3e606af17bf1ea718c6829` |
| `lib/worldcraft-foundry.js` | `e5921341c065bdff3f29ff01046e7a048966fb65be93bd70603df3d793e663e1` |
| `lib/instrument-foundry.js` | `54e46195d84d82e37435b80419847c9e5331cf1a133816bd19100dc9345913ea` |
| `lib/instrument-exhibition.js` | `6ffbb370ae60cc3c51481625849bcfd6dd70ed3890562ba73ee50e60cb24ed7d` |
| `lib/musical-intent-instruments.js` | `ff53584c3703c1f0249ae0402fc7efc3e9192473961f4ba9f547623e279977ee` |
| `scripts/foundry/validate.mjs` | `3621688dfdc999cbdf3cbbcdd3310db895f09953c7b9c28b8cac9ce3e4ff798c` |
| `scripts/instrument-foundry/validate.mjs` | `f17f70a75356058cf4e4f6cb3668edb50e88c41d22bdc1fbcbd6f76c22adbae4` |
| `scripts/range/run.mjs` | `33a4c3ce60f4952734f224e663cb8247960f283172d1e12a208c11769e7d94c8` |

| Instrument file | SHA-256 |
|---|---|
| `worlds/instruments/descending-resonance/instrument.json` | `19e3760c2900b52a2044f6a296326fba97e44e6bec0ff14f3d6ed15b59bbd923` |
| `worlds/instruments/descending-resonance/probes.json` | `11f8399af0e56c86ed3d973459b3e48d313f0bca18952a727bff21b8f00e53b3` |
| `worlds/instruments/chime-terraces/instrument.json` | `5fc8e09f0232fa4787a853f1fc0854635dd13806c31651be8150da1a7fe744a1` |
| `worlds/instruments/chime-terraces/probes.json` | `dd4f9f0c9edea89fac1d83041397b671cd27f3dd19edb83236286c8e05527e79` |
| `worlds/instruments/exhibition/exchange/instrument.json` | `dde55e0db19af9844664b6b3b8f29e2e1da7743ee882a635f7eb6c9e158cc4fb` |
| `worlds/instruments/exhibition/exchange/probes.json` | `eaea9cf4efd7975ab0e7b8302179ee74dd55bd686f0a1e4cd47247f5f86f6863` |
| `worlds/instruments/exhibition/hairpin-fable-v1/instrument.json` | `de676687df6375a0dac8de413ec34180a27ef230b91cbfdb20d71317702b4355` |
| `worlds/instruments/exhibition/hairpin-fable-v1/probes.json` | `f8896921b622238464156ae0d8b11777df66f1d3fc64c815b5afbaed21565f14` |
| `worlds/instruments/exhibition/antiphonal-arc-v1/instrument.json` | `65b5a447711b72ef995c97bb05bc78155f1398027c8744661cb576982a6b0e4b` |
| `worlds/instruments/exhibition/antiphonal-arc-v1/probes.json` | `8c9b5a7a4c5164b31522b07d716f63f6ac70333efd223572f11afe95e06e4812` |
| `worlds/instruments/studies/rain-court-v1/instrument.json` | `4b83bbe86ba689049a1e056f38d9837c359ea144f67355a0f0bc75159ee2a69b` |
| `worlds/instruments/studies/rain-court-v1/probes.json` | `9daf26cbf3c9a108e96badca22c8baa169522d741110ec423c246beb1c7c4ffd` |
| `worlds/instruments/reply-benches-v1/instrument.json` | `cad8fd914a0aa9b34247247615df65bf3e9b471694c742138048e395db70a465` |
| `worlds/instruments/reply-benches-v1/probes.json` | `239753419817c6963a9a37c9450406a8803cae670cb8f96ef8775a7afe9919c2` |

## Concise raw result

```json
{"foundry":{"ok":true,"entries":16,"actualHavokProbes":75,"passed":[{"id":"foundry-template","shots":["opening"]},{"id":"overpass","shots":["upper-carry","lower-return","beyond-deck","short","ceiling","ceiling-lip","high-bypass"]},{"id":"crossing-house","shots":["opening","over-screen","across-court","second-visit-sensitive","short-miss"]},{"id":"bell-loft","shots":["opening","opening-charge-up","lob","slam","stock-aim","door-shut"]},{"id":"return-address","shots":["opening","serve","reply","edge-catch","yaw-neighbour","unturned-reply","short-lob","centre-seam"]},{"id":"right-angle","shots":["opening","both-faces"]},{"id":"open-contacts","shots":["opening","two-note","rattle","lob"]},{"id":"ricochet-garden-loop","shots":["return","loop","plates","flank","mouth","bank-turned"]},{"id":"descending-resonance","shots":["opening","descent","west-descent","skip-to-crown","west-crown","wall-and-ramp","four"]},{"id":"descending-resonance-flat","shots":["opening","wall-and-row","four"]},{"id":"the-carry","shots":["opening","ramp-down-the-clearing"]},{"id":"the-other-way","shots":["opening","left","right","carry"]},{"id":"soft-landing","shots":["opening"]},{"id":"chime-terraces","shots":["opening","centre-climb","centre-drop","west-climb","east-climb","east-walk","near-miss"]},{"id":"chime-fan","shots":["opening","west","west-long","centre","east","shoulder"]},{"id":"chime-garden","shots":["centre","left","right","near-miss","left-reverse","right-leak"]}]},"instrumentSchemas":{"ok":true,"instruments":7,"probeCases":73,"allInstrumentAndProbeBytesEqualBaseline":true},"authorityBytesEqualBaseline":true}
```
