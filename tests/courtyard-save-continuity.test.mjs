import test from 'node:test';
import assert from 'node:assert/strict';
import { courtyardWriter } from '../app/courtyard/saves.js';
import { COURTYARD_HOLES, isCourtyardChallengeUnlocked } from '../lib/courtyard.js';
import { DELIVERY_BOOK_KEY, LEGACY_DELIVERY_BOOK_KEY, readDeliveryBook } from '../lib/delivery-routes.js';
import { mergeHoleRecord } from '../lib/rail-golf-v02.js';
import { packLine } from '../lib/shot-library.js';

const progress = 'rail-golf-timber-courtyard-v01';
const library = 'rail-golf-shot-library-v1-yard';
const [first] = COURTYARD_HOLES;
const setup = { ...first.defaultShot, charge: .89 };
const line = packLine({
  ...setup, holeId: first.id, stationId: first.station.id, windId: first.wind.id,
  projectileId: 1, outcome: 'ace', receipt: 'Mill Bell', points: [], contacts: [],
});
const shots = { version: 1, holes: { [first.id]: { recent: [line], wins: [line] } } };

function fixture(entries = {}) {
  const bytes = new Map(Object.entries(entries));
  const storage = {
    getItem: key => bytes.get(key) ?? null,
    setItem: (key, text) => bytes.set(key, text),
  };
  return { bytes, storage, open: () => courtyardWriter(COURTYARD_HOLES, progress, library, {localStorage: storage}) };
}

test('opening an existing courtyard leaves every save byte intact, then actual progress works', () => {
  const legacy = { direct: setup };
  const saves = {
    [LEGACY_DELIVERY_BOOK_KEY]: JSON.stringify(legacy),
    [library]: JSON.stringify(shots),
    [progress]: JSON.stringify({ [first.id]: mergeHoleRecord(null, 'miss') }),
  };
  const { open, bytes } = fixture(saves);
  const write = open();
  assert.deepEqual(Object.fromEntries(bytes), saves);
  const record = mergeHoleRecord(JSON.parse(saves[progress])[first.id], 'ace');
  write(progress, JSON.stringify({ [first.id]: record }));
  write(progress, JSON.stringify({ [first.id]: mergeHoleRecord(record, 'miss') }));
  assert.ok(isCourtyardChallengeUnlocked(2, JSON.parse(bytes.get(progress))));
  assert.equal(JSON.parse(bytes.get(progress))[first.id].attempts, 3);
  const book = { ...readDeliveryBook(null, legacy), mill: setup };
  write(DELIVERY_BOOK_KEY, JSON.stringify(book));
  assert.equal(bytes.get(LEGACY_DELIVERY_BOOK_KEY), saves[LEGACY_DELIVERY_BOOK_KEY]);
  assert.deepEqual(readDeliveryBook(JSON.parse(bytes.get(DELIVERY_BOOK_KEY)), legacy), book);
  write(library, JSON.stringify(shots));
  assert.deepEqual(JSON.parse(bytes.get(library)), shots);
});

test('malformed and partially rejected courtyard saves survive the next progress write', () => {
  const partial = structuredClone(shots);
  partial.holes[first.id].recent.push({...line, stationId: 'unknown'});
  for (const [key, raw] of [
    [progress, '{'], [progress, JSON.stringify({ [first.id]: { attempts: '2' } })],
    [library, JSON.stringify(partial)], [library, JSON.stringify({ ...shots, version: 2 })],
    [DELIVERY_BOOK_KEY, 'null'], [DELIVERY_BOOK_KEY, JSON.stringify({ direct: setup, mill: { ...setup, charge: 1.4 } })],
  ]) {
    const { open, bytes } = fixture({ [key]: raw });
    const write = open();
    assert.throws(() => write(key, '{}'));
    assert.equal(bytes.get(key), raw);
  }
});

test('stale writes, blocked storage and quota failures do not erase successful saves', () => {
  const { open, storage, bytes } = fixture();
  const stale = open();
  const write = open();
  const newest = JSON.stringify({ [first.id]: mergeHoleRecord(null, 'ace') });
  write(progress, newest);
  assert.throws(() => stale(progress, '{}'));
  assert.equal(bytes.get(progress), newest);
  storage.setItem(LEGACY_DELIVERY_BOOK_KEY, JSON.stringify({direct: setup}));
  assert.throws(() => write(DELIVERY_BOOK_KEY, '{}'));
  assert.equal(bytes.has(DELIVERY_BOOK_KEY), false);
  const normalWrite = storage.setItem;
  storage.setItem = () => { throw Error('QuotaExceededError'); };
  assert.throws(() => write(progress, '{}'), /QuotaExceededError/);
  assert.equal(bytes.get(progress), newest);
  storage.setItem = normalWrite;
  write(progress, newest);
  const denied = courtyardWriter(COURTYARD_HOLES, progress, library, {
    get localStorage() { throw Error('SecurityError'); },
  });
  assert.throws(() => denied(progress, '{}'));
});
