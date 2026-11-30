// Musical coordinates are editing conveniences. Stored entrances and intervals
// remain arrangement seconds; changing the reference BPM never rewrites them.
import {
  SCORE_EPSILON, validateScoreGrid, prepareScoreCandidate,
  previewScorePlacement,
} from './counterline-score-model.js';
import {CHAMBER_LIMITS} from './chamber-model.js';

const units = ['seconds', 'beats', 'bars'];
const finite = (value, label) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw Error(`${label} must be a finite number.`);
  return value;
};
const cleanInteger = value => {
  const rounded = Math.round(value);
  return Math.abs(value - rounded) <= Number.EPSILON * Math.max(1, Math.abs(value)) * 8 ? rounded : value;
};

export function musicalPositionToSeconds(position, grid) {
  const {bpm} = validateScoreGrid(grid);
  if (!position || typeof position !== 'object' || Array.isArray(position)
    || Object.keys(position).some(key => !['bar', 'beat', 'fraction'].includes(key))
    || !Number.isSafeInteger(position.bar) || !Number.isInteger(position.beat)
    || position.beat < 1 || position.beat > 4) {
    throw Error('Choose an integer bar, beat 1–4 and a fraction from 0 up to 1. Bar 1 beat 1 is musical zero.');
  }
  const fraction = position.fraction ?? 0;
  if (typeof fraction !== 'number' || !Number.isFinite(fraction) || fraction < 0 || fraction >= 1) {
    throw Error('A beat fraction must be from 0 up to, but not including, 1.');
  }
  return finite(((position.bar - 1) * 4 + position.beat - 1 + fraction) * 60 / bpm, 'Musical entrance');
}

export function musicalSecondsToPosition(seconds, grid) {
  const {bpm} = validateScoreGrid(grid);
  const absoluteBeat = cleanInteger(finite(seconds, 'Musical entrance') * bpm / 60);
  const zeroBar = Math.floor(absoluteBeat / 4);
  const within = absoluteBeat - zeroBar * 4;
  return {bar: zeroBar + 1, beat: Math.floor(within) + 1, fraction: within - Math.floor(within), absoluteBeat};
}

export function musicalIntervalToSeconds(value, unit, grid) {
  const {bpm} = validateScoreGrid(grid);
  finite(value, 'Repeat spacing');
  if (!units.includes(unit) || value < 0) throw Error('Choose a nonnegative interval in seconds, beats or bars.');
  return finite(unit === 'seconds' ? value : value * (unit === 'bars' ? 4 : 1) * 60 / bpm, 'Repeat spacing');
}

export function secondsToMusicalInterval(seconds, unit, grid) {
  const {bpm} = validateScoreGrid(grid);
  finite(seconds, 'Repeat spacing');
  if (!units.includes(unit) || seconds < 0) throw Error('Choose a nonnegative interval in seconds, beats or bars.');
  return unit === 'seconds' ? seconds : cleanInteger(seconds * bpm / 60 / (unit === 'bars' ? 4 : 1));
}

/** Explicit operation: intentionally ignores the automatic entrance-snap toggle. */
export function snapScoreRepeatInterval(seconds, grid) {
  const checked = validateScoreGrid(grid);
  const beats = secondsToMusicalInterval(seconds, 'beats', checked);
  return musicalIntervalToSeconds(Math.round(beats * checked.subdivision) / checked.subdivision, 'beats', checked);
}

/** Conversion does not change which physical event the existing anchor means. */
export function previewScoreMusicalPlacement(context, clipId, options = {}) {
  const {position, intervalValue, intervalUnit, ...patch} = options;
  try {
    if (position !== undefined) patch.start = musicalPositionToSeconds(position, context.score.grid);
    if (intervalValue !== undefined) patch.interval = musicalIntervalToSeconds(intervalValue, intervalUnit ?? 'beats', context.score.grid);
    return previewScorePlacement(context, clipId, patch);
  } catch (error) {
    return failedPreview(context.score, String(error.message ?? error));
  }
}

function failedPreview(score, error, extra = {}) {
  return {valid: false, error, score, plan: null, timing: null, conflicts: [], audioAdmissible: false, audioError: '', attackOverlap: null, ...extra};
}

/**
 * Closest legal entrance on the selected musical subdivision. Ties go later.
 * 'forward' searches at/after the candidate. Audio admission remains separate
 * from full-flight validity, exactly as in ordinary placement previews.
 */
export function nearestScoreGridPlacement(context, clipId, patch = {}, direction = 'nearest') {
  if (!['nearest', 'forward'].includes(direction)) throw Error('Choose nearest or forward grid fitting.');
  const proposed = previewScorePlacement(context, clipId, patch);
  if (!proposed.plan || !proposed.timing) return proposed;
  const clip = proposed.score.clips.find(item => item.id === clipId);
  const {bpm, subdivision} = validateScoreGrid(proposed.score.grid);
  const timing = proposed.timing;
  if (clip.repeats > 1 && clip.interval < timing.duration - SCORE_EPSILON) {
    return {...proposed, valid: false, error: 'These repetitions overlap their own complete flights. Moving the group cannot repair its spacing; increase repeat spacing or separate the repetitions.'};
  }

  // Grid ticks have a strict maximum: 120 s × 240 BPM / 60 × 8 = 3840.
  // Test cheap physical intervals first; invoke the richer preview only for
  // candidates whose complete bundle fits. No captured paths are re-read.
  const offset = clip.start - timing.launch;
  const span = (clip.repeats - 1) * clip.interval + timing.duration;
  const others = proposed.plan.instances.filter(item => item.clipId !== clipId).map(item => ({
    start: item.start - proposed.plan.preRoll,
    end: item.end - proposed.plan.preRoll,
    samePart: item.part.id === clip.partId,
  }));
  const earliestOther = Math.min(0, ...others.map(item => item.start));
  const latestOther = Math.max(0, ...others.map(item => item.end));
  const lower = Math.max(0, latestOther + offset - CHAMBER_LIMITS.duration);
  const upper = Math.min(CHAMBER_LIMITS.duration, CHAMBER_LIMITS.duration + earliestOther + offset - span);
  const step = 60 / bpm / subdivision;
  const candidates = [];
  for (let tick = 0; tick <= Math.ceil(CHAMBER_LIMITS.duration / step); tick++) {
    const start = tick / subdivision * 60 / bpm;
    if (start < lower - SCORE_EPSILON || start > upper + SCORE_EPSILON
      || (direction === 'forward' && start < clip.start - SCORE_EPSILON)) continue;
    let fits = true;
    for (let repeat = 0; fits && repeat < clip.repeats; repeat++) {
      const launch = start - offset + repeat * clip.interval;
      const landing = launch + timing.duration;
      for (const other of others) {
        if (other.samePart && launch < other.end - SCORE_EPSILON && landing > other.start + SCORE_EPSILON) {
          fits = false;
          break;
        }
      }
    }
    if (fits) candidates.push(start);
  }
  candidates.sort((a, b) => {
    const difference = Math.abs(a - clip.start) - Math.abs(b - clip.start);
    return Math.abs(difference) <= SCORE_EPSILON ? b - a : difference;
  });
  for (const start of candidates) {
    const result = previewScorePlacement(context, clipId, {...patch, start});
    if (result.valid) return result;
  }
  return {...proposed, valid: false, error: 'No complete placement fits on this musical grid within the 120-second replay bound. Exact fitting between beats remains available; no performances were moved.'};
}

function availableClipId(score, base, label) {
  const occupied = new Set(score.clips.map(clip => clip.id));
  for (let index = 1; index <= CHAMBER_LIMITS.clips + 1; index++) {
    const suffix = `-${label}-${index}`;
    const id = `${base.slice(0, 96 - suffix.length)}${suffix}`;
    if (!occupied.has(id)) return id;
  }
  throw Error('No unused bounded phrase-block identifier is available.');
}

function previewEditedScore(score, selectedClipId, addedClipIds) {
  const extra = {selectedClipId, addedClipIds};
  try {
    // Schema, bounds and immutable sources still validate here. Arrangement
    // conflicts retain a full ghost and can be repaired before strict commit.
    const context = prepareScoreCandidate(score);
    const result = previewScorePlacement(context, selectedClipId, {});
    return {...result, ...extra};
  } catch (error) {
    return failedPreview(score, String(error.message ?? error), extra);
  }
}

/** Repair only the selected added block in a whole-score operation preview. */
export function nearestScoreEditGridPlacement(editPreview, direction = 'nearest') {
  if (!editPreview || !Array.isArray(editPreview.addedClipIds)
    || !editPreview.addedClipIds.includes(editPreview.selectedClipId)) {
    throw Error('Choose an added phrase block to fit; existing performances will not be moved.');
  }
  try {
    const candidate = prepareScoreCandidate(editPreview.score);
    const result = nearestScoreGridPlacement(candidate, editPreview.selectedClipId, {}, direction);
    return {...result, selectedClipId: editPreview.selectedClipId, addedClipIds: [...editPreview.addedClipIds]};
  } catch (error) {
    return failedPreview(editPreview.score, String(error.message ?? error), {
      selectedClipId: editPreview.selectedClipId,
      addedClipIds: [...editPreview.addedClipIds],
    });
  }
}

/** Duplicate one performance after the group's final entrance, not its tail. */
export function duplicateScoreClip(context, clipId, options = {}) {
  const {unit = 'bar', value = 1, intervalUnit = 'bars', newId, patch = {}} = options;
  const proposed = previewScorePlacement(context, clipId, patch);
  if (!proposed.plan) return {...proposed, selectedClipId: clipId, addedClipIds: []};
  const clip = proposed.score.clips.find(item => item.id === clipId);
  try {
    if (!['beat', 'bar', 'interval'].includes(unit)) throw Error('Duplicate to the next beat, next bar or a chosen interval.');
    const last = clip.start + (clip.repeats - 1) * clip.interval;
    const grid = proposed.score.grid;
    let start;
    if (unit === 'interval') {
      const spacing = musicalIntervalToSeconds(value, intervalUnit, grid);
      if (spacing <= 0) throw Error('Choose a positive duplication interval.');
      start = last + spacing;
    } else {
      const beats = cleanInteger(last * grid.bpm / 60);
      const length = unit === 'bar' ? 4 : 1;
      start = (Math.floor(beats / length) + 1) * length * 60 / grid.bpm;
    }
    const id = newId ?? availableClipId(context.score, clip.id, 'copy');
    const copy = {...clip, id, start, repeats: 1, interval: 0};
    // Pending interpretation controls describe the new copy. The selected
    // original and every other existing block retain their committed values.
    return previewEditedScore({...context.score, clips: [...context.score.clips, copy]}, id, [id]);
  } catch (error) {
    return failedPreview(proposed.score, String(error.message ?? error), {selectedClipId: clipId, addedClipIds: []});
  }
}

/** Expand a repeated bundle without changing any captured entrance or source. */
export function separateScoreRepeats(context, clipId) {
  const proposed = previewScorePlacement(context, clipId, {});
  if (!proposed.plan || !proposed.valid) return {...proposed, selectedClipId: clipId, addedClipIds: []};
  const clip = proposed.score.clips.find(item => item.id === clipId);
  if (clip.repeats === 1) return {...proposed, selectedClipId: clipId, addedClipIds: []};
  try {
    const score = {...proposed.score, clips: proposed.score.clips.filter(item => item.id !== clipId)};
    const replacements = [];
    const addedClipIds = [];
    for (let repeat = 0; repeat < clip.repeats; repeat++) {
      const id = repeat === 0 ? clip.id : availableClipId({...score, clips: [...score.clips, ...replacements]}, clip.id, 'repeat');
      replacements.push({...clip, id, start: clip.start + repeat * clip.interval, repeats: 1, interval: 0});
      if (repeat > 0) addedClipIds.push(id);
    }
    const index = proposed.score.clips.findIndex(item => item.id === clipId);
    score.clips = [...proposed.score.clips.slice(0, index), ...replacements, ...proposed.score.clips.slice(index + 1)];
    return previewEditedScore(score, clipId, addedClipIds);
  } catch (error) {
    return failedPreview(proposed.score, String(error.message ?? error), {selectedClipId: clipId, addedClipIds: []});
  }
}
