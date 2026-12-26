import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {AUTUMN_V3 as court} from '../lib/autumn-v3.js';
import {createPlaygroundShelf,validPlaygroundEntry} from '../lib/playgrounds-shelf.js';
import {architectureHarness,havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {courtLink,readCourtLaunch,newDiagonal,windAtAim,APRON_DIRECTIONS,autumnWeather,apronComponent} from '../lib/autumn-wind.js';
import {solveAutumnJourney,exampleYardRecording,verifyYardRecording,inspectYardRecording,isVerifiedYardRecording} from '../lib/yard-recording.js';
import {openJourneyVault,journeyFile,arrangementFile} from '../lib/journey-vault.js';
import {journeyPlan} from '../lib/journey-audio.js';
import {journeyPanel,journeyFrame} from '../lib/journey-film.js';

const aim={carriageMode:'approach',railIndex:1,yaw:14.2,elevation:28.9,charge:.59};
const calm=await solveAutumnJourney(aim,'still',havok);
const se=await solveAutumnJourney(aim,'southeast',havok);
const v='heartwood-muted-bronze-dry-v1';
const host=()=>({indexedDB:new IDBFactory(),localStorage:{getItem:()=>null}});
async function bytes(db){
 const request=db.open('rail-golf:journeys:v1',1);
 return new Promise((resolve,reject)=>{
   request.onerror=()=>reject(request.error);
   request.onsuccess=()=>{
     const tx=request.result.transaction('shelf'),s=tx.objectStore('shelf');
     const reads=['collection','ensembles-v2','weather-v3'].map(k=>s.get(k));
     tx.oncomplete=()=>{request.result.close();resolve(reads.map(r=>r.result))};
   };
 });
}
test('still uses the existing format and the force stays in the approach',()=>{
 assert.equal(calm.version,2);assert.equal('weather' in calm,false);
 assert.equal(autumnWeather('still'),null);
 assert.throws(()=>autumnWeather('random'));
 const q={x:1,y:6,z:9};
 for(const p of [{z:20},{z:57},{y:1},{y:31},{x:34},{x:-34},{z:-1}])assert.equal(apronComponent({...q,...p},1.25),0);
 assert.equal(apronComponent(q,1.25),1.25);
 assert.equal(apronComponent({...q,z:18},1.25),.625);
});
test('every named wind verifies from a JSON copy, including the last Film sample',async()=>{
 const ids=new Set([calm.id]);
 for(const preset of Object.keys(APRON_DIRECTIONS)){
  const a=await solveAutumnJourney(aim,preset,havok);
  const data=JSON.parse(JSON.stringify(a));
  assert.equal(isVerifiedYardRecording(data),false);assert.throws(()=>journeyPanel(data));
  const b=await verifyYardRecording(data,havok);
  assert.deepEqual(b,data);assert.equal(b.version,3);assert.equal(b.weather.preset,preset);
  assert.equal(ids.has(b.id),false);ids.add(b.id);
  assert.notDeepEqual(b.path,calm.path);
  const panel=journeyPanel(b);
  assert.equal(panel.objects.length,49);
  for(const p of b.path){const c=journeyFrame(panel,p.t).centre;assert.deepEqual([c.x,c.y,c.z],[p.x,p.y,p.z])}
  assert.equal(journeyFrame(panel,b.elapsed).count,b.strikes.length);
  assert.equal(journeyPlan({take:b,voice:v,companions:[]}).events.length,b.strikes.length);
 }
});
test('an interior-only flight has the same positions, contacts and notes',async()=>{
 const a={carriageMode:'ridge',railIndex:1,yaw:13,elevation:27,charge:.50};
 const x=await solveAutumnJourney(a,'still',havok),y=await solveAutumnJourney(a,'southeast',havok);
 assert.ok(x.path.every(p=>p.z>=20));
 for(const k of ['path','contacts','strikes','launch','reason'])assert.deepEqual(x[k],y[k]);
 assert.notEqual(x.id,y.id);
});
test('invalid or downgraded weather and forged paths never enter the vault',async()=>{
 const vault=await openJourneyVault(host(),havok);
 for(const change of [x=>x.weather.profile='future',x=>x.weather.preset='still',x=>x.weather.extra=1,x=>x.version=2,
  x=>delete x.weather,x=>x.world='timber',x=>x.id+='x',x=>x.setup.charge=.6,x=>x.contacts[0].point.y+=1,x=>x.path[23].x+=.01,
  x=>{x.weather.preset='east';x.id=x.id.replace('southeast','east')} ]){
  const bad=structuredClone(se);change(bad);
  await assert.rejects(vault.importFile(JSON.stringify(bad)));
 }
 assert.throws(()=>inspectYardRecording({...calm,weather:se.weather}));
 assert.equal(vault.entries().length,0);
});
test('wind takes and arrangements live in their own key, re-open and preserve old bytes',async()=>{
 const h=host(),vault=await openJourneyVault(h,havok);
 const old=await exampleYardRecording('exchange',havok),mill=await exampleYardRecording('timber',havok);
 await vault.collect(calm,v);await vault.collect(old,v);await vault.collect(mill,v);
 const mix=yard=>({take:old,voice:v,slots:[{yard,title:'Across',voice:v,phrase:null,offset:.75,lower:false},{phrase:null,voice:v,offset:0,lower:false}]});
 await vault.save('Original',mix(mill));
 const before=await bytes(h.indexedDB);
 assert.ok(before[0]&&before[1]&&!before[2]);
 const w=await vault.importFile(journeyFile(se,v,'Angled wind'));
 assert.throws(()=>arrangementFile('Crowded',mix(se)),/Too many ringing notes/);
 const spaced=mix(await solveAutumnJourney(aim,'east',havok));
 const m=await vault.importFile(arrangementFile('Reply',spaced));
 const after=await bytes(h.indexedDB);
 assert.deepEqual(after.slice(0,2),before.slice(0,2));assert.equal(JSON.parse(after[2]).entries.length,2);
 const next=await openJourneyVault(h,havok);
 assert.equal(next.entries().length,6);
 for(const r of next.entries())assert.ok(isVerifiedYardRecording((await next.open(r.id)).take));
 assert.deepEqual((await next.open(w.id)).take,JSON.parse(JSON.stringify(se)));
 const reply=(await next.open(m.id)).mix.slots[0].yard;
 assert.equal(journeyPanel(reply).path.points.length,spaced.slots[0].yard.path.length);
 await next.remove(w.id);await next.remove(m.id);
 assert.deepEqual(await bytes(h.indexedDB),before);
});
test('concurrent weather-only write cannot be silently overwritten',async()=>{
 const h=host(),a=await openJourneyVault(h,havok),b=await openJourneyVault(h,havok);
 await a.collect(se,v);const other=await b.collect(calm,v);
 assert.equal(other.saved,false);assert.match(b.warning(),/another tab/);
 assert.equal((await openJourneyVault(h,havok)).entries()[0].id,se.id);
});

test('Autumn Resonance locks the choice at launch and keeps the previous take when choosing again',async()=>{
 const {createYardStudy}=await import('../lib/yard-music.js');
 const study=createYardStudy('autumn'),rig=architectureHarness(study.config);
 try{
  assert.equal((rig.world.environment.snapshot().wind??'still'),'still');
  rig.shoot(aim);
  assert.deepEqual(study.getSnapshot().recording.path,calm.path);
  assert.throws(()=>rig.world.environment.setControl('wind','storm'));
  rig.world.environment.setControl('wind','southeast');
  assert.equal(study.getSnapshot().recording.version,2);
  const unsub=study.subscribe(()=>{if(study.getSnapshot().live)rig.world.environment.setControl('wind','west')});
  rig.shoot(aim);unsub();
  const r=study.getSnapshot().recording;
  assert.equal(r.weather.preset,'southeast');
  assert.deepEqual(rig.session.last.environment,rig.session.last.endEnvironment);
  assert.deepEqual(r.path,se.path);
  rig.world.environment.setControl('wind','still');assert.equal(study.getSnapshot().recording,r);
  rig.shoot(aim);assert.deepEqual(study.getSnapshot().recording.path,calm.path);
 }finally{rig.dispose();study.dispose()}
});

test('the public shelf restores calm and crosswind lines from JSON at full simulation precision',()=>{
 const rig=architectureHarness(court);
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const contract={...court.playground,station:court.station};
 const shelf=()=>createPlaygroundShelf(contract,storage);
 const env=rig.world.environment;
 try{
   const shots=[];
   for(const wind of ['still','southeast']){
     env.setControl('wind',wind);
     const shot=rig.shoot(aim,{fullPath:true});
     shots.push(shot);
     const path=[[0,...Object.values(calm.launch.muzzle)],...shot.path.filter((_,i)=>i%12===11||i===shot.path.length-1).map(p=>p.slice(0,4))];
     const entry=shelf().keep(shot.record,path,'unknown');
     assert.ok(validPlaygroundEntry(entry,contract));
     assert.deepEqual(shot.path.map(p=>p.slice(0,4)),(wind==='still'?calm:se).path.slice(1).map(p=>[p.t,p.x,p.y,p.z]));
   }
   const [old,line]=shelf().entries();
   assert.deepEqual(old.record.environment,{layout:court.playground.layout});
   for(const [i,item] of [old,line].entries()){
     env.setControl('wind','west');
     const {record}=JSON.parse(JSON.stringify(item));
     env.restore(record.environment);
     assert.deepEqual(rig.shoot(record.setup,{fullPath:true}),shots[i]);
     assert.deepEqual(rig.shoot(record.setup,{fullPath:true}),shots[i]);
     env.setControl('wind','northwest');
     const setup=rig.session.action('recall');
     assert.deepEqual(env.snapshot(),record.environment);
     assert.deepEqual(rig.shoot(setup,{fullPath:true}),shots[i]);
   }
   rig.session.action('reset');
   assert.deepEqual(env.snapshot(),old.record.environment);
   for(const wind of ['still','unknown',0,'__proto__']){
     const bad=structuredClone(line);
     bad.record.environment.wind=wind;
     assert.equal(validPlaygroundEntry(bad,contract),false);
     assert.throws(()=>env.restore(bad.record.environment));
   }
   const corrupt=structuredClone(line);
   corrupt.record.endEnvironment.wind='east';
   assert.equal(validPlaygroundEntry(corrupt,contract),false);
   assert.throws(()=>env.restore({...line.record.environment,windProfile:'future'}));
   assert.throws(()=>env.restore({...line.record.environment,x:12}));
 }finally{rig.dispose()}
});

test('compass push rotates with the launcher and view handoffs preserve precise controls',()=>{
 const setup={...aim,yaw:13.1241521,charge:.553129};
 assert.deepEqual(windAtAim('southeast',0),{right:.95,forward:-1.25});
 assert.ok(Math.abs(windAtAim('east',90).forward-1.6)<1e-12);
 for(const preset of Object.keys(APRON_DIRECTIONS)){
   const original=courtLink('/autumn-court',setup,preset);
   assert.deepEqual(readCourtLaunch(original.slice(original.indexOf('?')),court),{wind:preset,setup});
   const next=newDiagonal(preset);
   assert.notEqual(preset,next);assert.notEqual(APRON_DIRECTIONS[next].z,0);
 }
 assert.deepEqual(readCourtLaunch('?wind=southeast&line=gate',court),{wind:'southeast',setup:aim});
 for(const q of ['?wind=storm','?wind=east&wind=west','?line=gate&line=gate','?line=unknown,1,1,1,1',
   '?line=approach,1,NaN,20,.5','?line=approach,1.1,0,20,.5','?line=grove,0,12,20,2'])assert.equal(readCourtLaunch(q,court),null);
});

test('the earlier Three Eaves format is remeasured before admission',async()=>{
 const east=await solveAutumnJourney(aim,'east',havok);
 const old={format:'three-eaves-v1',court:court.playground.layout,field:'gate-apron-v1',hz:120,
   build:'eda7d1e1e900bc3db7781568a24cd26581863615',drift:1,aim,
   evidence:[east.reason,east.path.map(p=>[p.t,p.x,p.y,p.z]),east.strikes.map(s=>[s.piece,s.time,s.hz])]};
 const vault=await openJourneyVault(host(),havok);
 await assert.rejects(vault.importFile(JSON.stringify({...old,drift:-1})));
 assert.deepEqual((await vault.importFile(JSON.stringify(old))).take,east);
});

test('a three-world arrangement round-trips with the windy reply at its chosen entrance',async()=>{
 const h=host(),vault=await openJourneyVault(h,havok);
 const lead=await exampleYardRecording('exchange',havok),timber=await exampleYardRecording('timber',havok);
 const east=await solveAutumnJourney(aim,'east',havok);
 const slots=[timber,east].map((yard,i)=>({yard,title:'',voice:'heartwood-marimba-damped-v1',offset:1.25+i*1.5,phrase:null,lower:false}));
 const mix={take:lead,voice:'heartwood-marimba-damped-v1',slots};
 const row=await vault.importFile(arrangementFile('Across the gate',mix));
 const reopened=await (await openJourneyVault(h,havok)).open(row.id);
 // JSON represents contact normals of -0 as 0. Compare against the serialized input.
 assert.deepEqual(reopened.mix,JSON.parse(JSON.stringify(mix)));
 const score=journeyPlan({take:reopened.take,voice:reopened.voice,companions:reopened.mix.slots});
 assert.deepEqual(score.events.filter(e=>e.sourceId===east.id).map(e=>e.impact.time),east.strikes.map(s=>s.time+2.75));
});
