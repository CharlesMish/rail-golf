// Bounded independent workshop. Original instruments and physics stay unchanged.
// Run from repo root: node docs/experiments/chamber-studio/workshop-measure.mjs
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import Havok from '@babylonjs/havok';
import {Logger,NullEngine,Scene,HavokPlugin,Vector3,PhysicsMotionType} from '@babylonjs/core';
import {instrumentWorld,importInstrument} from '../../../lib/instrument-foundry.js';
import {createWorldcraftRuntime} from '../../../lib/worldcraft-runtime.js';
import {RAIL_RULES} from '../../../lib/rail-golf-v02.js';
import {worldcraftIdentity,validateWorldcraftShot,captureWorldSnapshot,packWorldcraftLine} from '../../../lib/worldcraft-model.js';
import {performanceFromResonance} from '../../../lib/worldcraft-resonance.js';
import {counterlineVoicedImpact,captureCounterlineRecording,validateCounterlineRecording} from '../../../lib/counterline-recording.js';
import {validateInstrumentProbes} from '../../../scripts/instrument-foundry/validate.mjs';
const base=new URL('../../../',import.meta.url),out=new URL('./',import.meta.url);
const sourceSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const paths=['descending-resonance','chime-terraces','exhibition/hairpin-fable-v1'];
const entries=await Promise.all(paths.map(async path=>{
 const instrument=importInstrument(await readFile(new URL(`worlds/instruments/${path}/instrument.json`,base),'utf8'));
 const probes=validateInstrumentProbes(instrument,JSON.parse(await readFile(new URL(`worlds/instruments/${path}/probes.json`,base),'utf8')));
 return {...instrumentWorld(instrument),instrument,probes,path};
}));
const sourceFiles=['lib/worldcraft-model.js','lib/worldcraft-runtime.js','lib/worldcraft-scene.js','lib/worldcraft-resonance.js','lib/counterline-recording.js','docs/experiments/chamber-studio/workshop-measure.mjs',...paths.map(p=>`worlds/instruments/${p}/instrument.json`)];
const sourceHashes=Object.fromEntries(await Promise.all(sourceFiles.map(async file=>[file,hash(await readFile(new URL(file,base),'utf8'))])));
const havok=await Havok({wasmBinary:await readFile(new URL('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',base))});Logger.LogLevels=0;
const physical=shot=>Object.fromEntries(['world','setup','launch','contacts','samples','evidence','terminal','resonance'].map(k=>[k,shot[k]]));
const lifecycle=[];
function harness(entry,label){
 const started=performance.now(),engine=new NullEngine(),scene=new Scene(engine);scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));scene.physicsEnabled=false;
 const physics=scene.getPhysicsEngine();physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
 const runtime=createWorldcraftRuntime(scene,{world:entry.world,build:sourceSha});runtime.setDynamics(entry.profile.dynamics);
 const count=()=>({static:physics.getBodies().filter(b=>b.getMotionType()===PhysicsMotionType.STATIC).length,dynamic:physics.getBodies().filter(b=>b.getMotionType()===PhysicsMotionType.DYNAMIC).length,meshes:scene.meshes.length,materials:scene.materials.length});
 const ready=count(),buildCpuMs=performance.now()-started;let shots=0,switches=0;
 return {shoot(setup,next=entry){
  if(runtime.mode!=='build')runtime.setMode('build');
  if(worldcraftIdentity(runtime.world)!==worldcraftIdentity(next.world)){assert.ok(runtime.replaceWorld(next.world,{intent:'load'}).ok);runtime.setDynamics(next.profile.dynamics);switches++;}
  const before=count();runtime.setMode('play');assert.ok(runtime.launch(validateWorldcraftShot(next.world,setup)));assert.equal(count().dynamic,1);
  for(let i=0;i<7300&&!runtime.flight.ended;i++){runtime.beforeStep();physics._step(1/120);runtime.afterStep();}
  assert.ok(runtime.last);const last=runtime.last;runtime.clearShot();runtime.setMode('build');assert.deepEqual(count(),before);shots++;return last;
 },dispose(){runtime.dispose();const afterRuntime=count();assert.equal(afterRuntime.static+afterRuntime.dynamic,0);scene.dispose();const afterScene=count();assert.equal(afterScene.meshes+afterScene.materials,0);engine.dispose();lifecycle.push({label,instrument:entry.id,shots,switches,ready,buildCpuMs,afterRuntime,afterScene});}};
}
function summary(last,entry){
 const impacts=last.resonance.impacts.map(n=>counterlineVoicedImpact(n,entry.profile,n.normalSpeed));
 const positive=impacts.filter(n=>n.gain>0),ladder=positive.filter(n=>/^lid-/.test(n.piece)).filter((n,i,rows)=>i===0||n.piece!==rows[i-1].piece);
 const lidNumbers=ladder.map(n=>Number(n.piece.slice(4))),diffs=lidNumbers.slice(1).map((n,i)=>n-lidNumbers[i]);
 const monotone=lidNumbers.length>=3&&(diffs.every(d=>d>0)||diffs.every(d=>d<0));
 return {setup:last.setup,terminal:last.terminal,positive:positive.length,redirects:last.evidence.filter(e=>e.kind==='redirect').length,notes:positive.map(n=>n.note),pieces:positive.map(n=>n.piece),times:positive.map(n=>n.time),gains:positive.map(n=>n.gain),positions:positive.map(n=>n.point),ladder:{pieces:ladder.map(n=>n.piece),notes:ladder.map(n=>n.note),times:ladder.map(n=>n.time),monotone},physicalSHA256:hash(physical(last)),pathSHA256:hash(last.samples)};
}
function neighborhood(h,entry,setup){return [['originX',.5],['yaw',.5],['elevation',.5],['charge',.01]].flatMap(([control,step])=>[-1,1].map(sign=>{
 const candidate={...setup,[control]:Math.round((setup[control]+sign*step)*1000)/1000};
 try{validateWorldcraftShot(entry.world,candidate);}catch(error){return {control,delta:sign*step,rejected:error.message};}
 return {control,delta:sign*step,...summary(h.shoot(candidate),entry)};
}));}
const measurements=[];
for(const entry of entries.slice(0,2)){
 const h=harness(entry,'references-and-neighbors'),cases=[];
 for(const probe of entry.probes.cases){const last=h.shoot(probe.setup);cases.push({id:probe.id,kind:probe.kind,central:summary(last,entry),neighbors:neighborhood(h,entry,probe.setup)});
  if(entry.id==='descending-resonance'&&probe.id==='sparse-opening'){
   const line=packWorldcraftLine({id:'chamber-reference-descending-space',createdAt:'2026-11-29T00:00:00.000Z',worldSnapshot:captureWorldSnapshot(last.world,sourceSha),setup:last.setup,launch:last.launch,points:last.samples,events:last.evidence,contacts:last.contacts,terminal:last.terminal,performance:performanceFromResonance(last.resonance)});
   const recording=captureCounterlineRecording(line,last.resonance,entry.profile);assert.deepEqual(validateCounterlineRecording(JSON.parse(JSON.stringify(recording))),recording);
   await writeFile(new URL('workshop-fourth-phrase.json',out),JSON.stringify(recording)+'\n');
   console.log(JSON.stringify({fourthPhrase:new URL('workshop-fourth-phrase.json',out).pathname,...summary(last,entry)}));
  }
 }
 const grid=[];for(const originX of [-8,0,8])for(const yaw of [-15,0,15])for(const elevation of [5,20,40])for(const charge of [.3,.55,.8])grid.push(summary(h.shoot({railIndex:1,originX,yaw,elevation,charge}),entry));
 h.dispose();measurements.push({id:entry.id,profile:entry.profile,opening:entry.opening,cases,grid});
}
const hairpin=entries[2],h=harness(hairpin,'hairpin-original-lateral-study'),controls=[];
for(const probe of hairpin.probes.cases)controls.push({id:probe.id,kind:probe.kind,central:summary(h.shoot(probe.setup),hairpin),neighbors:neighborhood(h,hairpin,probe.setup)});
const hairpinGrid=[];
for(const originX of [-10,-5,0,5,10])for(const yaw of [-36,-24,-12,0,12,24,36])for(const elevation of [5,11,18])for(const charge of [.35,.55,.8])hairpinGrid.push(summary(h.shoot({railIndex:1,originX,yaw,elevation,charge}),hairpin));
// A smaller follow-up between coarse detents tests the narrowing western mouth.
// This is still a sampled feasibility test, not evidence that a staircase is impossible.
const focusedGrid=[];
for(const originX of [-10,-7.5,-5])for(const yaw of [10,15,20,25,30])for(const elevation of [5,7])for(const charge of [.3,.4,.6,.7,.9])focusedGrid.push(summary(h.shoot({railIndex:1,originX,yaw,elevation,charge}),hairpin));
const candidates=[...hairpinGrid,...focusedGrid].filter(r=>r.ladder.monotone).sort((a,b)=>b.ladder.pieces.length-a.ladder.pieces.length||a.positive-b.positive).slice(0,4);
const candidateNeighbors=candidates.map(row=>({central:row,neighbors:neighborhood(h,hairpin,row.setup)}));h.dispose();
// Recorded samples remain source authority even if fresh construction differs.
const histories=[];
for(const entry of entries){
 const probes=entry.probes.cases.filter(p=>p.kind==='family').slice(0,3);
 for(const probe of probes){const a=harness(entry,'fresh-'+entry.id),fresh=summary(a.shoot(probe.setup),entry);a.dispose();const b=harness(entries.find(e=>e.id!==entry.id),'switched-'+entry.id);for(const prior of entries.filter(e=>e.id!==entry.id))b.shoot(prior.opening,prior);const switched=summary(b.shoot(probe.setup,entry),entry);b.dispose();histories.push({id:entry.id,probe:probe.id,fresh,switched,physicalIdentical:fresh.physicalSHA256===switched.physicalSHA256,pitchesTimesIdentical:JSON.stringify([fresh.pieces,fresh.notes,fresh.times])===JSON.stringify([switched.pieces,switched.notes,switched.times])});}
}
for(const file of sourceFiles)assert.equal(hash(await readFile(new URL(file,base),'utf8')),sourceHashes[file]);
const report={format:'rail-golf-chamber-workshop',version:1,sourceSha,sourceHashes,authority:{solver:'Actual Havok / NullEngine',Hz:120,mass:RAIL_RULES.projectileMass,radius:RAIL_RULES.projectileRadius,gravity:RAIL_RULES.gravity,geometry:'Unchanged original instruments',audio:'Captured parameters only; not rendered or listened'},references:measurements,hairpin:{controls,grid:hairpinGrid,focusedGrid,candidateNeighbors},histories,lifecycle,limits:['Bounded sampling is not a play-frequency estimate or musical quality score','Monotone lid indices describe lateral movement, not a vertical physical staircase or a scale without intervening floor strikes','Positive gain is analysis only; original impact ledger includes all recorded physical musical impacts','No WebGL, listening, rendered frame or device-performance claim']};
await writeFile(new URL('workshop-evidence.json',out),JSON.stringify(report)+'\n');
console.log(JSON.stringify({references:measurements.map(m=>({id:m.id,cases:m.cases.map(c=>({id:c.id,notes:c.central.notes,neighborSame:c.neighbors.filter(n=>JSON.stringify(n.pieces)===JSON.stringify(c.central.pieces)).length})),grid:m.grid.length,silent:m.grid.filter(r=>r.positive===0).length,one:m.grid.filter(r=>r.positive===1).length,two:m.grid.filter(r=>r.positive===2).length})),hairpin:{grid:hairpinGrid.length,monotone:hairpinGrid.filter(r=>r.ladder.monotone).length,candidates:candidateNeighbors},histories,lifecycleCount:lifecycle.length}));
