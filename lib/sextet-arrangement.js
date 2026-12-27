// An arrangement references three printed performances. A part is identified by
// its position, never the yard name. Identical parts are allowed, even in unison.
import {SEXTETS, sextetCues} from './scene-cues.js';
import {CLIPS} from './scene-bank.js';
export const YARDS = {exchange: 'Exchange Yard', timber: 'Timber Courtyard', autumn: 'Autumn Court'};
export const VOICES = {original: 'Original ensemble', glass: 'Bronze & rosewood', wood: 'Wood & marimba'};
export const TRAINS = {freight: 'Passing Freight', local: 'Roof Reply', off: 'No train'};
export const catalog = SEXTETS;
const format = 'rail-golf-three-sextets-v1';
const defaults = {
  level: 85,
  pan: 0,
  muted: false,
  voice: 'original',
  scene: 100,
  train: 'off',
  trainLevel: 100,
  whistle: true,
  clock: true,
};
export function changeYard(part, world, others) {
  const trains = others
    .filter((p) => p.world === 'exchange' && !p.muted && Math.abs(p.start - part.start) < 17)
    .map((p) => p.train);
  const train = world === 'exchange' ? (['freight', 'local'].find((t) => !trains.includes(t)) ?? 'off') : 'off';
  return {...defaults, world, start: part.start, level: part.level, pan: part.pan, muted: part.muted, train};
}
export function preset(id) {
  const part = (world, start, values) => ({...defaults, world, start, ...values});
  if (id === 'night')
    return {
      format,
      title: 'Night Service',
      parts: [
        part('exchange', 0.45, {level: 87, pan: -34, train: 'freight', scene: 80}),
        part('exchange', 4.57, {
          level: 95,
          pan: 39,
          train: 'local',
          voice: 'glass',
          scene: 46,
          clock: false,
          trainLevel: 82,
        }),
        part('exchange', 9.65, {level: 79, pan: 0, voice: 'wood', scene: 101}),
      ],
    };
  return {
    format,
    title: 'A Change of Air',
    parts: [
      part('exchange', 0.55, {level: 90, pan: -22, train: 'freight', trainLevel: 88}),
      part('timber', 4.623, {level: 82, pan: 29}),
      part('autumn', 7.808, {level: 96, pan: -8}),
    ],
  };
}
const exact = (x, keys) =>
  x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).sort().join(',') === keys;
const range = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;
const known = (options, k) => typeof k === 'string' && Object.hasOwn(options, k);
const boolean = (v) => typeof v === 'boolean';
export function parseArrangement(raw) {
  const invalid = () => {
    throw Error('Choose a three-sextet arrangement saved from this page.');
  };
  if (typeof raw !== 'string' || raw.length > 16384) invalid();
  let a;
  try {
    a = JSON.parse(raw);
  } catch {
    invalid();
  }
  if (
    !exact(a, 'format,parts,title') ||
    a.format !== format ||
    typeof a.title !== 'string' ||
    a.title.length > 46 ||
    a.title.split('').some((c) => c.charCodeAt(0) < 32) ||
    !Array.isArray(a.parts) ||
    a.parts.length !== 3
  )
    invalid();
  for (const p of a.parts) {
    if (
      !exact(p, 'clock,level,muted,pan,scene,start,train,trainLevel,voice,whistle,world') ||
      !known(YARDS, p.world) ||
      !known(VOICES, p.voice) ||
      !known(TRAINS, p.train) ||
      (p.world !== 'exchange' && (p.voice !== 'original' || p.train !== 'off')) ||
      !range(p.start, 0, 36) ||
      !range(p.pan, -100, 100) ||
      !range(p.level, 0, 100) ||
      !range(p.scene, 0, 125) ||
      !range(p.trainLevel, 0, 125) ||
      !boolean(p.muted) ||
      !boolean(p.whistle) ||
      !boolean(p.clock)
    )
      invalid();
  }
  return a;
}
export const totalTime = (parts) =>
  Math.ceil(10 * Math.max(...parts.map((p) => p.start + SEXTETS[p.world].duration))) / 10;
export function trainCollision(parts) {
  return parts.some(
    (p, i) =>
      p.train !== 'off' &&
      !p.muted &&
      p.level &&
      p.trainLevel &&
      parts
        .slice(0, i)
        .some((q) => !q.muted && q.level && q.trainLevel && q.train === p.train && Math.abs(p.start - q.start) < 15),
  );
}
const detail = {
  gear: 1.14,
  near: 1.52,
  bell: 1.22,
  close: 1.22,
  beam: 0.81,
  pegs: 1.2,
  wheel: 1.08,
  runout: 1.1,
  gate: 1.1,
  inn: 1.32,
  tower: 1.3,
  air: 1.8,
  leaf: 0.84,
  bamboo: 1.16,
};
export function partCues(p) {
  const {world, start} = p;
  if (p.muted || !p.level) return [];
  const out = [];
  for (const c of sextetCues(world)) {
    const rail = world === 'exchange' && /^(local|freight)/.test(c.layer);
    if (rail && (p.train === 'off' || !c.layer.startsWith(p.train) || (!p.whistle && c.layer.endsWith('Call'))))
      continue;
    if (world === 'exchange' && !p.clock && ['bell', 'near'].includes(c.layer)) continue;
    const alt = c.layer === 'pitched' && p.voice !== 'original';
    const [file, offset, length, lead] = alt ? [p.voice, 0, 17, 0] : CLIPS[world][c.clip];
    const gain = rail
      ? p.trainLevel / 100
      : c.layer === 'pitched'
        ? p.voice === 'glass'
          ? 1.38
          : 1
        : (p.scene / 100) * (detail[c.layer] ?? 1);
    if (!gain) continue;
    // Lead is the silence trimmed from this recorded stem. Keep it on the
    // part clock, even when several instances share a decoded sprite.
    const time = c.time + lead;
    out.push({
      url: alt ? '/sextets/' + file + '.mp3' : '/scene-audio/' + file + '.mp3',
      layer: c.layer,
      at: start + time,
      offset,
      duration: Math.min(length / c.rate, SEXTETS[world].duration - time),
      rate: c.rate,
      pan: c.pan,
      gain: c.gain * gain,
    });
  }
  return out;
}
