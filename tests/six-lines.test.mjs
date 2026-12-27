import assert from 'node:assert/strict';
import test from 'node:test';
import {architectureHarness, havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {createYardStudy} from '../lib/yard-music.js';
import {importAcoustic} from '../lib/acoustic-foundry.js';
import {exampleYardRecording} from '../lib/yard-recording.js';
import {importLines, planLine, parseCuts, voices, readJson} from '../lib/six-lines.js';
import {YARD_BUDGET} from '../lib/yard-music-audio.js';

const shot = await exampleYardRecording(havok);
const data = {format: 'rail-golf-journey-take', version: 1, take: shot, voice: null, title: ''};
const file = {name: 'example.json', data};
test('Studio routes a Journey to its editor before the physical phrase byte guard', () => {
  for (const input of [data, shot, {...data, title: 'x'.repeat(320000)}]) {
    assert.throws(() => importAcoustic(input), /Journey.*Six Lines/);
  }
  assert.throws(() => importAcoustic({garbage: 'x'.repeat(320000)}), /bounded storage/);
});
test('six Journey inputs, independent settings and cuts survive a portable round trip', async () => {
  const s = await importLines(Array(6).fill(file), havok);
  s.cuts = 'C 0, A 9.3, F 14';
  s.lines[5].pan = 27;
  const raw = JSON.stringify(s);
  const next = await importLines([{data: readJson(raw)}], havok);
  assert.equal(next.lines.length, 6);
  assert.equal(JSON.stringify(next), raw);
  assert.deepEqual(
    parseCuts(s.cuts, 6).map((c) => c.index),
    [2, 0, 5],
  );
  assert.throws(() => parseCuts('B 1, A 0', 6));
  assert.throws(() => parseCuts('C 0', 2));
  await assert.rejects(importLines(Array(7).fill(file), havok));
  for (const update of [{start: 61}, {level: -1}, {pan: Infinity}, {voice: 'fake'}, {muted: 0}]) {
    const bad = readJson(raw);
    Object.assign(bad.lines[0], update);
    await assert.rejects(importLines([{data: bad}], havok));
  }
});
test('one altered flight rejects the batch, leaving the other inputs intact', async () => {
  const bad = structuredClone(file);
  bad.data.take.path[23].z += 0.001;
  await assert.rejects(importLines([file, bad], havok), /Line 2/);
  assert.throws(() => planLine({source: bad.data, voice: Object.keys(voices)[0]}), /Verify/);
  assert.equal((await importLines([file], havok)).lines[0].source.take, shot);
});
test('long platform rebounds fit the offline groups in all four interpretations with no dropped strikes', async () => {
  const study = createYardStudy(),
    lab = architectureHarness(study.config);
  try {
    lab.shoot({carriageMode: 'forecourt', charge: 1, railIndex: 0, yaw: 11, elevation: 72.5});
    const take = study.getSnapshot().recording;
    assert.ok(take.strikes.length > 20);
    const session = await importLines([{name: 'long.json', data: structuredClone(take)}], havok);
    for (const voice of Object.keys(voices)) {
      const {batches, duration} = planLine({...session.lines[0], voice});
      assert.ok(batches.length > 1);
      assert.ok(duration >= take.elapsed);
      assert.deepEqual(
        batches.flatMap((b) => b.notes.map((n) => n.time)),
        take.strikes.map((s) => s.time),
      );
      assert.ok(batches.every((b) => b.sources <= YARD_BUDGET.sources && b.nodes <= YARD_BUDGET.nodes));
    }
  } finally {
    study.dispose();
    lab.dispose();
  }
});

import {sixAndThreeQuarters} from '../lib/six-and-three-quarters.js';
import {planMachinery} from '../lib/six-lines.js';

test('old arrangements stay dry and new ones retain a separate Machinery level', async () => {
  const session = await importLines([file], havok);
  const legacy = structuredClone(session);
  legacy.version = 1;
  delete legacy.machinery;
  delete legacy.machineryLevel;
  const read = (data) => importLines([{data}], havok);
  const migrated = await read(legacy);
  assert.deepEqual(migrated, session);
  assert.deepEqual(planMachinery(migrated), []);
  for (const update of [
    {machinery: 'on'},
    {machineryLevel: -1},
    {machineryLevel: 101},
    {machineryLevel: NaN},
    {version: 1},
    {version: 3},
    {cues: []},
  ]) {
    await assert.rejects(read({...session, ...update}));
  }
  const wet = await read({...session, machinery: true, machineryLevel: 36, scene: 0, train: 'off'});
  const cues = planMachinery(wet);
  assert.ok(cues.length);
  assert.deepEqual(planMachinery({...wet, machineryLevel: 0}), []);
  assert.deepEqual(planMachinery({...wet, machinery: false}), []);
  const again = await read(readJson(JSON.stringify(wet)));
  assert.deepEqual(planMachinery(again), cues);
  const louder = planMachinery({...wet, machineryLevel: 72});
  assert.equal(louder[0].gain, 2 * cues[0].gain);
  const [first] = wet.lines;
  const delayed = planMachinery({...wet, lines: [{...first, start: 3, pan: -100}]});
  assert.equal(delayed[0].time, 3 + cues[0].time);
  assert.ok(delayed[0].pan < 0);
  assert.deepEqual(planMachinery({...wet, lines: [{...first, level: 0}]}), []);
});

test('the sextet keeps all attacks and one shared set of replies, even with overlapping shots', async () => {
  const s = await sixAndThreeQuarters(havok);
  assert.deepEqual(
    s.lines.map((l) => l.source.take.strikes.length),
    [24, 4, 5, 8, 7, 6],
  );
  const cues = planMachinery(s);
  assert.equal(cues.length, 38);
  assert.ok(cues.at(-1).time < 27);
  assert.ok(cues.every((c, i) => !i || c.time - cues[i - 1].time >= 0.15 - 1e-8));
  assert.deepEqual(planMachinery(await importLines([{data: readJson(JSON.stringify(s))}], havok)), cues);
  const [a, b] = s.lines;
  const only = (lines) => planMachinery({...s, lines});
  assert.deepEqual(only([a, a, a, a, a, a]), only([a]));
  assert.deepEqual(only([{...a, muted: true}, b]), only([b]));
});

test('adding one collected shot at a time uses the same entrances and pans as a batch', async () => {
  const batch = await importLines([file, file, file], havok);
  const append = await importLines([file, file], havok, 1);
  assert.deepEqual(append.lines, batch.lines.slice(1));
  await assert.rejects(importLines([file, file], havok, 5));
});
