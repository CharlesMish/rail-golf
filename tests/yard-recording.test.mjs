import assert from 'node:assert/strict';
import test from 'node:test';
import {architectureHarness,havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {RAMP_CASES} from '../scripts/exchange-yard/play-measure.mjs';
import {validateCounterlineRecording} from '../lib/counterline-recording.js';
import {OPEN_YARD} from '../lib/open-yard.js';
import {EXCHANGE_GROUND,EXCHANGE_RAMP_SOLIDS} from '../lib/places-architecture.js';
import {spatialLaunch} from '../lib/spatial-lab-session.js';
import {createYardStudy,LONG_OPENING} from '../lib/yard-music.js';
import {
  createYardShelf,exampleYardRecording,isVerifiedYardRecording,
  verifyYardRecording,YARD_LIMITS,YARD_SHELF_KEY,
} from '../lib/yard-recording.js';

function host(raw=null){
  return {localStorage:{
    raw,writes:0,blocked:false,
    getItem(key){assert.equal(key,YARD_SHELF_KEY);return this.raw;},
    setItem(key,value){
      assert.equal(key,YARD_SHELF_KEY);
      if(this.blocked)throw Error('QuotaExceededError');
      this.raw=value;this.writes++;
    },
  }};
}

const line=await exampleYardRecording(havok);
const json=JSON.stringify(line);
const clone=()=>JSON.parse(json);

test('architecture preserves every measured centre and unmerged callback at both stations',async()=>{
  const study=createYardStudy(),lab=architectureHarness(study.config),base=architectureHarness(OPEN_YARD);
  try{
    const out={...OPEN_YARD.defaultSetup,yaw:13,elevation:17,charge:1};
    for(const setup of [LONG_OPENING,out,...['grand-tour','roof-to-roof-freight','canopy-send'].map(k=>RAMP_CASES[k].setup)]){
      const reference=base.shoot(setup,{fullPath:true});
      lab.shoot(setup);
      const {capture,recording:r}=study.getSnapshot();
      assert.ok(isVerifiedYardRecording(r));
      assert.equal(r.reason,reference.record.reason);
      assert.equal(r.elapsed,reference.record.elapsed);
      assert.deepEqual(r.strikes,capture.strikes);
      assert.deepEqual(r.geometry,{ground:EXCHANGE_GROUND,solids:EXCHANGE_RAMP_SOLIDS});
      const launch=spatialLaunch(OPEN_YARD,setup);
      assert.deepEqual(r.launch,{...launch,velocity:r.launch.velocity});
      assert.deepEqual(r.path[0],{t:0,...launch.muzzle});
      assert.deepEqual(r.path.slice(1).map(p=>[p.t,p.x,p.y,p.z]),reference.path.map(p=>p.slice(0,4)));
      assert.deepEqual(r.contacts.map(c=>({
        body:'exchange-'+c.piece,time:c.time,point:Object.values(c.point),normal:Object.values(c.normal),
        incoming:Object.values(c.incoming),outgoing:Object.values(c.outgoing),
      })),reference.impacts);
      // JSON normalizes the sign of zero on some contact normals.
      const exported=JSON.parse(JSON.stringify(r));
      assert.deepEqual(await verifyYardRecording(exported,havok),exported);
      assert.throws(()=>validateCounterlineRecording(r));
      await assert.rejects(verifyYardRecording(capture,havok));
      if(setup===out)assert.equal(r.reason,'out-of-bounds');
      if(setup===LONG_OPENING){
        assert.deepEqual(line,r);
        assert.equal(r.path.length,1639);
        assert.equal(r.contacts.length,25);
        assert.equal(r.contacts.at(-1).piece,'street');
        assert.equal(r.strikes.length,12);
      }
    }
    for(const k of ['miss-over-everything','miss-short']){
      lab.shoot(RAMP_CASES[k].setup);
      assert.equal(study.getSnapshot().recording,null);
    }
    lab.session.action('retry');lab.session.fire(LONG_OPENING);
    for(let i=0;i<135;i++)lab.step();
    assert.ok(study.getSnapshot().strikes.length);
    lab.session.action('stop');
    assert.equal(study.getSnapshot().recording,null);
  }finally{lab.dispose();base.dispose();}
});

test('imports reject incompatible geometry, fabricated contacts, altered times and in-flight edits',async()=>{
  assert.ok(!isVerifiedYardRecording(clone()));
  for(const change of [
    v=>v.version++,
    v=>v.layout='other-yard',
    v=>v.geometry.solids.find(s=>s.shape==='gable').shape='box',
    v=>v.geometry.solids.find(s=>s.shape==='barrel').segments--,
    v=>v.geometry.solids.find(s=>s.shape==='wedge').d++,
    v=>v.setup.charge+=.1,
    v=>v.launch.muzzle.x++,
    v=>v.path.shift(),
    v=>v.path.pop(),
    v=>v.path[536].t+=.00001,
    v=>v.strikes[0].normalSpeed++,
    v=>v.strikes[0].note='B5',
    v=>v.strikes.pop(),
    v=>v.contacts[0].incoming.x=NaN,
    v=>v.contacts[0].normal={x:0,y:0,z:0},
    v=>v.reason='interrupted',
    v=>v.contacts=Array(YARD_LIMITS.contacts+1).fill(v.contacts[0]),
  ]){
    const copy=clone();change(copy);
    await assert.rejects(verifyYardRecording(copy,havok),/Incomplete/);
  }
  // These edits are plausible under schema checks alone. Only a fresh
  // physical comparison should authorize them for audio or film.
  for(const change of [
    v=>v.launch.velocity.y+=.01,
    v=>v.path[761].z+=.00001,
    v=>v.contacts[0].outgoing.x++,
    v=>v.contacts.pop(),
    v=>v.reason='out-of-bounds',
  ]){
    const copy=clone();change(copy);
    await assert.rejects(verifyYardRecording(copy,havok),/differs/);
  }
});

test('only explicit collection writes, one take per setup, portable import revalidates before writing',async()=>{
  const context=host(),shelf=createYardShelf(context,havok);
  assert.equal(context.localStorage.writes,0);
  assert.throws(()=>shelf.collect(clone()));
  assert.equal(shelf.collect(line),line);
  assert.equal(shelf.collect(line),line);
  assert.equal(context.localStorage.writes,1);
  const loaded=createYardShelf(context,havok).entries()[0];
  assert.ok(!isVerifiedYardRecording(loaded));
  const fresh=await verifyYardRecording(loaded,havok);
  assert.deepEqual(fresh,clone());
  assert.throws(()=>{fresh.contacts[0].point.x=4;});
  assert.throws(()=>{fresh.path[2].x=4;});
  assert.throws(()=>{fresh.geometry.solids[0].w=4;});
  const other=host(),restored=createYardShelf(other,havok);
  await assert.rejects(restored.importFile('{'));
  await assert.rejects(restored.importFile(' '.repeat(YARD_LIMITS.bytes+1)));
  await assert.rejects(restored.importFile('é'.repeat(700000)));
  assert.equal(other.localStorage.writes,0);
  const imported=await restored.importFile(json);
  assert.ok(isVerifiedYardRecording(imported));
  assert.deepEqual(imported,clone());
  const anotherBuild=clone();anotherBuild.build='1234567890';
  assert.equal(await restored.importFile(JSON.stringify(anotherBuild)),imported);
  assert.equal(other.localStorage.writes,1);
  restored.remove(line.id);
  assert.equal(createYardShelf(other,havok).entries().length,0);
});

test('corrupt, duplicate, unknown or conflicting prior data is never replaced',async()=>{
  for(const prior of ['{','{"version":2,"entries":[]}',JSON.stringify({version:1,entries:[line,line]})]){
    const context=host(prior),shelf=createYardShelf(context,havok);
    assert.match(shelf.warning(),/untouched/);
    shelf.collect(line);
    assert.equal(context.localStorage.raw,prior);
    assert.equal(context.localStorage.writes,0);
  }
  const modified=clone();modified.path[105].y++;
  const context=host(JSON.stringify({version:1,entries:[modified]})),shelf=createYardShelf(context,havok);
  await assert.rejects(verifyYardRecording(shelf.entries()[0],havok),/differs/);
  assert.throws(()=>shelf.collect(line),/preserved/);
  assert.equal(context.localStorage.writes,0);
});

test('denied storage, quota pressure and changes in other tabs preserve prior bytes and flag temporary takes',()=>{
  const disabled=createYardShelf({get localStorage(){throw Error('Denied');}},havok);
  disabled.collect(line);
  assert.match(disabled.warning(),/temporary/);
  assert.equal(disabled.entries()[0],line);
  const context=host(),a=createYardShelf(context,havok),b=createYardShelf(context,havok);
  a.collect(line);b.collect(line);
  assert.match(b.warning(),/elsewhere/);
  assert.equal(context.localStorage.writes,1);
  const bytes=context.localStorage.raw;
  context.localStorage.blocked=true;
  assert.throws(()=>a.remove(line.id),/still available/);
  const study=createYardStudy(),h=architectureHarness(study.config);
  try{
    h.shoot(OPEN_YARD.defaultSetup);
    const take=study.getSnapshot().recording;
    a.collect(take);
    assert.match(a.warning(),/temporary/);
    assert.equal(a.entries().length,2);
    a.remove(take.id);
    assert.deepEqual(a.entries(),[line]);
    assert.equal(context.localStorage.raw,bytes);
  }finally{h.dispose();}
});

test('a ninth journey leaves all eight existing entries intact',()=>{
  const context=host(),shelf=createYardShelf(context,havok);
  const study=createYardStudy(),h=architectureHarness(study.config);
  try{
    for(let yaw=-4;yaw<4;yaw++){
      h.shoot({...OPEN_YARD.defaultSetup,yaw});
      shelf.collect(study.getSnapshot().recording);
    }
    const prior=context.localStorage.raw;
    assert.throws(()=>shelf.collect(line),/eight/);
    assert.equal(context.localStorage.raw,prior);
    assert.equal(shelf.entries().length,8);
  }finally{h.dispose();}
});

test('Timber tolerates a single adjacent aim double only with identical measured physics',async()=>{
  const take=await exampleYardRecording('timber',havok);
  const adjacent=structuredClone(take);
  function next(n){
    const a=new Float64Array([n]);
    new BigUint64Array(a.buffer)[0]++;
    return a[0];
  }
  adjacent.launch.aim.z=next(take.launch.aim.z);
  assert.deepEqual(await verifyYardRecording(adjacent,havok),adjacent);
  for(const mutate of [
    r=>r.launch.aim.z=next(r.launch.aim.z),
    r=>r.launch.aim.y=next(r.launch.aim.y),
    r=>r.launch.velocity.z=next(r.launch.velocity.z),
    r=>r.path[1].z=next(r.path[1].z),
    r=>r.launch.muzzle.z=next(r.launch.muzzle.z)
  ]){
    const r=structuredClone(adjacent);mutate(r);
    await assert.rejects(verifyYardRecording(r,havok));
  }
  const exchange=clone();
  exchange.launch.aim.z=next(exchange.launch.aim.z);
  await assert.rejects(verifyYardRecording(exchange,havok));
});
