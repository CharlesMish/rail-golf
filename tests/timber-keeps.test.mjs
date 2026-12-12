import test from 'node:test';
import assert from 'node:assert/strict';
import {createTimberKeeps, TIMBER_KEEPS_KEY} from '../lib/timber-keeps.js';
import {openTimberCard} from '../lib/open-timber.js';
import {recordLineReceipt} from '../lib/line-score.js';

const BUILD = '073a5a59bc-dirty';

function shot(station = 'gate', ending = 'ground-contact') {
  const card = openTimberCard(station);
  const ledger = [{kind: 'termination', reason: ending}];
  const points = Array.from({length: 655}, (_, i) => ({x: i / 100, y: 1, z: i / 6}));
  return {
    holeId: card.id, stationId: station, windId: card.wind.id, projectileId: 1,
    ...card.defaultShot, charge: .4051374183961, outcome: null,
    receipt: ending, ledger, lineReceipt: recordLineReceipt(ledger), points,
    contacts: ending === 'ground-contact' ? [{kind: 'first-kiss', id: 'end', point: points.at(-1)}] : [],
  };
}

function host(raw = null) {
  const storage = {
    raw, writes: 0, full: false,
    getItem(key) {assert.equal(key, TIMBER_KEEPS_KEY); return this.raw;},
    setItem(key, raw) {
      assert.equal(key, TIMBER_KEEPS_KEY);
      if (this.full) throw Error('Quota');
      this.raw = raw;
      this.writes++;
    },
  };
  return {localStorage: storage};
}

test('voluntary keeps accept a zero-claim line, preserve exact setup and bound recorded history', () => {
  const browser = host(), shelf = createTimberKeeps(browser), memory = shot();
  assert.equal(browser.localStorage.writes, 0);
  const id = shelf.keep(memory, BUILD, 'Morning flight');
  const raw = browser.localStorage.raw;
  assert.equal(shelf.keep(memory, BUILD, 'Again'), id);
  assert.equal(browser.localStorage.writes, 1);
  const [kept] = createTimberKeeps(browser).entries();
  assert.equal(kept.label, 'Morning flight');
  assert.equal(kept.id, id);
  assert.equal(kept.build, BUILD);
  assert.equal(kept.line.ledger, undefined);
  assert.equal(kept.line.lineReceipt.total, 0);
  for (const key of ['railIndex','stationId','yaw','elevation','charge']) assert.equal(kept.line[key], memory[key]);
  assert.equal(kept.line.points.length, 320);
  assert.deepEqual(kept.line.points[0], memory.points[0]);
  assert.deepEqual(kept.line.points.at(-1), memory.points.at(-1));
  memory.points[0].x = 999;
  const detached = shelf.entries();
  detached[0].line.points[0].x = -99;
  assert.deepEqual(shelf.entries(), [kept]);
  assert.equal(browser.localStorage.raw, raw);
});

test('same projectile number on a new visit cannot evict an older launch, even when all slots fill', () => {
  const browser = host();
  const a = createTimberKeeps(browser).keep(shot(), BUILD, 'One');
  const shelf = createTimberKeeps(browser);
  const b = shelf.keep(shot('lumber', 'oob'), BUILD, 'Two');
  shelf.keep({...shot(), yaw: -5}, BUILD, 'Three');
  shelf.keep({...shot(), yaw: 5}, BUILD, 'Four');
  assert.notEqual(a, b);
  assert.equal(new Set(shelf.entries().map(e => e.id)).size, 4);
  assert.equal(shelf.entries()[1].line.stationId, 'lumber');
  const raw = browser.localStorage.raw;
  assert.throws(() => shelf.keep(shot(), BUILD, 'Five'), /Remove/);
  shelf.remove('missing');
  assert.equal(browser.localStorage.raw, raw);
  shelf.remove(b);
  const fresh = createTimberKeeps(browser).entries();
  assert.equal(fresh.length, 3);
  assert.equal(fresh[0].id, a);
  assert.ok(!fresh.some(e => e.id === b));
});

test('interrupted and foreign shots, lab variations and invalid power cannot enter the public shelf', () => {
  const browser = host(), shelf = createTimberKeeps(browser);
  for (const invalid of [
    shot('gate', 'retry-interrupted'), shot('gate', 'unresolved'), {...shot(), lineReceipt: undefined},
    {...shot(), holeId: 'mill-delivery'}, {...shot(), holeId: 'open-line'}, {...shot(), stationId: 'saw'},
    {...shot(), stationId: 'lumber'}, {...shot(), windId: 'other'}, {...shot(), originX: 0},
    {...shot(), outcome: 'ace'}, {...shot(), environment: {floor:'A'}}, {...shot(), points: []},
    {...shot(), railIndex: 99}, {...shot(), charge: .3 + 1}, {...shot(), yaw: Infinity},
  ]) assert.throws(() => shelf.keep(invalid, BUILD, 'Invalid'));
  assert.equal(browser.localStorage.writes, 0);
  assert.deepEqual(shelf.entries(), []);
});

test('blocked and corrupt storage keep local copies usable without overwriting earlier bytes', () => {
  const blocked = createTimberKeeps({get localStorage(){throw Error('Blocked');}});
  blocked.keep(shot(), BUILD, 'Temporary');
  assert.match(blocked.warning(), /visit/);
  assert.equal(blocked.entries().length, 1);
  const entry = blocked.entries()[0];
  const changed = structuredClone(entry);
  changed.line.charge = .2;
  for (const raw of ['', '{bad', '{"version":2,"entries":[]}',
    JSON.stringify({version: 1, entries: [entry, entry]}),
    JSON.stringify({version: 1, entries: [changed]})]) {
    const browser = host(raw), shelf = createTimberKeeps(browser);
    shelf.remove(shelf.keep(shot(), BUILD, 'Temporary'));
    assert.equal(browser.localStorage.writes, 0);
    assert.equal(browser.localStorage.raw, raw);
    assert.match(shelf.warning(), /untouched/);
  }
});

test('stale Keep, stale Remove and failed quota writes preserve the last successful shelf', () => {
  const browser = host(), writer = createTimberKeeps(browser), stale = createTimberKeeps(browser);
  const first = writer.keep(shot(), BUILD, 'One');
  const reader = createTimberKeeps(browser);
  writer.keep(shot('lumber'), BUILD, 'Two');
  const raw = browser.localStorage.raw;
  reader.remove(first);
  stale.keep(shot(), BUILD, 'Three');
  assert.match(reader.warning(), /Another tab/);
  assert.match(stale.warning(), /Another tab/);
  browser.localStorage.full = true;
  const temporary = writer.keep(shot(), BUILD, 'Temporary');
  assert.match(writer.warning(), /visit/);
  assert.equal(writer.entries().length, 3);
  assert.equal(browser.localStorage.raw, raw);
  browser.localStorage.full = false;
  writer.remove(temporary);
  assert.equal(writer.warning(), '');
  assert.equal(browser.localStorage.writes, 3);
  assert.equal(browser.localStorage.raw, raw);
});
