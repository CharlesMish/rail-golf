import {solveExchangeJourney} from './yard-recording.js';
import {emptySession} from './six-lines.js';

// Launch settings and musical choices only. Rebuild the trajectories locally.
// Name, station, rail, yaw, elevation, charge, start tick, voice, pan, level.
const score = [
  ['Platform & roof', 'forecourt', 0, 11, 72.5, 1, 27, 'heartwood-marimba-dry-v1', 4, 95],
  ['Dock to deck', 'forecourt', 2, -5.5, 12.5, 0.71, 25, 'heartwood-rosewood-dry-v1', 32, 89],
  ['West parapet', 'forecourt', 1, -10, 9, 0.97, 109, 'heartwood-muted-bronze-dry-v1', -33, 71],
  ['Answering roof', 'forecourt', 1, -29.5, 12.5, 0.88, 1033, 'heartwood-rosewood-dry-v1', 47, 83],
  ['Freight return', 'freight', 0, 28, 17.5, 0.86, 1763, 'heartwood-rosewood-dry-v1', -42, 54],
  ['Homeward', 'forecourt', 2, -1.5, 8.5, 0.92, 2342, 'heartwood-marimba-damped-v1', 0, 86],
];
export async function sixAndThreeQuarters(havok, signal) {
  const session = {
    ...emptySession(),
    title: 'Six and Three Quarters',
    train: 'freight',
    arrival: 6.75,
    rail: 82,
    scene: 54,
    machinery: true,
    cuts: 'B 0, C 2.73, A 6.22, D 10.86, A 13.65, E 14.71, F 20.28, A 22.14, F 25.31',
  };
  for (const [name, carriageMode, railIndex, yaw, elevation, charge, tick, voice, pan, level] of score) {
    signal?.throwIfAborted();
    const take = await solveExchangeJourney({carriageMode, railIndex, yaw, elevation, charge}, havok);
    const source = {format: 'rail-golf-journey-take', version: 1, title: name, voice, take};
    session.lines.push({name, source, start: tick / 120, voice, pan, level, muted: false});
  }
  return session;
}
