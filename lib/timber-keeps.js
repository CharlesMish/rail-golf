import {OPEN_TIMBER_CARDS} from './open-timber.js';
import {packLine, normalizeShotLibrary} from './shot-library.js';
import {normalizeLineReceipt} from './line-score.js';
import {chargeToSpeed} from './rail-golf-v02.js';

export const TIMBER_KEEPS_KEY = 'rail-golf:timber-keeps:v1';
const LIMIT = 4;
const MAX_ENTRY = 96000;
const kinds = new Set(['bank-a', 'bank-b', 'step-a', 'step-b', 'step-c', 'mill', 'boost', 'first-kiss']);
const keys = new Set(['holeId', 'stationId', 'windId', 'projectileId', 'railIndex', 'yaw', 'elevation',
  'charge', 'speed', 'outcome', 'receipt', 'points', 'contacts', 'lineReceipt']);

// Only the two fixed public station setups can be restored. No lab origin,
// environment, modified geometry, or challenge record can enter this shelf.
function readEntry(entry) {
  const {id, line, build, label} = entry;
  const card = OPEN_TIMBER_CARDS.find(c => c.id === line.holeId && c.station.id === line.stationId);
  const receipt = normalizeLineReceipt(line.lineReceipt);
  if (!card || Object.keys(entry).length !== 4 || line.outcome !== null ||
      !['ground-contact', 'oob'].includes(receipt?.ending) ||
      Object.keys(line).some(key => !keys.has(key)) ||
      !Number.isFinite(line.charge) || line.charge < 0 || line.charge > 1 || chargeToSpeed(line.charge) !== line.speed ||
      line.points.length < 2 || !line.contacts.every(c => kinds.has(c.kind)) ||
      typeof id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
      typeof build !== 'string' || !/^(?:[a-f0-9]{7,40}(?:-dirty)?|unknown)$/.test(build) ||
      typeof label !== 'string' || label.length > 400 || JSON.stringify(entry).length > MAX_ENTRY) {
    throw Error('Only completed Timber Free Play lines can be kept.');
  }
  const library = {version: 1, holes: {[card.id]: {recent: [line], wins: []}}};
  const saved = normalizeShotLibrary(library, [card])[card.id].recent[0];
  if (!saved) throw Error('Invalid Free Play setup or recorded path.');
  // Preserve the exact timed charge, including the last bit of precision. A
  // receipt describes this shot only. Restoring a path earns no new claims.
  return {id, build, label, line: {...saved, charge: line.charge, lineReceipt: receipt}};
}

const temporary = 'Changes last only for this visit. Download new lines before leaving.';

export function createTimberKeeps(host = globalThis) {
  let storage, expected, entries = [], warning = '';
  try {
    storage = host.localStorage;
    expected = storage.getItem(TIMBER_KEEPS_KEY);
    if (expected !== null) {
      if (expected.length > LIMIT * MAX_ENTRY + 128) throw Error('Oversized shelf');
      const shelf = JSON.parse(expected);
      if (shelf.version !== 1 || Object.keys(shelf).length !== 2 ||
          !Array.isArray(shelf.entries) || shelf.entries.length > LIMIT ||
          new Set(shelf.entries.map(e => e.id)).size !== shelf.entries.length) throw Error('Invalid shelf');
      entries = shelf.entries.map(readEntry);
    }
  } catch {
    storage = null;
    warning = 'Kept lines could not be read. Earlier saves are untouched. ' + temporary;
  }

  function persist() {
    if (!storage) return;
    try {
      // Detect intervening changes before either Keep or Remove. localStorage
      // does not make the read and write one atomic operation across tabs.
      if (storage.getItem(TIMBER_KEEPS_KEY) !== expected) {
        storage = null;
        warning = 'Another tab changed your kept lines. ' + temporary;
        return;
      }
      const raw = JSON.stringify({version: 1, entries});
      storage.setItem(TIMBER_KEEPS_KEY, raw);
      expected = raw;
      warning = '';
    } catch {
      warning = 'Kept lines could not be saved. ' + temporary;
    }
  }

  // A projectile number restarts on reload. Deduplicate repeated presses on
  // the same finished shot without conflating a new launch with an older one.
  const chosen = new WeakMap();
  return {
    entries: () => structuredClone(entries),
    warning: () => warning,
    keep(memory, build, label) {
      const prior = chosen.get(memory);
      if (entries.some(e => e.id === prior)) return prior;
      if (entries.length >= LIMIT) throw Error('Four lines kept. Remove a line to make room.');
      if (!memory?.lineReceipt || !Array.isArray(memory.points) || !Array.isArray(memory.contacts))
        throw Error('Finish a Free Play shot before keeping it.');
      const line = packLine(memory);
      delete line.ledger;
      delete line.build;
      const id = crypto.randomUUID();
      entries.push(readEntry({id, build, label, line}));
      chosen.set(memory, id);
      persist();
      return id;
    },
    remove(id) {
      const index = entries.findIndex(e => e.id === id);
      if (index < 0) return;
      entries.splice(index, 1);
      persist();
    },
  };
}
