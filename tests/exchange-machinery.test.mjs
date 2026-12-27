import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {createYardStudy} from '../lib/yard-music.js';
import {contactStrike} from '../lib/worldcraft-resonance.js';
import {sceneObserver} from '../lib/scene-cues.js';
import {exchangeMachinery, machineryCues} from '../lib/exchange-machinery.js';
import {stationMachinery} from '../lib/station-machinery.js';
import {sceneLevels, scenePreferences} from '../lib/scene-mixer.js';
import {CLIPS} from '../lib/scene-bank.js';

test('old mixes opt out and only Exchange gains a separate Machinery bus', () => {
  const mix = scenePreferences({version: 1, worlds: {exchange: {gear: {on: true, level: 0.29}}}});
  assert.equal(sceneLevels(mix, 'exchange').machinery, 0);
  assert.equal(sceneLevels(mix, 'timber').machinery, undefined);
  assert.equal(sceneLevels(mix, 'autumn').machinery, undefined);
  mix.worlds.exchange.machinery.on = true;
  const levels = sceneLevels(scenePreferences(mix), 'exchange');
  assert.equal(levels.machinery, 0.72);
  assert.equal(levels.gear, 0.29);
  assert.equal(levels.near, 1);
  assert.equal(levels.freight, 1);
  const cues = stationMachinery();
  assert.ok(cues.length > 0);
  for (const [i, c] of cues.entries()) {
    assert.ok(CLIPS.exchange[c.clip]);
    assert.equal(c.layer, 'machinery');
    assert.ok(c.time < 17 && (!i || c.time - cues[i - 1].time > 0.2));
  }
});

test('new hits replace pending replies and repeated contacts cannot flood the mixer', () => {
  const cues = [],
    m = exchangeMachinery((c) => cues.push(c));
  m.contact(0, 'station-platform', 14);
  m.contact(0.16, 'station-roof', 12);
  for (let i = 0; i <= 120; i++) m.sample(0.17 + i / 120, {x: 0, y: 3});
  assert.deepEqual(cues, []);
  for (let i = 0; i < 200; i++) {
    m.contact(i + 2, 'station-roof', 8);
    m.sample(i + 2.4, {x: 3, y: 2});
  }
  assert.equal(cues.length, 48);
  assert.ok(cues.every((c) => CLIPS.exchange[c.clip] && c.rate > 0 && c.gain > 0 && c.gain < 1));
});

test('the platform and roof line answers eight accelerating gaps at their crests', () => {
  const study = createYardStudy(),
    h = architectureHarness(study.config);
  try {
    const setup = {railIndex: 0, carriageMode: 'forecourt', yaw: 11, elevation: 72.5, charge: 1};
    h.shoot(setup);
    const original = study.getSnapshot().recording;
    assert.equal(original.strikes.length, 24);
    const live = [],
      machine = exchangeMachinery((c) => live.push(c));
    const obs = sceneObserver(
      'exchange',
      () => {},
      (id, v, t) => machine.contact(t, id, v),
    );
    h.session.action('retry');
    assert.ok(h.session.fire(setup));
    const f = h.session.flight,
      body = f.aggregate.body;
    let before;
    body.getCollisionObservable().add((e) => {
      const other = e.collider === body ? e.collidedAgainst : e.collider;
      obs.contact(f.elapsed, other.transformNode.name, contactStrike(e, before).normalSpeed);
    });
    for (let n = 0; n < 7200 && !f.ended; n++) {
      before = body.getLinearVelocity().clone();
      h.step();
      if (!f.ended) machine.sample(f.elapsed, f.mesh.position);
    }
    assert.deepEqual(study.getSnapshot().recording, original);
    const planned = machineryCues(original.strikes, original.path);
    const taps = original.strikes.slice(-9);
    for (let i = 0; i < 8; i++) {
      const midpoint = (taps[i].time + taps[i + 1].time) / 2;
      for (const list of [planned, live]) {
        const inside = list.filter((c) => c.time > taps[i].time && c.time < taps[i + 1].time);
        assert.equal(inside.length, 1);
        assert.ok(Math.abs(inside[0].time - midpoint) <= 1 / 120 + 1e-6, inside[0].time + ' vs ' + midpoint);
      }
    }
    assert.ok(live.at(-1).time < taps.at(-1).time);
  } finally {
    h.dispose();
    study.dispose();
  }
});
