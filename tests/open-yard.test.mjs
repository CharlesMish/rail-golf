import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {RAMP_CASES, neighbours} from '../scripts/exchange-yard/play-measure.mjs';
import {PLACES_ARCHITECTURE_RAMP as baseline} from '../lib/places-architecture.js';
import {OPEN_YARD as yard, OPEN_YARD_INTENTIONS, describeOpenYard} from '../lib/open-yard.js';
import {EXCHANGE_RAMP_INTENTIONS, matchIntentions} from '../lib/exchange-yard-intentions.js';
import {createPlaygroundShelf, validPlaygroundEntry} from '../lib/playgrounds-shelf.js';
import {spatialLaunch} from '../lib/spatial-lab-session.js';
import {exchangeScore} from '../lib/open-lines.js';
import {scoreLine} from '../lib/line-score.js';

const launch = (carriageMode, yaw, elevation, charge, railIndex=1) => ({railIndex, yaw, elevation, charge, carriageMode});
const ids = record => matchIntentions(yard.intentions, record);
const fixtures = [
  ...Object.values(RAMP_CASES).filter(c => c.intention).map(c => [c.intention,c.setup]),
  ['through-the-arch',launch('freight',0,8,.8)],
  ['through-the-arch',launch('forecourt',17,13,.65,2)],
  ['through-the-arch',launch('forecourt',-17,13,.65,0)],
  ['return-ticket',launch('forecourt',0,13,.9)],
  ['freight-transfer',launch('freight',65,10,.3)],
  ['freight-transfer',launch('freight',-65,10,.2)],
];

test('all nine discoveries hold in real v4 Havok including six ordinary neighbours per example', () => {
  const h = architectureHarness(yard);
  try {
    assert.deepEqual(yard.intentions.slice(0,6).map(i=>i.id), EXCHANGE_RAMP_INTENTIONS.map(i=>i.id));
    assert.equal(OPEN_YARD_INTENTIONS.length,9);
    const found = new Set();
    for (const [id,setup] of fixtures) {
      const near = neighbours(setup);
      assert.equal(near.length,6);
      for (const shot of [setup,...near.map(n=>n.setup)]) {
        const {record} = h.shoot(shot);
        assert.ok(ids(record).includes(id),id + ' ' + JSON.stringify(shot));
        assert.equal(record.reason,'first-ground-contact');
        found.add(id);
      }
    }
    assert.deepEqual(found,new Set(yard.intentions.map(i=>i.id)));
  } finally { h.dispose(); }
});

test('the public observer preserves every sampled step, actual contacts, earlier evidence and termination', () => {
  const h = architectureHarness(yard), old = architectureHarness(baseline);
  try {
    for (const setup of [yard.defaultSetup, RAMP_CASES['grand-tour'].setup, RAMP_CASES['miss-over-everything'].setup,
      launch('freight',65,10,.3), launch('freight',0,8,.8)]) {
      const current = h.shoot(setup,{fullPath:true}), control = old.shoot(setup,{fullPath:true});
      const evidence = current.record.evidence.filter(e => !['run','clear-span'].includes(e.kind));
      assert.deepEqual({...current,record:{...current.record,evidence}},control);
      assert.ok(current.record.evidence.length - evidence.length <= 3);
    }
  } finally { h.dispose(); old.dispose(); }
});

test('a clear passage needs the whole gap. A pier brush, a street finish inside or a high lob cannot supply it', () => {
  const h = architectureHarness(yard);
  try {
    for (const [setup,lane] of [[launch('forecourt',-17,13,.65,0),0],[launch('freight',0,8,.8),1],[launch('forecourt',17,13,.65,2),2]]) {
      const {record} = h.shoot(setup);
      assert.deepEqual(ids(record),['through-the-arch']);
      assert.equal(record.evidence.find(e=>e.kind==='clear-span').lane,lane);
      assert.equal(scoreLine(record.evidence).total,0,'crossing is a discovery only');
      assert.equal(describeOpenYard(record).runDistance,0);
      assert.equal(exchangeScore(describeOpenYard(record)).total,0);
    }
    const clipped = h.shoot(launch('forecourt',12,10,.9)).record;
    assert.equal(clipped.contacts[0].body,'exchange-east-pier');
    assert.deepEqual(ids(clipped),['ring-the-wall'],'reaching the ramp and far wall cannot prove a clean passage');
    for (const name of ['miss-short','miss-wide-low','miss-over-everything']) {
      const {record} = h.shoot(RAMP_CASES[name].setup);
      assert.deepEqual(ids(record),[]);
      assert.equal(scoreLine(record.evidence).total,0);
    }
    const reverse = h.shoot(launch('freight',0,5,.5)).record;
    assert.ok(reverse.position[2]>28.5 && reverse.position[2]<41.5);
    assert.deepEqual(ids(reverse),[]);
  } finally { h.dispose(); }
});

test('wall returns distinguish the deck top from its edge. A roof touch need not be a qualified redirect', () => {
  const h = architectureHarness(yard);
  try {
    const edge = h.shoot(launch('forecourt',0,15,.85)).record;
    const top = h.shoot(launch('forecourt',0,13,.9)).record;
    assert.deepEqual(describeOpenYard(edge).redirects, describeOpenYard(top).redirects);
    assert.ok(!ids(edge).includes('return-ticket'));
    assert.ok(ids(top).includes('return-ticket'));
    const roof = h.shoot(RAMP_CASES['roof-to-roof'].setup).record;
    assert.ok(ids(roof).includes('roof-to-roof'));
    assert.ok(roof.evidence.some(e=>e.feature==='station-roof' && e.reason==='turn-too-small'));
    assert.ok(!describeOpenYard(roof).redirects.includes('Station roof'));
    const freight = h.shoot(launch('freight',-65,10,.2)).record;
    assert.ok(!ids({...freight,evidence:freight.evidence.filter(e=>e.feature!=='station-hall')}).includes('freight-transfer'));
    assert.ok(!ids({...freight,station:{...freight.station,id:'forecourt'}}).includes('freight-transfer'));
  } finally { h.dispose(); }
});

test('same-tick seams, repeated bodies, repeated callbacks and different parts of one landmark do not invent journeys', () => {
  const h = architectureHarness(yard);
  try {
    const line = h.shoot(yard.defaultSetup).record;
    const repeated = {...line,contacts:line.contacts.map(c=>({...c,count:1000})),evidence:line.evidence.concat(line.evidence)};
    assert.deepEqual(describeOpenYard(repeated),describeOpenYard(line));
    assert.equal(scoreLine(repeated.evidence).total,scoreLine(line.evidence).total);
    const contacts = (...names)=>names.map(body=>({body:'exchange-'+body,first:1,count:80,last:1}));
    for (const bodies of [['loading-ramp','far-retaining-wall'],['maintenance-canopy','station-roof'],
      ['viaduct-deck','east-pier','west-pier','east-abutment','west-abutment']]) {
      assert.deepEqual(ids({...line,contacts:contacts(...bodies),evidence:[]}),[]);
    }
    for (const reason of ['interrupted','invalid-physics','safety-timeout']) {
      assert.deepEqual(ids({...line,reason}),[]);
      assert.deepEqual(describeOpenYard({...line,reason}),{redirects:[],regions:[],discoveries:[],runDistance:0});
    }
    assert.deepEqual(ids({...line,environment:{layout:'playgrounds-exchange-yard-v3'}}),[]);
    h.session.action('retry');
    assert.ok(h.session.fire(yard.defaultSetup));
    while (!h.session.flight.evidence.some(e=>e.kind==='redirect') && !h.session.flight.ended) h.step();
    h.session.action('stop');
    assert.equal(h.session.last.reason,'interrupted');
    assert.ok(h.session.last.evidence.some(e=>e.kind==='clear-span'));
    assert.deepEqual(ids(h.session.last),[]);
  } finally { h.dispose(); }
});

test('RUN agrees with an independent step integral after confirmation and ignores all terminal and contact segments', () => {
  const h = architectureHarness(yard);
  try {
    assert.ok(h.session.fire(yard.defaultSetup));
    const f = h.session.flight;
    let previous, lastContact=-Infinity, expected=0, touched;
    f.aggregate.body.getCollisionObservable().add(()=>{ touched=true; });
    while (!f.ended) {
      touched = false;
      h.step();
      if (f.ended) break;
      if (touched) lastContact = f.elapsed;
      if (!f.evidence.some(e=>e.kind==='redirect')) continue;
      if (previous && f.elapsed-lastContact>=.1 && f.aggregate.body.getLinearVelocity().length()>=3) {
        expected += f.mesh.position.subtract(previous).length();
      }
      previous = f.mesh.position.clone();
    }
    const r = h.session.last;
    assert.equal(r.evidence.filter(e=>e.kind==='run').length,1);
    assert.ok(expected>76 && expected<77);
    assert.ok(Math.abs(describeOpenYard(r).runDistance-expected)<1e-5);
    const receipt = scoreLine(r.evidence);
    const description=describeOpenYard(r);
    assert.equal(exchangeScore(description).total,receipt.total);
    assert.equal(exchangeScore({...description,redirects:[...description.redirects,...description.redirects]}).total,receipt.total);
    assert.deepEqual([receipt.claimTotal,receipt.secondary,receipt.run],[200,50,75]);
  } finally { h.dispose(); }
});

test('new observations fit a historical Keep and Recall restores without another shot', () => {
  const h = architectureHarness(yard), contract = {...baseline.playground,station:baseline.station};
  try {
    const setup = RAMP_CASES['bring-one-home'].setup;
    const {record,path} = h.shoot(setup);
    const {x,y,z} = spatialLaunch(yard,setup).muzzle;
    const points = [[0,x,y,z], ...path.map(row=>row.slice(0,4))];
    const shelf = createPlaygroundShelf(contract,null);
    const entry = shelf.keep(record,points,'unknown');
    assert.ok(validPlaygroundEntry(JSON.parse(JSON.stringify(entry)),contract));
    assert.deepEqual(describeOpenYard(entry.record),describeOpenYard(record));
    assert.equal(record.evidence.filter(e=>e.kind==='clear-span').length,2);
    assert.deepEqual(h.session.action('recall'),setup);
    assert.equal(h.session.flight,null);
    assert.deepEqual(h.shoot(setup).record,record);
  } finally { h.dispose(); }
});
