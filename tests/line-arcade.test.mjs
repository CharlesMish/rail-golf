import assert from 'node:assert/strict';
import test from 'node:test';
import {architectureHarness,havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {RAMP_CASES} from '../scripts/exchange-yard/play-measure.mjs';
import {timberFixture} from './helpers/open-timber-physics.mjs';
import {exchangeArcade,timberArcade} from '../lib/line-arcade.js';
import {exchangeScore} from '../lib/open-lines.js';
import {recordLineReceipt} from '../lib/line-score.js';
import {OPEN_YARD,describeOpenYard} from '../lib/open-yard.js';
import {OPEN_TIMBER_SCENE,openTimberCard} from '../lib/open-timber.js';

const launch=(yaw,elevation,charge,carriageMode='forecourt')=>({railIndex:1,yaw,elevation,charge,carriageMode});
const ramp=name=>RAMP_CASES[name].setup;
function yard(t) {
  const h=architectureHarness(OPEN_YARD);
  t.after(()=>h.dispose());
  return h;
}

function verifyScore(score) {
  assert.equal(score.total,score.claimTotal+score.run+score.secondary);
  assert.equal(score.claimTotal,score.awards.reduce((sum,a)=>sum+a.points,0));
  const order=score.awards.map(a=>a.evidence.at(-1));
  assert.deepEqual(order,order.toSorted((a,b)=>a-b));
  assert.deepEqual(score.claimIds,[...new Set(score.awards.map(a=>a.id))]);
}

test('Timber captions preserve placeholder-v5 across an open carry, lob, return, two short bank turns, a roof stall and three treads',t=>{
  for(const [station,lines] of [
    ['gate',[
      [1,0,42,.93,0], [1,0,85,1,0], [1,-24,40,.58,550,'Mill return'],
      [0,-1,25,.93,850,'Bank A → B'], [1,-25,35,.79,250,'Mill roof'],
    ]],
    ['lumber',[
      [0,3,30.5,1,0], [1,0,30,.46,1125,'Tread run'], [1,45,40,.53,850,'Saw → mill'],
    ]],
  ]) {
    const f=timberFixture(havok,openTimberCard(station),OPEN_TIMBER_SCENE);
    t.after(()=>f.dispose());
    for(const [railIndex,yaw,elevation,charge,total,label] of lines) {
      const {ledger,contacts,elapsed}=f.shoot({railIndex,yaw,elevation,charge});
      const copy=structuredClone(ledger),old=recordLineReceipt(ledger);
      const receipt=timberArcade(ledger);
      verifyScore(receipt);
      assert.equal(receipt.total,total);
      assert.equal(receipt.awards.at(-1)?.label,label);
      assert.equal(receipt.ruleSet,'placeholder-v5');
      for(const key of ['ruleSet','total','claimIds','uniqueFeatureCount','secondary','run','runDistance'])
        assert.deepEqual(receipt[key],old[key]);
      assert.deepEqual(ledger,copy);
      if(elapsed>13) {
        assert.ok(contacts.reduce((sum,c)=>sum+c.count,0)>500);
        assert.equal(receipt.awards.length,2);
        assert.equal(receipt.run,0);
      }
      const steps=ledger.map((_,i)=>timberArcade(ledger.slice(0,i+1)).total);
      assert.deepEqual(steps,steps.toSorted((a,b)=>a-b));
    }
  }
});

const comparisons=[
  // Real launch, previous score, arcade score, gap, strongest journey.
  [ramp('miss-short'),0,0,false],
  [ramp('miss-over-everything'),0,0,false],
  [launch(0,8,.8,'freight'),0,150,true],
  [launch(12,10,.9),350,350,false],
  [ramp('opening'),325,475,true],
  [ramp('canopy-send'),450,700,false,'canopy-send'],
  [ramp('roof-to-roof'),350,350,false],
  [ramp('roof-to-roof-freight'),475,825,false,'roof-to-roof'],
  [launch(65,10,.3,'freight'),425,725,false,'freight-transfer'],
  [ramp('bring-one-home'),350,900,true,'round-trip'],
  [launch(0,15,.85),475,625,true],
  [launch(0,13,.9),550,1100,true,'return-ticket'],
  [ramp('grand-tour'),850,1400,true,'return-ticket'],
];

test('Exchange rewards a measured gap once and one journey without increasing RUN or VARIETY',t=>{
  const h=yard(t);
  for(const [setup,before,after,gap,link] of comparisons) {
    const {record}=h.shoot(setup);
    const copy=structuredClone(record);
    const old=exchangeScore(describeOpenYard(record)),score=exchangeArcade(record);
    verifyScore(score);
    assert.equal(old.ruleSet,'placeholder-v5');
    assert.equal(score.ruleSet,'exchange-arcade-v1');
    assert.equal(old.total,before);
    assert.equal(score.total,after);
    assert.equal(score.claimIds.includes('arch'),gap);
    assert.deepEqual(score.awards.filter(a=>a.tier==='SIGNATURE').map(a=>a.id),link?[link]:[]);
    for(const key of ['run','runDistance','secondary','uniqueFeatureCount'])assert.equal(score[key],old[key]);
    assert.deepEqual(record,copy);
    const repeated={...record,evidence:record.evidence.concat(record.evidence),
      contacts:record.contacts.map(c=>({...c,count:1000}))};
    assert.deepEqual(exchangeArcade(repeated).awards,score.awards);
    assert.equal(exchangeArcade(repeated).total,after);
  }
});

test('The same physical shot can earn a notebook roof touch but no roof route. Stronger evidence earns the route only once',t=>{
  const h=yard(t);
  const glance=h.shoot(ramp('roof-to-roof')).record;
  assert.ok(describeOpenYard(glance).discoveries.includes('Roof to roof'));
  assert.ok(glance.evidence.some(e=>e.reason==='turn-too-small'&&e.feature==='station-roof'));
  assert.ok(!exchangeArcade(glance).claimIds.includes('roof-to-roof'));
  const both=h.shoot(launch(41,15,.65)).record;
  const labels=describeOpenYard(both).discoveries;
  assert.ok(labels.includes('Canopy send')&&labels.includes('Roof to roof'));
  const score=exchangeArcade(both);
  assert.ok(score.claimIds.includes('roof-to-roof'));
  assert.ok(!score.claimIds.includes('canopy-send'));
  assert.equal(score.awards.at(-1).label,'Railway deck');
});

test('Wrong layout, interrupted shots, missing evidence and damaged passage or departure observations cannot manufacture awards',t=>{
  const h=yard(t);
  const r=h.shoot(launch(0,13,.9)).record;
  for(const rejected of [
    {...r,environment:{layout:'playgrounds-exchange-yard-v3'}},
    {...r,endEnvironment:{layout:'playgrounds-exchange-yard-v3'}},
    {...r,station:{...r.station,id:'freight'}},
    {...r,evidence:[]},
    {...r,reason:'interrupted'}, {...r,reason:'invalid-physics'}, {...r,reason:'safety-timeout'},
  ])assert.equal(exchangeArcade(rejected).total,0);
  for(const bad of [{lane:3},{entered:-1},{exited:100},{exited:0},{toward:'east'}]) {
    const altered={...r,evidence:r.evidence.map(e=>e.kind==='clear-span'?{...e,...bad}:e)};
    assert.equal(exchangeArcade(altered).total,550);
  }
  const wall='far-retaining-wall';
  for(const bad of [{turn:8},{freeSeconds:0},{separation:0},{body:'exchange-loading-ramp'}]) {
    const altered={...r,evidence:r.evidence.map(e=>e.feature===wall?{...e,...bad}:e)};
    assert.ok(!exchangeArcade(altered).claimIds.includes('return-ticket'));
  }
  const empty=exchangeArcade({...r,contacts:[]});
  assert.equal(empty.total,150);
  assert.equal(empty.run,0);
  assert.equal(empty.secondary,0);
});

test('Per-step live scores never fall and agree with completed receipts. Stop discards the provisional tally',t=>{
  const h=yard(t);
  for(const setup of [ramp('opening'),ramp('grand-tour'),ramp('bring-one-home'),launch(41,15,.65),launch(65,10,.3,'freight')]) {
    h.session.action('retry');
    assert.ok(h.session.fire(setup));
    let previous=0;
    const f=h.session.flight;
    for(let i=0;i<7300&&!f.ended;i++) {
      h.step();
      const live=exchangeArcade(f,true);
      assert.ok(live.total>=previous);
      previous=live.total;
    }
    assert.ok(previous>0&&f.ended);
    assert.deepEqual(exchangeArcade(f,true),exchangeArcade(h.session.last));
  }
  h.session.action('retry');
  h.session.fire(ramp('opening'));
  const f=h.session.flight;
  while(!f.ended&&!f.evidence.some(e=>e.kind==='redirect'))h.step();
  assert.ok(exchangeArcade(f,true).total>0);
  h.session.action('stop');
  assert.equal(exchangeArcade(f,true).total,0);
  assert.equal(exchangeArcade(h.session.last).total,0);
});
