// Personal Exchange performances. Files stay in memory, outside the phrase
// library. Only a verified Journey can cross into either the film or mixer.
import {isVerifiedYardRecording, verifyYardRecording, YARD_LIMITS} from './yard-recording.js';
import {machineryCues} from './exchange-machinery.js';
import {YARD_VOICES, yardAudition} from './yard-music-audio.js';

export const voices = Object.fromEntries(Object.entries(YARD_VOICES).filter(([id]) => id !== 'original'));
export const trains = {off: 'No train', freight: 'Passing Freight', local: 'Roof Reply'};
export const colors = ['#ffcc71', '#7ddcfa', '#71ebc2', '#ff9984', '#c8b0ff', '#e0ed80'];
export const format = 'rail-golf-six-lines';
export const limit = 6 * (YARD_LIMITS.bytes + 2048);
export function emptySession() {
  return {
    format,
    version: 2,
    machinery: false,
    machineryLevel: 72,
    title: 'Six Lines',
    cuts: '',
    train: 'off',
    arrival: 0,
    scene: 45,
    rail: 55,
    lines: [],
  };
}
const fits = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;
const text = (s, max) =>
  typeof s === 'string' &&
  s.length <= max &&
  [...s].every((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127);
const exact = (x, keys) => x && typeof x === 'object' && Object.keys(x).sort().join(',') === keys;
const known = (dict, id) => typeof id === 'string' && Object.hasOwn(dict, id);
function check(ok, msg = 'Choose a saved Six Lines session or one to six Exchange Yard Journey files.') {
  if (!ok) throw Error(msg);
}
async function readRecording(source, havok) {
  const wrapped = source?.format === 'rail-golf-journey-take';
  const raw = wrapped ? source.take : source;
  check(
    raw?.format === 'rail-golf-yard-recording' && raw.version === 1,
    'Choose a single Exchange Yard Journey export for each line.',
  );
  if (wrapped)
    check(
      exact(source, 'format,take,title,version,voice') &&
        source.version === 1 &&
        text(source.title, 64) &&
        (source.title === '' || source.title === source.title.trim()) &&
        (source.voice === null || known(YARD_VOICES, source.voice)),
    );
  const take = await verifyYardRecording(raw, havok);
  check(take.strikes.length, 'That shot has no pitched hits. Choose a Journey with at least one note.');
  return wrapped
    ? {...source, take}
    : {format: 'rail-golf-journey-take', version: 1, title: '', voice: null, take};
}
export function planLine(line) {
  const {take} = line.source;
  check(isVerifiedYardRecording(take) && take.version === 1, 'Verify this shot before arranging it.');
  const batches = [];
  let duration = take.elapsed;
  for (let i = 0; i < take.strikes.length; i += 12) {
    const strikes = take.strikes.slice(i, i + 12);
    const plan = yardAudition(line.voice, {strikes});
    duration = Math.max(duration, plan.duration);
    batches.push(plan);
  }
  return {batches, duration};
}
function validateLine(line) {
  check(
    exact(line, 'level,muted,name,pan,source,start,voice') &&
      text(line.name, 84) &&
      known(voices, line.voice) &&
      fits(line.start, 0, 60) &&
      fits(line.pan, -100, 100) &&
      fits(line.level, 0, 100) &&
      typeof line.muted === 'boolean',
  );
  planLine(line);
  return line;
}
export function readJson(raw) {
  check(
    typeof raw === 'string' && raw.length <= limit && new TextEncoder().encode(raw).length <= limit,
    'This file exceeds the Six Lines size limit.',
  );
  try {
    return JSON.parse(raw);
  } catch {
    throw Error('Could not read this JSON file. Try the original Journey download.');
  }
}
export async function importLines(files, havok, occupied = 0) {
  check(
    Number.isInteger(occupied) && occupied >= 0 && Array.isArray(files) &&
      files.length >= 1 && occupied + files.length <= 6,
    'Choose one session or up to six Journey files.',
  );
  const first = files[0].data;
  const isMix = first?.format === format;
  if (isMix)
    check(
      files.length === 1 &&
        ((first.version === 1 && exact(first, 'arrival,cuts,format,lines,rail,scene,title,train,version')) ||
          (first.version === 2 &&
            exact(
              first,
              'arrival,cuts,format,lines,machinery,machineryLevel,rail,scene,title,train,version',
            ) &&
            typeof first.machinery === 'boolean' &&
            fits(first.machineryLevel, 0, 100))) &&
        text(first.title, 48) &&
        text(first.cuts, 350) &&
        known(trains, first.train) &&
        fits(first.arrival, 0, 60) &&
        fits(first.rail, 0, 100) &&
        fits(first.scene, 0, 100) &&
        Array.isArray(first.lines) &&
        fits(first.lines.length, 1, 6),
    );
  const rows = isMix ? first.lines : files;
  const lines = [];
  for (const [i, row] of rows.entries()) {
    try {
      const source = await readRecording(isMix ? row?.source : row.data, havok);
      const line = isMix
        ? {...row, source}
        : {
            name: row.name.slice(0, 84),
            source,
            start: (occupied + i) * 1.35,
            pan: [0, -30, 30, -55, 55, 0][occupied + i],
            level: 80,
            muted: false,
            voice: known(voices, source.voice) ? source.voice : Object.keys(voices)[0],
          };
      lines.push(validateLine(line));
    } catch (error) {
      throw Error('Line ' + (i + 1) + ' · ' + error.message);
    }
  }
  if (isMix) parseCuts(first.cuts, lines.length);
  if (isMix && first.version === 1)
    return {...first, version: 2, machinery: false, machineryLevel: 72, lines};
  return {...(isMix ? first : emptySession()), lines};
}
export const audible = (line) => !line.muted && line.level > 0;
export function parseCuts(value, count) {
  if (!value.trim()) return [];
  let last = -1;
  return value.split(',').map((token) => {
    const m = token
      .trim()
      .toUpperCase()
      .match(/^([A-F])\s+(\d+(?:\.\d+)?)$/);
    const i = m ? m[1].charCodeAt(0) - 65 : -1;
    check(
      m && i < count && +m[2] > last && +m[2] <= 120,
      'Use a line letter and seconds for each cut, in order. Try A 0, B 4.5.',
    );
    last = +m[2];
    return {index: i, at: last};
  });
}

// A single set of moving parts answers the ensemble. Give the first audible
// line priority, then fill gaps without burying other notes or doubling taps.
export function planMachinery({lines, machinery, machineryLevel}) {
  if (!machinery || !machineryLevel) return [];
  const parts = lines.filter(audible);
  const attacks = parts.flatMap((l) => l.source.take.strikes.map((s) => l.start + s.time));
  const end = Math.max(...attacks);
  const cues = [];
  for (const [i, line] of parts.entries()) {
    const {strikes, path} = line.source.take;
    for (const c of machineryCues(strikes, path)) {
      const time = line.start + c.time;
      if (parts.length > 1 && time >= end) continue;
      if (
        i > 0 &&
        (attacks.some((t) => Math.abs(time - t) < 0.075) ||
          cues.some((other) => Math.abs(other.time - time) < 0.15))
      )
        continue;
      const pan = Math.min(1, Math.max(-1, c.pan + line.pan / 100));
      cues.push({...c, time, pan, gain: (c.gain * line.level * machineryLevel) / 10000});
    }
  }
  return cues.sort((a, b) => a.time - b.time);
}
