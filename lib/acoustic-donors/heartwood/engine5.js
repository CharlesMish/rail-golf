// Pass 5 note engine. The pass 4 engine in synth.js is untouched and still drives
// the "Pass 4 originals" and any sound file saved before pass 5.
//
// What changed, briefly:
//  * Up to twelve beam modes, kept by frequency rather than by a fixed count, so low
//    notes are no longer empty above 1–3 kHz.
//  * Brightness comes from the contact spectrum at each partial's real frequency
//    (strike.js). Harder hits shorten the contact and open the upper modes.
//  * The strike adds a click and a short contact noise, controlled by Impact.
//  * Register-dependent decay for every voice, including Original.
//  * The resonator trades energy only with the fundamental; the bar's upper modes are
//    left alone. Its 3rd and 5th tube resonances are driven by the strike.
import {solveBar, BAR_PRESETS, modeAt} from './bar-model.js';
import {contactTime, contactFilter, seedFor} from './strike.js';

export const MODE_LIMIT = 12;
export const FOLD_DECAY = .045;
const QUIET = 10 ** (-72 / 20);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const profiles = [BAR_PRESETS.shallow, BAR_PRESETS.waist, BAR_PRESETS.offset];
const models = new Map();

// 48 elements keep the twelfth mode within about 0.04% of the analytic free-free
// ratio (24 elements drift by about 0.45%, roughly 8 cents).
export function fullModel(profile) {
  const p = clamp(Math.round(profile * 100) / 100, 0, 1);
  if (!models.has(p)) {
    const i = p < .5 ? 0 : 1, t = p < .5 ? p * 2 : (p - .5) * 2;
    const shape = profiles[i].map((a, j) => mix(a, profiles[i + 1][j], t));
    models.set(p, solveBar(shape, {elements: 48, modeCount: MODE_LIMIT}));
  }
  return models.get(p);
}

const FREE_FREE = [1, 2.756, 5.404, 8.933, 13.344, 18.638, 24.81, 31.87, 39.81, 48.63, 58.33, 68.92];
const TUNED = [1, 4, 10, 17.5, 27];
const WOOD_NOISE = {level: .42, fc: 1300, q: .85, decay: [.0022, .0068]};
const METAL_NOISE = {level: .2, fc: 4200, q: 1.3, decay: [.0012, .0035]};
export const VOICES5 = Object.freeze({
  original: {levels: [1, .75, .5, .35, .25], times: [1.1, .53, .30, .19, .13], click: .55, noise: WOOD_NOISE},
  metal:    {ratios: FREE_FREE, levels: [1, .5, .36, .26, .18], times: [2.8, 2, 1.35, .95, .60], click: .32, noise: METAL_NOISE},
  bronze:   {ratios: [1, 2.43, 4.92, 7.15, 10.8], levels: [1, .62, .42, .3, .2], times: [2.3, 1.7, 1.15, .7, .45], click: .32, noise: METAL_NOISE},
  digital:  {ratios: [1, 2, 3, 4.15, 6.3], levels: [1, .55, .38, .25, .16], times: [1.3, .75, .42, .22, .13], click: .22, noise: {level: .12, fc: 2600, q: 1, decay: [.0012, .003]}},
  wood:     {ratios: [1, 4, 9.8, 17, 25], levels: [1, .7, .45, .3, .2], times: [.95, .32, .15, .09, .06], click: .5, noise: {level: .4, fc: 1100, q: .8, decay: [.0025, .0085]}},
});

export function voiceFor(s) {
  return s.voice === 'original' ? (s.metal ? VOICES5.metal : VOICES5.original) : VOICES5[s.voice] ?? VOICES5.wood;
}

// Average signed displacement across the mallet head (same as pass 4).
export function contactAt(mode, position, softness) {
  const radius = .008 + .085 * softness ** 2, weights = [1, 4, 6, 4, 1];
  let displacement = 0, total = 0;
  for (let i = 0; i < weights.length; i++) {
    const x = position + (i - 2) * radius / 2;
    if (x < 0 || x > 1) continue;
    displacement += weights[i] * modeAt(mode, x);
    total += weights[i];
  }
  return Math.abs(displacement / total);
}

function authoredRatios(s, beam) {
  const voice = voiceFor(s), beamRatio = i => beam.frequencies[i] / beam.frequencies[0];
  const head = voice.ratios ? voice.ratios.slice(0, 5)
    : TUNED.map((target, i) => i === 0 ? 1 : mix(beamRatio(i), target, .76));
  // Above the five tuned modes, keep the beam's own spacing.
  return beam.frequencies.map((_, i) => i < 5 ? head[i]
    : voice.ratios?.[i] ?? head[4] * beamRatio(i) / beamRatio(4));
}

export function designedModes5(s, midi, sr = 44100) {
  const beam = fullModel(s.profile), ref = fullModel(0), voice = voiceFor(s);
  const pitch = 440 * 2 ** ((midi - 69) / 12);
  const root = pitch * (s.preserve ? 1 : beam.frequencies[0] / ref.frequencies[0]);
  const ratios = authoredRatios(s, beam), contact = contactTime(s.soft, s.velocity);
  const rootFilter = contactFilter(root, contact);
  const register = 2 ** ((60 - midi) / 48), damping = 1.38 - s.damping * .9;
  const presence = 10 ** ((s.richness - .5) * .9);
  const ceiling = Math.min(sr * .43, 16000), result = [];
  for (let i = 0; i < ratios.length; i++) {
    const frequency = mix(root * ratios[i], root * beam.frequencies[i] / beam.frequencies[0], s.shape);
    if (frequency >= ceiling) break;
    const level = i < 5 ? voice.levels[i] : voice.levels[4] * .78 ** (i - 4);
    const time = i < 5 ? voice.times[i] : voice.times[4] * (ratios[4] / ratios[i]) ** .9;
    const local = Math.abs(modeAt(beam.modes[i], s.position));
    const touch = contactAt(beam.modes[i], s.position, s.soft);
    // Coupling 0 keeps a voiced floor so a node never silences a mode completely;
    // coupling 1 follows the beam, with 30% fundamental support as in pass 4.
    const spatial = i === 0 ? mix(1, .30 + .70 * touch, s.coupling) : mix(.22 + .78 * local, touch, s.coupling);
    const weight = level * spatial * (i === 0 ? 1 : presence) * contactFilter(frequency, contact) / rootFilter;
    const decay = time * damping * register * 2 ** ((s.tail - .5) * 2 * Math.min(i, 6) / 4);
    if (i > 0 && weight < 2e-4) continue;
    result.push({frequency, weight, decay, mode: i});
  }
  return result;
}

export function notePlan5(s, midi, sr = 44100) {
  const modes = designedModes5(s, midi, sr), voice = voiceFor(s), original = s.voice === 'original';
  const root = modes[0]?.frequency ?? 0, contact = contactTime(s.soft, s.velocity);
  const modHz = 2 * root;
  const fmIndex = Math.min(s.fm * 3 * s.velocity * clamp((sr * .1 - root) / (sr * .04), 0, 1), sr / (Math.max(root, 1) * 20));
  const partials = [];
  for (const mode of modes) {
    const partial = {frequency: mode.frequency, weight: mode.weight, decay: mode.decay * s.length, mode: mode.mode};
    // Beating pairs on the lower six modes; above that a single partial is enough.
    if (s.voice === 'bronze' && mode.mode < 6) {
      const offset = s.beat * 3 * (1 + mode.mode * .12);
      for (const sign of [-1, 1]) partials.push({...partial, frequency: mode.frequency + sign * offset, weight: mode.weight * .5});
    } else {
      if (mode.mode === 0 && s.voice === 'digital' && fmIndex > 0) Object.assign(partial, {fmIndex, modHz});
      partials.push(partial);
    }
  }
  if (s.resonance > 0 && modes.length) {
    // A one-way tube body. It exchanges energy with the fundamental only, so the
    // bar's upper modes keep their level. The blooming root reinforces the
    // fundamental (about +2 dB after the bloom at 100%, which is what a tube does).
    // The third and fifth tube resonances have no bar mode to follow, so the strike
    // drives them: a hard mallet makes the body sound more hollow than a soft one.
    const amount = s.resonance, trim = 1 / (1 + .55 * amount);
    for (const p of partials) if (Math.abs(p.frequency / root - 1) < .06) p.weight *= 1 - .25 * amount;
    const drive = modes[0].weight, decay = modes[0].decay * s.length, base = contactFilter(root, contact);
    for (const [ratio, level, time] of [[1, .90, 1.25], [3, .32, .55], [5, .10, .30]]) {
      if (root * ratio >= sr * .43) continue;
      const struck = ratio === 1 ? 1 : .4 + .6 * contactFilter(root * ratio, contact) / base;
      partials.push({frequency: root * ratio, weight: amount * trim * drive * level * struck, body: true,
        rise: (.025 + .025 * s.soft) / Math.sqrt(ratio), decay: decay * time});
    }
  }
  // Short bar modes go into the strike buffer instead of costing an oscillator each.
  const fold = partials.filter(p => !p.rise && !p.fmIndex && !p.body && p.mode > 0 && p.decay < FOLD_DECAY);
  const ringing = partials.filter(p => !fold.includes(p));
  const hit = (s.impact ?? .5) * 2 * (s.velocity / .72) ** .6;
  const noise = {
    level: voice.noise.level * hit,
    fc: clamp(voice.noise.fc * (.00092 / contact) ** .7, 300, sr * .4),
    q: voice.noise.q,
    rise: Math.max(.00008, contact * .3),
    decay: mix(voice.noise.decay[0], voice.noise.decay[1], s.soft),
  };
  const count = Math.max(1, partials.length);
  const tails = [contact, noise.level > 0 ? noise.decay * Math.log(Math.max(1, noise.level / QUIET)) : 0,
    ...fold.map(p => p.decay * Math.log(Math.max(1, p.weight * count / QUIET)))];
  const strike = {
    seed: seedFor(s.voice, s.metal, midi, Math.round(s.velocity * 127), Math.round(s.position * 100)),
    contact, click: voice.click * hit, noise,
    partials: fold.map(({frequency, weight, decay}) => ({frequency, weight, decay})),
    duration: Math.min(.4, Math.max(...tails) + .002),
  };
  const time = Math.max(.08, strike.duration, ...ringing.map(m => m.decay * Math.log(Math.max(1, m.weight * count / QUIET))));
  return {partials: ringing.map(({mode, ...p}) => p), strike, engine: 5,
    duration: Math.min(45, time + .1), attack: Math.max(.00012, contact * .3),
    // 1.5 dB below pass 4, so the brighter spectrum does not win A/B on loudness alone.
    amplitude: (original ? .18 : .14) * .84 * s.velocity ** 1.45, fadeIn: s.fadeIn,
    analysis: {contact, root, folded: strike.partials.length, modes: modes.length}};
}
