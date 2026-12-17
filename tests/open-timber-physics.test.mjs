import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import Havok from '@babylonjs/havok';
import { Logger, VertexBuffer } from '@babylonjs/core';
import { COURTYARD_HOLES, COURTYARD_SKIP_PAD, COURTYARD_TARGETS } from '../lib/courtyard.js';
import { OPEN_TIMBER_CARDS, OPEN_TIMBER_SCENE, openTimberCard, outsideTimberRange } from '../lib/open-timber.js';
import { TIMBER_IDEAS } from '../lib/open-lines.js';
import { RAIL_RULES } from '../lib/rail-golf-v02.js';
import { REDIRECT_GATES } from '../lib/line-recognition.js';
import { recordLineReceipt, scoreLine } from '../lib/line-score.js';
import { courtyardShot } from './helpers/courtyard-physics.mjs';
import { timberFixture } from './helpers/open-timber-physics.mjs';

Logger.LogLevels = Logger.NoneLogLevel;
const hv = await Havok({ wasmBinary: await readFile(new URL('../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm', import.meta.url)) });
const setup = (railIndex, yaw, elevation, charge) => ({railIndex, yaw, elevation, charge});

function yard(t, card, options = OPEN_TIMBER_SCENE) {
  const fixture = timberFixture(hv, card, options);
  t.after(() => fixture.dispose());
  return fixture;
}

function solids(scene) {
  return scene.meshes.filter(m => m.physicsBody).map(m => ({
    name: m.name, positions: m.getVerticesData(VertexBuffer.PositionKind),
    indices: m.getIndices(), position: m.position.asArray(), rotation: m.rotationQuaternion?.asArray(),
    shape: m.physicsBody.shape.type, material: m.physicsBody.shape.material, metadata: m.metadata,
  }));
}

test('Timber Free Play retains both station transforms and production solids with all disks inactive', t => {
  assert.deepEqual(OPEN_TIMBER_CARDS.map(c => c.station.id), ['gate', 'lumber']);
  assert.throws(() => openTimberCard('saw'));
  for (const [index, card] of OPEN_TIMBER_CARDS.entries()) {
    const base = COURTYARD_HOLES[index ? 2 : 0];
    assert.equal(card.station, base.station);
    assert.deepEqual(card.defaultShot, base.defaultShot);
    assert.deepEqual(card.survey, base.survey);
    assert.equal(card.target, null);
    assert.equal(card.boost, COURTYARD_SKIP_PAD);
    assert.deepEqual(card.requiredTags, []);
    const {scene} = yard(t, card);
    const control = yard(t, {...base, target:null}, {legibility:true});
    assert.deepEqual(solids(scene), solids(control.scene));
    assert.equal(scene.meshes.filter(m => m.name.startsWith('courtyard-delivery-pad-')).length, 1);
    assert.equal(scene.getMeshByName('delivery-sky-token'), null);
    assert.equal(scene.getMeshByName('courtyard-roof-interior-safety'), null);
    assert.ok(scene.meshes.some(m => m.name.includes('loading-platform') && m.physicsBody));
    assert.ok(COURTYARD_TARGETS.every(disk => scene.getMeshByName(disk.id)?.physicsBody));
  }
});

function checkedShot(fixture, shot) {
  const result = fixture.shoot(shot);
  assert.equal(result.reason, 'ground-contact');
  assert.equal(result.point.y, RAIL_RULES.landingHeight);
  const {ledger} = result;
  assert.equal(ledger.filter(e => e.kind === 'termination').length, 1);
  for (const e of ledger.filter(e => e.kind === 'redirect')) {
    assert.ok(result.contacts.some(raw => raw.body === e.body));
    assert.ok(e.turn >= REDIRECT_GATES.minTurnDegrees && e.freeSeconds >= REDIRECT_GATES.freeSeconds);
    assert.ok(e.separation >= REDIRECT_GATES.minSeparation);
  }
  const score = scoreLine(ledger);
  assert.ok(!score.claimIds.some(id => ['seat', 'mill', 'direct', 'sky', 'switch'].includes(id)));
  assert.equal(scoreLine([...ledger, ...ledger]).total, score.total);
  const lineReceipt = recordLineReceipt(ledger);
  const discoveries = TIMBER_IDEAS.filter(idea => idea.test({lineReceipt})).map(idea => idea.id);
  return {...result, ...score, discoveries};
}

test('The same shot ends on the production swept plane without an ace, and the old long carry still wins its challenge', t => {
  const fixture = yard(t, openTimberCard('gate'));
  const carry = setup(1, 0, 42, .93);
  const open = checkedShot(fixture, carry);
  const challenge = courtyardShot(hv, COURTYARD_HOLES[0], carry);
  assert.equal(challenge.outcome, 'ace');
  // The active Delivery disk stands 7 cm higher. At this power it gives a
  // last-tick Havok contact. Both modes still use the exact same swept height.
  const passive = yard(t, {...COURTYARD_HOLES[0], target:null}, {legibility:true});
  assert.deepEqual(open.point, passive.shoot(carry).point);
  assert.equal(open.point.y, challenge.point.y);
  assert.ok(Math.abs(open.point.z - challenge.point.z) < .01);
  const higher = {...carry, charge:.94};
  assert.deepEqual(checkedShot(fixture, higher).point, courtyardShot(hv, COURTYARD_HOLES[0], higher).point);
  assert.equal(open.total, 0);
  assert.deepEqual(open.discoveries, []);
  const lob = checkedShot(fixture, setup(1, 0, 85, 1));
  assert.ok(lob.elapsed > 7);
  assert.equal(lob.runDistance, 0);
  assert.equal(lob.total, 0);
});

test('Banks require ordered real departures in each direction and a glancing collision earns nothing', t => {
  const gate = yard(t, openTimberCard('gate')), lumber = yard(t, openTimberCard('lumber'));
  const shot = setup(0, -1, 25, .93);
  const forward = checkedShot(gate, shot);
  assert.deepEqual(forward.claimIds, ['common:bank-a', 'common:bank-b', 'banks']);
  assert.deepEqual(forward.discoveries, ['banks']);
  assert.deepEqual(gate.shoot(shot).ledger, forward.ledger);
  const reverse = checkedShot(lumber, setup(2, 3, 33, .98));
  assert.deepEqual(reverse.claimIds, ['common:bank-b', 'common:bank-a', 'banks-reverse']);
  assert.deepEqual(reverse.discoveries, ['banks-reverse']);
  const glance = checkedShot(lumber, setup(0, 3, 30.5, 1));
  assert.ok(glance.contacts.some(e => e.surface === 'bank-b'));
  assert.ok(glance.ledger.some(e => e.kind === 'rejected' && e.reason === 'turn-too-small' && e.turn < 9));
  assert.equal(glance.total, 0);
  assert.deepEqual(glance.discoveries, []);
});

test('Lumber Walk distinguishes three top departures from an assembly crossing and a side-only glance', t => {
  const fixture = yard(t, openTimberCard('lumber'));
  const strict = checkedShot(fixture, setup(1, 0, 30, .46));
  assert.deepEqual(strict.claimIds, ['common:step-a', 'common:step-b', 'common:step-c', 'treads']);
  assert.deepEqual(strict.discoveries.sort(), ['cascade-line', 'treads']);
  const broad = checkedShot(fixture, setup(1, 0, 34.5, .3775));
  assert.ok(broad.claimIds.includes('cascade-line') && !broad.claimIds.includes('treads'));
  assert.deepEqual(broad.discoveries, ['cascade-line']);
  assert.ok(broad.ledger.some(e => e.kind === 'redirect' && e.feature === 'step-b' && e.surface === 'lumber'));
  const side = checkedShot(fixture, setup(1, -.5, 30, .655));
  assert.deepEqual(side.claimIds, ['common:step-c']);
  assert.deepEqual(side.discoveries, []);
});

test('One Skip is available from either end, with RUN sampled after activation', t => {
  for (const [station, shot] of [['gate', setup(1, 0, 20, .8)], ['lumber', setup(1, 16, 30, .6)]]) {
    const result = checkedShot(yard(t, openTimberCard(station)), shot);
    assert.deepEqual(result.claimIds, ['skip']);
    assert.deepEqual(result.discoveries, ['skip']);
    const activations = result.ledger.filter(e => e.kind === 'pad-activation');
    assert.equal(activations.length, 1);
    const pad = activations[0].point;
    assert.ok(Math.abs(result.point.z - pad.z) > 30);
    assert.ok(result.runDistance > 40 && result.runDistance < 65);
  }
});

test('The unchanged platform, mill and saw support independent relationships from the two public stations', t => {
  const gate = yard(t, openTimberCard('gate')), lumber = yard(t, openTimberCard('lumber'));
  const dock = checkedShot(gate, setup(1, -24, 40, .58));
  assert.deepEqual(dock.claimIds, ['common:loading-platform:-28:63', 'common:mill-wall:-35:104', 'return']);
  assert.deepEqual(dock.discoveries, ['return']);
  const roof = checkedShot(gate, setup(1, -14, 65, 1));
  assert.deepEqual(roof.claimIds, ['common:mill-roof:-29.9:104']);
  assert.deepEqual(roof.discoveries, ['roof']);
  const saw = checkedShot(lumber, setup(1, 45, 55, .56));
  assert.ok(saw.claimIds.includes('saw-mill') && !saw.claimIds.includes('return'));
  assert.deepEqual(saw.discoveries, ['saw-mill']);
  const together = checkedShot(lumber, setup(1, 45, 40, .53));
  assert.ok(together.claimIds.includes('return') && together.claimIds.includes('saw-mill'));
  assert.deepEqual(together.discoveries.sort(), ['return','saw-mill']);
});

test('Spatial exits and a real roof stall keep the original public boundaries and 13-second cutoff', t => {
  const card = openTimberCard('gate'), fixture = yard(t, card);
  assert.equal(outsideTimberRange(card, {x:50,y:-8,z:198}, 13), false);
  assert.equal(outsideTimberRange(card, {x:-50,y:1,z:-15}, 13), false);
  for (const [x,y,z] of [[50.1,0,1],[-50.1,0,1],[0,0,198.1],[0,0,-15.1],[0,-8.1,1]]) {
    assert.ok(outsideTimberRange(card,{x,y,z},1));
  }
  const exit = fixture.shoot(setup(1, 70, 15, 1));
  assert.equal(exit.reason, 'oob');
  assert.ok(exit.point.x > 50 && exit.elapsed < 2);
  const stall = fixture.shoot(setup(1, -25, 35, .79));
  assert.equal(stall.reason, 'oob');
  assert.ok(stall.elapsed > 13 && stall.elapsed < 13.01);
  assert.equal(outsideTimberRange(card, stall.point, 13), false);
  assert.ok(stall.point.y > 14 && stall.point.y < 15);
  const contacts = stall.contacts.reduce((n,e) => n + e.count, 0);
  assert.ok(contacts > 500);
  assert.deepEqual(scoreLine(stall.ledger).claimIds, ['common:mill-wall:-35:104', 'common:mill-roof:-40.1:104']);
});
