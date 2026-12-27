import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  changeYard,
  partCues,
  parseArrangement,
  preset,
  totalTime,
  trainCollision,
  catalog,
  YARDS,
} from '../lib/sextet-arrangement.js';

function open(piece) {
  return parseArrangement(JSON.stringify(piece));
}
const art = Object.fromEntries(
  Object.keys(YARDS).map((id) => [
    id,
    JSON.parse(readFileSync(new URL('../public/sextets/' + id + '.json', import.meta.url))),
  ]),
);
const attacks = ({parts}) =>
  parts.flatMap((p) => art[p.world].lines.flatMap((l) => l.notes.map((n) => n.time + l.delay + p.start)));
test('the two scores have eighteen lines, including three independent copies of Station Hours', () => {
  const air = preset('air'),
    night = preset('night');
  for (const p of [air, night]) {
    assert.deepEqual(open(p), p);
    assert.equal(trainCollision(p.parts), false);
    assert.equal(p.parts.flatMap((v) => art[v.world].lines).length, 18);
  }
  assert.equal(attacks(air).length, 97);
  assert.equal(attacks(night).length, 81);
  assert.equal(new Set(night.parts.map((p) => partCues(p).find((c) => c.layer === 'pitched').url)).size, 3);
  assert.deepEqual(
    night.parts.map((p) => p.train),
    ['freight', 'local', 'off'],
  );
  assert.deepEqual(
    night.parts.map((p) => p.world),
    ['exchange', 'exchange', 'exchange'],
  );
  assert.equal(totalTime(night.parts), 26.7);
  const copy = open(night);
  copy.parts[1].muted = true;
  copy.parts[2].pan = 100;
  assert.deepEqual(partCues(copy.parts[0]), partCues(night.parts[0]));
  assert.deepEqual(partCues(copy.parts[1]), []);
  assert.equal(totalTime(copy.parts), totalTime(night.parts));
});
test('repeated parts can even coincide, with one explicit warning for overlapping identical trains', () => {
  const a = preset('air');
  const [first, second, third] = a.parts;
  const b = changeYard(second, 'exchange', [first, third]);
  const c = changeYard(third, 'exchange', [first, b]);
  assert.deepEqual([first.train, b.train, c.train], ['freight', 'local', 'off']);
  assert.equal(trainCollision([first, b, c]), false);
  assert.equal(trainCollision([first, {...first, muted: true}, c]), false);
  assert.equal(trainCollision([first, {...first, trainLevel: 0}, c]), false);
  const copies = open({...a, parts: [first, first, first]});
  assert.equal(trainCollision(copies.parts), true);
  assert.equal(copies.parts.flatMap(partCues).filter((c) => c.layer === 'freightCall').length, 3);
  assert.equal(attacks(copies).length, 81);
  assert.equal(
    partCues({...first, whistle: false}).some((c) => c.layer === 'freightCall'),
    false,
  );
  assert.equal(
    partCues({...first, clock: false}).some((c) => c.layer === 'bell' || c.layer === 'near'),
    false,
  );
  assert.deepEqual(
    partCues({...first, scene: 0, train: 'off'}).map((c) => c.layer),
    ['pitched'],
  );
});
test('all 27 combinations keep the stem leads, printed phases and tails on the same bounded clock', () => {
  const yards = Object.keys(YARDS);
  for (const a of yards)
    for (const b of yards)
      for (const c of yards) {
        const score = preset('air');
        score.parts = score.parts.map((p, i) => ({...changeYard(p, [a, b, c][i], []), start: [0, 7.807, 36][i]}));
        const {parts} = open(score);
        const length = totalTime(parts);
        assert.ok(length <= 56.1);
        for (const p of parts) {
          const events = partCues(p);
          assert.ok(events.length > 1);
          for (const cue of events) {
            assert.ok(cue.at >= p.start && cue.at + cue.duration <= p.start + catalog[p.world].duration + 1e-6);
            assert.ok(cue.duration > 0 && cue.gain > 0 && cue.rate > 0);
            assert.ok(readFileSync(new URL('../public' + cue.url, import.meta.url)).length > 0);
          }
          const first = events.find((x) => x.layer === 'pitched');
          // Autumn's first gate strike is on the separately printed percussion stem.
          const attack = Math.min(...attacks({parts: [p]}));
          const earliest = p.world === 'autumn' ? events.find((x) => x.layer === 'percussion') : first;
          assert.ok(Math.abs(earliest.at - attack) < 0.04);
          if (p.world === 'autumn') assert.ok(Math.abs(first.at - p.start - 3.54) < 0.04);
          assert.ok(attack > p.start + (p.world === 'autumn' ? 2 : 0));
        }
      }
});
test('the three bundled camera prints have a complete monotone trace bracketing each impact', () => {
  for (const [id, {lines, basis}] of Object.entries(art)) {
    assert.equal(lines.length, 6);
    assert.equal(basis.length, 4);
    for (const l of lines) {
      assert.equal(l.path[0][0], 0);
      assert.ok(l.delay + l.path.at(-1)[0] <= catalog[id].duration);
      for (const [i, [t, x, y, hidden]] of l.path.entries()) {
        assert.ok(!i || t > l.path[i - 1][0]);
        assert.ok(x >= 0 && x <= 1000 && y >= 0 && y <= 420 && [0, 1].includes(hidden));
      }
      for (const n of l.notes) assert.ok(l.path.some(([t]) => Math.abs(t - n.time) < 0.005));
    }
  }
});
test('files can select bundled performances only, never arbitrary sources, mixer automation or physics', () => {
  const valid = preset('air');
  for (const bad of ['', null, '{', ' '.repeat(17000)]) assert.throws(() => parseArrangement(bad));
  for (const patch of [
    {start: 37},
    {start: -1},
    {start: null},
    {pan: 101},
    {pan: '0'},
    {scene: 250},
    {level: false},
    {muted: 1},
    {voice: '__proto__'},
    {world: 'other'},
    {url: 'x'},
    {wind: 'east'},
    {clock: 0},
    {whistle: null},
    {train: 'fake'},
    {trainLevel: -1},
  ]) {
    const x = preset('air');
    Object.assign(x.parts[0], patch);
    assert.throws(() => open(x));
  }
  for (const override of [
    {format: 'future'},
    {parts: valid.parts.slice(1)},
    {parts: [...valid.parts, valid.parts[0]]},
    {title: 'X'.repeat(47)},
    {title: 'two\nlines'},
    {master: 1},
    {parts: valid.parts.map((p) => ({...p, voice: 'glass'}))},
  ])
    assert.throws(() => open({...valid, ...override}));
});
