import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {exampleYardRecording,isVerifiedYardRecording,YARD_SHELF_KEY} from '../lib/yard-recording.js';
import {validateAcoustic} from '../lib/acoustic-foundry.js';
import {createChamberPhrase} from '../lib/chamber-model.js';
import {journeyPlan} from '../lib/journey-audio.js';
import {openJourneyVault,arrangementFile,journeyFile,VAULT_LIMITS} from '../lib/journey-vault.js';

const fixture=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const old=fixture('docs/places-in-harmony/evidence/exchange-journey.json');
const take=await exampleYardRecording(havok);
const voice='heartwood-marimba-dry-v1';
const {score}=validateAcoustic(fixture('public/play-compose/bow-and-answer.json'));
const first={phrase:score.sources[1],voice:'heartwood-muted-bronze-dry-v1',lower:true,offset:2};
const second={phrase:score.sources[0],voice:'heartwood-rosewood-dry-v1',lower:false,offset:6.4};
const mix={take,voice,slots:[first,second]};
const silent={...second,phrase:null};
const host=(text=null)=>({indexedDB:new IDBFactory(),localStorage:{getItem(key){
  assert.equal(key,YARD_SHELF_KEY);return text;
}}});
const vault=host=>openJourneyVault(host,havok);
const plan=mix=>journeyPlan({...mix,companions:mix.slots.filter(s=>s.phrase)});
const copy=o=>JSON.parse(JSON.stringify(o));

// Direct inspection of the database lets failure tests prove the browser's
// committed bytes, independently of the in-memory shelf and notifications.
function snapshot(host,write){
  return new Promise((resolve,reject)=>{
    const req=host.indexedDB.open('rail-golf:journeys:v1',1);
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('shelf','readwrite');
      const table=tx.objectStore('shelf');
      const op=write===undefined?table.get('collection'):table.put(write,'collection');
      tx.oncomplete=()=>resolve(op.result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}

test('the owner-played #120 shelf is a read-only source, never an implicit migration',async()=>{
  const legacy=JSON.stringify({version:1,entries:[old]});
  const env=host(legacy);
  let writes=0;
  env.localStorage.setItem=env.localStorage.removeItem=()=>writes++;
  const v=await vault(env);
  const [row]=v.entries();
  assert.equal(v.warning(),'');
  assert.ok(row.saved&&row.legacy&&!isVerifiedYardRecording(row.take));
  assert.equal(v.file(row.id),JSON.stringify(old));
  assert.equal((await v.open(row.id)).take.build,old.build);
  const duplicate=await v.collect(take,voice);
  assert.ok(duplicate.saved&&duplicate.legacy&&isVerifiedYardRecording(duplicate.take));
  assert.equal(duplicate.take.build,old.build);
  assert.equal((await v.importFile(JSON.stringify(old))).id,old.id);
  assert.equal(v.entries().length,1);
  await assert.rejects(v.rename(old.id,'Changed'),/read-only/);
  await assert.rejects(v.remove(old.id),/read-only/);
  assert.equal(await snapshot(env),undefined);
  assert.equal(writes,0);
});

test('collect, name, reopen and port a measured lead without changing its physical authority',async()=>{
  const env=host();
  const v=await vault(env);
  assert.equal(v.entries().length,0);
  await assert.rejects(v.collect(copy(take),voice),/Verify/);
  const [one,two]=await Promise.all([v.collect(take,voice),v.collect(take,'original')]);
  assert.equal(one.id,two.id);
  assert.equal(two.voice,voice);
  assert.equal(v.entries().length,1);
  const named=await v.rename(one.id,'  秋の庭 · bells 🎶  ');
  assert.equal(named.title,'秋の庭 · bells 🎶');
  assert.equal(v.bytes(),Buffer.byteLength(await snapshot(env)));
  const exported=v.file(named.id);
  assert.equal(exported,journeyFile(take,voice,named.title));
  const fresh=await vault(host());
  const imported=await fresh.importFile(exported);
  assert.deepEqual(imported,copy(named));
  assert.equal(fresh.file(imported.id),exported);
  assert.equal((await fresh.importFile(JSON.stringify(take))).voice,voice);
  const ordinary=await (await vault(host())).importFile(journeyFile(take,'original'));
  assert.equal(ordinary.voice,'original');
  assert.deepEqual(copy((await (await vault(env)).open(one.id)).take),copy(take));
  await v.remove(named.id);
  assert.equal((await vault(env)).entries().length,0);
});

test('arrangements own their full sources, voices, offsets and octave choices across origins',async()=>{
  const env=host();
  const v=await vault(env);
  const raw=await v.collect(take,voice);
  const mutable={...mix,slots:[{...first},{...second}]};
  const pending=v.save('Bell tower',mutable);
  mutable.slots[0].offset=57;
  const result=await pending;
  assert.equal(result.mix.slots[0].offset,2);
  assert.throws(()=>{result.mix.slots[0].phrase.name='Outside edit';},TypeError);
  assert.notEqual(result.id,raw.id);
  const text=v.file(result.id);
  assert.equal(text,arrangementFile('Bell tower',mix));
  assert.equal((await v.importFile(text)).id,result.id);
  const alternative=await v.save('Bell tower',{...mix,slots:[silent,second]});
  assert.notEqual(alternative.id,result.id);
  await v.remove(raw.id);
  const fresh=await vault(env);
  assert.equal(fresh.entries().length,2);
  const restored=await fresh.open(result.id);
  assert.deepEqual(copy(restored.mix),copy(mix));
  assert.equal(restored.take,restored.mix.take);
  assert.deepEqual((await fresh.open(alternative.id)).mix.slots[0],silent);
  const target=await vault(host());
  const imported=await target.importFile(text);
  assert.equal(target.file(imported.id),text);
  assert.notEqual(imported.id,result.id);
  assert.deepEqual(plan(imported.mix),plan(restored.mix));
  assert.equal(plan(imported.mix).sourceNodes,194);
  assert.equal(plan(imported.mix).graphNodes,464);
  assert.equal((await fresh.rename(result.id,'Second name')).id,result.id);
  assert.equal((await (await vault(env)).open(result.id)).title,'Second name');
});

test('a changed musical interpretation never replaces the capture voice',async()=>{
  const env=host();
  const v=await vault(env);
  for(const captureVoice of ['original','heartwood-marimba-damped-v1']){
    const raw=await v.collect(take,captureVoice);
    const item=await v.save('New colour',{...mix,captureVoice:raw.voice});
    await v.remove(raw.id);
    const restored=await (await vault(env)).open(item.id);
    assert.equal(restored.mix.captureVoice,captureVoice);
    assert.equal(restored.mix.voice,voice);
    const imported=await (await vault(host())).importFile(v.file(item.id));
    assert.equal(imported.mix.captureVoice,captureVoice);
    assert.equal(imported.voice,voice);
    assert.deepEqual(plan(imported.mix),plan(mix));
  }
  assert.equal(v.entries().length,2);
  assert.ok(!Object.hasOwn(JSON.parse(arrangementFile('Before voices',mix)),'captureVoice'));
});

test('three physical authorities coexist and replay from self-contained files in a fresh origin',async t=>{
  const env=host();
  const v=await vault(env);
  const archives=[];
  for(const world of ['timber','exchange','autumn']){
    const lead=await exampleYardRecording(world,havok);
    const score={...mix,take:lead,captureVoice:voice};
    const collected=await v.collect(lead,voice);
    const saved=await v.save('Bell tower',score);
    archives.push([collected,saved]);
    const recording=Buffer.byteLength(JSON.stringify(lead));
    const journey=Buffer.byteLength(v.file(collected.id));
    const arrangement=Buffer.byteLength(v.file(saved.id));
    t.diagnostic(JSON.stringify({world,recording,journey,arrangement}));
    assert.ok(journey>recording&&arrangement>journey&&arrangement<=VAULT_LIMITS.file);
  }
  const reopened=await vault(env);
  assert.equal(reopened.entries().length,6);
  assert.equal(reopened.bytes(),Buffer.byteLength(await snapshot(env)));
  t.diagnostic('Combined UTF-8 bytes '+reopened.bytes());
  const destination=await vault(host());
  for(const [collected,saved] of archives){
    const restored=await reopened.open(saved.id);
    assert.deepEqual(copy(restored.mix),copy(saved.mix));
    const imported=await destination.importFile(reopened.file(saved.id));
    assert.deepEqual(plan(imported.mix),plan(restored.mix));
    const raw=await destination.importFile(reopened.file(collected.id));
    assert.deepEqual(copy(raw.take),copy(saved.take));
    assert.ok(isVerifiedYardRecording(raw.take));
    const forged=JSON.parse(reopened.file(saved.id));
    forged.take.contacts[0].incoming.y+=0.05;
    await assert.rejects(destination.importFile(JSON.stringify(forged)));
  }
  assert.equal(destination.entries().length,6);
});

test('strict import, source validation and full graph admission precede writes',async()=>{
  const env=host();
  const v=await vault(env);
  await v.collect(take,voice);
  const before=await snapshot(env);
  const text=arrangementFile('Bell tower',mix);
  for(const mutate of [
    x=>x.version++,x=>x.format='unknown',x=>x.id='overwrite',x=>x.title='',
    x=>x.title='a'.repeat(65),x=>x.title='\n',x=>x.voice='original',x=>x.voice='__proto__',
    x=>x.captureVoice='unknown',x=>x.captureVoice=null,
    x=>x.slots.push(x.slots[0]),x=>x.slots.pop(),x=>x.slots[0].offset=-1,x=>x.slots[0].offset=61,
    x=>x.slots[0].lower=1,x=>x.slots[0].extra={},x=>x.slots[1]={...silent,voice:'unknown'},
    x=>x.slots[0].phrase.id='different',x=>x.slots[0].phrase.line.id='different',
    x=>x.slots[0].phrase.acoustics.normalSpeeds[0]++,x=>x.take.path[5].x+=0.01,
    x=>x.take.geometry.solids[0].w++,x=>x.take.contacts[0].outgoing.x+=1,
    x=>x.take.strikes[0].time++,x=>x.take.id='different',
  ]){
    const data=JSON.parse(text);
    mutate(data);
    await assert.rejects(v.importFile(JSON.stringify(data)),String(mutate));
  }
  await assert.rejects(v.importFile('broken JSON'));
  await assert.rejects(v.importFile('é'.repeat(VAULT_LIMITS.file/2+1)),/size/);
  const large=fixture('public/counterline-score/after-the-rain-owner-original.json')
    .sources.find(p=>p.line.performance.impacts.length===7);
  const dense={...mix,slots:[{...first,phrase:large},{...first,phrase:large,offset:50}]};
  assert.throws(()=>arrangementFile('Dense',dense),/Too many ringing notes/);
  await assert.rejects(v.save('Dense',dense),/Too many ringing notes/);
  const historical={...first,phrase:createChamberPhrase(first.phrase.line,null,first.phrase.name)};
  await assert.rejects(v.save('No measured speed',{...mix,slots:[historical,silent]}),/lacks measured/);
  assert.equal(await snapshot(env),before);
  assert.equal(v.entries().length,1);
  const archival={...mix,slots:[{...historical,voice:'original-v1'},silent]};
  assert.deepEqual(copy((await v.save('Original voice',archival)).mix),copy(archival));
});

test('a stale tab cannot erase a later save, including via rename or removal',async()=>{
  const env=host();
  const tab=await vault(env);
  const raw=await tab.collect(take,voice);
  const other=await vault(env);
  const renamed=await other.rename(raw.id,'Newer');
  const committed=await snapshot(env);
  const temporary=await tab.save('Waiting',mix);
  assert.match(tab.warning(),/another tab/);
  assert.ok(!temporary.saved);
  assert.equal(tab.file(temporary.id),arrangementFile('Waiting',mix));
  await assert.rejects(tab.remove(raw.id),/could not be saved/);
  await assert.rejects(tab.rename(raw.id,'Oops'),/could not be saved/);
  await tab.remove(temporary.id);
  assert.equal(await snapshot(env),committed);
  assert.equal((await (await vault(env)).open(raw.id)).title,renamed.title);
});

test('blocked storage, quota errors and abort after put keep new work explicit and recoverable',async t=>{
  const blocked=await vault({get indexedDB(){throw Error('blocked');},get localStorage(){throw Error('blocked');}});
  const item=await blocked.collect(take,voice);
  assert.ok(!item.saved);
  assert.match(blocked.warning(),/temporary/);
  assert.equal(blocked.file(item.id),journeyFile(take,voice));
  const put=IDBObjectStore.prototype.put;
  for(const fail of [
    ()=>{throw new DOMException('No space','QuotaExceededError');},
    function(...args){
      const request=put.apply(this,args);
      request.onsuccess=()=>this.transaction.abort();
      return request;
    },
  ]){
    const env=host();
    const v=await vault(env);
    const held=await v.collect(take,voice);
    const before=await snapshot(env);
    const mock=t.mock.method(IDBObjectStore.prototype,'put',fail);
    const item=await v.save('Recovered',mix);
    mock.mock.restore();
    assert.ok(!item.saved);
    assert.match(v.warning(),/temporary/);
    await assert.rejects(v.remove(held.id),/could not be saved/);
    assert.equal(await snapshot(env),before);
    assert.ok((await (await vault(env)).importFile(v.file(item.id))).saved);
  }
});

test('foreign, corrupt, oversized and conflicting snapshots survive untouched',async()=>{
  const env=host('{');
  const v=await vault(env);
  assert.match(v.warning(),/earlier Exchange/);
  const row=await v.collect(take,voice);
  assert.ok(row.saved);
  const raw=JSON.parse(await snapshot(env)).entries[0];
  for(const broken of [
    '{',JSON.stringify({version:2,entries:[]}),JSON.stringify({version:1,entries:[raw,raw]}),
    JSON.stringify({version:1,entries:[{...raw,id:'invalid'}]}),' '.repeat(VAULT_LIMITS.bytes+1),
  ]){
    await snapshot(env,broken);
    const fresh=await vault(env);
    assert.match(fresh.warning(),/temporary/);
    assert.equal((await fresh.collect(take,voice)).saved,false);
    assert.ok((await snapshot(env))===broken);
  }
  raw.take.path[50].y+=0.125;
  const conflict=JSON.stringify({version:1,entries:[raw]});
  await snapshot(env,conflict);
  const fresh=await vault(env);
  await assert.rejects(fresh.open(raw.id),/differs/);
  await assert.rejects(fresh.collect(take,voice),/different take/);
  assert.equal(JSON.parse(fresh.file(raw.id)).take.path[50].y,raw.take.path[50].y);
  assert.equal(await snapshot(env),conflict);
});

test('a conflicting stored flight cannot hide a valid earlier Exchange take',async()=>{
  const env=host();
  const fresh=await vault(env);
  await fresh.collect(take,voice);
  // A prior app on this origin subsequently saved the same physical setup.
  env.localStorage.getItem=()=>JSON.stringify({version:1,entries:[old]});
  assert.equal((await vault(env)).entries().length,1);
  const changed=JSON.parse(await snapshot(env));
  changed.entries[0].take.path[27].z-=0.01;
  const conflict=JSON.stringify(changed);
  await snapshot(env,conflict);
  const v=await vault(env);
  const [current,earlier]=v.entries();
  assert.ok(earlier.legacy&&earlier.id!==current.id);
  await assert.rejects(v.open(current.id),/differs/);
  assert.equal((await v.collect(take,voice)).id,earlier.id);
  assert.equal((await v.open(earlier.id)).take.build,old.build);
  assert.equal(v.file(earlier.id),JSON.stringify(old));
  assert.equal(await snapshot(env),conflict);
});

test('the entry ceiling never drops the oldest saved performance',async()=>{
  const env=host();
  const v=await vault(env);
  const first=await v.save('Oldest',mix);
  const row=JSON.parse(await snapshot(env)).entries[0];
  const entries=[row,...Array.from({length:VAULT_LIMITS.entries-1},(_,i)=>({
    ...row,id:'arrangement-'+crypto.randomUUID(),title:'Take '+i,
  }))];
  const full=JSON.stringify({version:1,entries});
  await snapshot(env,full);
  const filled=await vault(env);
  assert.equal(filled.bytes(),Buffer.byteLength(full));
  assert.equal((await filled.save('Oldest',mix)).id,first.id);
  await assert.rejects(filled.collect(take,voice),/full/);
  assert.ok((await snapshot(env))===full);
});

test('three measured flights round-trip, stay separate from v1, and reject a forged nested take',async()=>{
  const env=host(),v=await vault(env);
  const timber=await exampleYardRecording('timber',havok);
  const autumn=await exampleYardRecording('autumn',havok);
  const answer=(yard,offset)=>({yard,phrase:null,title:'Answer',voice,offset,lower:false,captureVoice:first.voice});
  const trio={take:timber,voice,slots:[answer(autumn,1.4),answer(timber,6)]};
  const score=source=>journeyPlan({...source,companions:source.slots});
  await v.collect(timber,voice);
  const before=await snapshot(env);
  const plan=score(trio);
  assert.equal(plan.attacks,2*timber.strikes.length+autumn.strikes.length);
  assert.equal(plan.instances[1].end,autumn.elapsed+1.4);
  assert.equal(plan.events.find(e=>e.partId==='reply-1').impact.time,timber.strikes[0].time+6);
  assert.equal(plan.duration,Math.max(plan.physicalDuration,...plan.events.map(e=>e.impact.time+e.lifetime)));
  const stale=await vault(env);
  const entry=await v.save('Courts',trio);
  assert.equal(await snapshot(env),before);
  assert.ok(v.bytes()>Buffer.byteLength(before));
  assert.equal((await stale.save('Lost race',trio)).saved,false);
  assert.match(stale.warning(),/another tab/);
  const text=v.file(entry.id);
  assert.equal(JSON.parse(text).version,2);
  const reopened=await vault(env);
  const again=await reopened.open(entry.id);
  assert.deepEqual(again.mix,copy(trio));
  assert.ok(again.mix.slots.every(s=>isVerifiedYardRecording(s.yard)));
  const fresh=await vault(host());
  const imported=await fresh.importFile(text);
  assert.equal(fresh.file(imported.id),text);
  assert.equal(score(imported.mix).sourceNodes,plan.sourceNodes);
  assert.throws(()=>score(copy(trio)),/Verify/);
  assert.throws(()=>score({...trio,slots:[answer(take,1),answer(autumn,10)]}),/ringing/);
  for(const change of [
    x=>x.version=1,
    x=>x.slots[1].yard.path[10].x+=.001,
    x=>x.slots[0].yard.contacts[0].incoming.z++,
    x=>x.slots[0].yard.geometry.sha256='fake',
    x=>x.slots[0].phrase=first.phrase,
    x=>x.slots[0].captureVoice='invented',
    x=>x.slots[1].voice='original-v1',
    x=>x.slots[0].offset=-1
  ]){
    const bad=JSON.parse(text);change(bad);
    await assert.rejects(fresh.importFile(JSON.stringify(bad)));
    assert.equal(fresh.entries().length,1);
  }
  const mixed={...trio,slots:[first,answer(timber,3)]};
  assert.deepEqual((await fresh.importFile(arrangementFile('Mixed',mixed))).mix,copy(mixed));
  await reopened.remove(timber.id);
  assert.deepEqual((await (await vault(env)).open(entry.id)).mix,copy(trio));
});
