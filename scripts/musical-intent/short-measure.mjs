// Reply Benches: bounded actual-Havok study, not a musical-quality score.
// Run from the repository root: node scripts/musical-intent/short-measure.mjs
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import Havok from '@babylonjs/havok';
import {Logger,NullEngine,Scene,HavokPlugin,Vector3,PhysicsMotionType} from '@babylonjs/core';
import {instrumentWorld,importInstrument} from '../../lib/instrument-foundry.js';
import {createWorldcraftRuntime} from '../../lib/worldcraft-runtime.js';
import {RAIL_RULES} from '../../lib/rail-golf-v02.js';
import {worldcraftIdentity,validateWorldcraftShot,captureWorldSnapshot,packWorldcraftLine} from '../../lib/worldcraft-model.js';
import {performanceFromResonance} from '../../lib/worldcraft-resonance.js';
import {counterlineRecordedImpacts,counterlineVoicedImpact,captureCounterlineRecording,validateCounterlineRecording} from '../../lib/counterline-recording.js';
import {ensembleAttackOverlap} from '../../lib/counterline-ensemble.js';
import {validateInstrumentProbes,measureInstrument} from '../instrument-foundry/validate.mjs';

const root=new URL('../../',import.meta.url),out=new URL('docs/experiments/musical-intent/short-contributions/',root);
const startingSha='1605088c9d13642a78e2d2fd6851e74391ae188c';
const sourceSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
const read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const paths={candidate:'worlds/instruments/reply-benches-v1/instrument.json',control:'docs/experiments/musical-intent/short-contributions/wall-only-control.json',descending:'worlds/instruments/descending-resonance/instrument.json',exchange:'worlds/instruments/exhibition/exchange/instrument.json',hairpin:'worlds/instruments/exhibition/hairpin-fable-v1/instrument.json',arc:'worlds/instruments/exhibition/antiphonal-arc-v1/instrument.json',terraces:'worlds/instruments/chime-terraces/instrument.json'};
const entries={};for(const [id,path]of Object.entries(paths)){const definition=importInstrument(await readFile(new URL(path,root),'utf8'));entries[id]={...instrumentWorld(definition),definition};}
const probes=validateInstrumentProbes(entries.candidate.definition,await read('worlds/instruments/reply-benches-v1/probes.json'));
const sourceFiles=['scripts/musical-intent/short-measure.mjs','lib/worldcraft-model.js','lib/worldcraft-runtime.js','lib/worldcraft-scene.js','lib/worldcraft-resonance.js','lib/counterline-recording.js','scripts/instrument-foundry/validate.mjs',...Object.values(paths),'worlds/instruments/reply-benches-v1/probes.json'];
const sourceHashes=Object.fromEntries(await Promise.all(sourceFiles.map(async path=>[path,hash(await readFile(new URL(path,root),'utf8'))])));
const havok=await Havok({wasmBinary:await readFile(new URL('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',root))});Logger.LogLevels=0;
const physical=shot=>Object.fromEntries(['world','setup','launch','contacts','samples','evidence','terminal','resonance'].map(k=>[k,shot[k]]));
const vec=v=>v?{x:v.x,y:v.y,z:v.z}:null;
const lifecycle=[];
function harness(entry,label){
 const start=performance.now(),engine=new NullEngine(),scene=new Scene(engine);scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));scene.physicsEnabled=false;
 const physics=scene.getPhysicsEngine();physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
 // Counts calls to the real scene builder; this is not a rendered shadow map.
 const casters=new Set(),shadows={addShadowCaster:m=>casters.add(m),removeShadowCaster:m=>casters.delete(m),getShadowMap:()=>({renderList:[...casters]})};
 const runtime=createWorldcraftRuntime(scene,{world:entry.world,build:sourceSha,shadows});runtime.setDynamics(entry.profile.dynamics);
 const count=()=>({staticBodies:physics.getBodies().filter(b=>b.getMotionType()===PhysicsMotionType.STATIC).length,dynamicBodies:physics.getBodies().filter(b=>b.getMotionType()===PhysicsMotionType.DYNAMIC).length,meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length,registeredShadowCasters:casters.size});
 const ready=count(),buildCpuMs=performance.now()-start;let shots=0;const switches=[];
 return {shoot(setup,next=entry){
  if(runtime.mode!=='build')runtime.setMode('build');
  if(worldcraftIdentity(runtime.world)!==worldcraftIdentity(next.world)){const start=performance.now();assert.ok(runtime.replaceWorld(next.world,{intent:'load'}).ok);runtime.setDynamics(next.profile.dynamics);switches.push({instrument:next.id,rebuildCpuMs:performance.now()-start,ready:count()});}
  const before=count();runtime.setMode('play');assert.ok(runtime.launch(validateWorldcraftShot(next.world,setup)));const active=count();assert.equal(active.dynamicBodies,1);
  const callbacks=[],body=runtime.flight.aggregate.body;let incoming=null;
  body.getCollisionObservable().add(event=>{const other=event.collider===body?event.collidedAgainst:event.collider;callbacks.push({time:runtime.flight.elapsed,body:other.transformNode.name,point:vec(event.point),normal:vec(event.normal),incoming,outgoing:vec(body.getLinearVelocity()),impulse:event.impulse,type:event.type});});
  const start=performance.now();for(let i=0;i<7300&&!runtime.flight.ended;i++){incoming=vec(body.getLinearVelocity());runtime.beforeStep();physics._step(1/120);runtime.afterStep();}
  assert.ok(runtime.last);const last=runtime.last,cpuMs=performance.now()-start;runtime.clearShot();runtime.setMode('build');const reset=count();assert.deepEqual(reset,before);shots++;return {last,callbacks,active,reset,acceleratedCpuMs:cpuMs};
 },dispose(){runtime.dispose();const afterRuntime=count();assert.equal(afterRuntime.staticBodies+afterRuntime.dynamicBodies+afterRuntime.registeredShadowCasters,0);scene.dispose();const afterScene=count();assert.equal(afterScene.meshes+afterScene.materials,0);engine.dispose();lifecycle.push({label,instrument:entry.id,shots,switches,ready,buildCpuMs,afterRuntime,afterScene});}};
}
function summary(run,entry){
 const last=run.last,voiced=last.resonance.impacts.map(n=>counterlineVoicedImpact(n,entry.profile,n.normalSpeed)),positive=voiced.filter(n=>n.gain>0);
 return {setup:last.setup,pieces:positive.map(n=>n.piece),notes:positive.map(n=>n.note),times:positive.map(n=>n.time),gains:positive.map(n=>n.gain),normalSpeeds:positive.map(n=>n.normalSpeed),intervals:positive.slice(1).map((n,i)=>n.time-positive[i].time),musicalImpacts:voiced.length,qualifiedRedirects:last.evidence.filter(e=>e.kind==='redirect').length,terminal:last.terminal,maxAttacks2_4s:ensembleAttackOverlap(positive.map(n=>n.time)),physicalSHA256:hash(physical(last)),pathSHA256:hash(last.samples)};
}
await mkdir(new URL('recordings/',out),{recursive:true});
const validation=await measureInstrument(entries.candidate.definition,probes,{sourceSha,havok});
await writeFile(new URL('validation.json',out),JSON.stringify(validation)+'\n');
const h=harness(entries.candidate,'candidate-central-captures'),c=harness(entries.control,'walls-only-control');
const cases=[],captureIds=new Set(['west-single-wall','west-single-metal','west-two-return','west-three','east-two-return','east-three']),recordings=[];
for(const probe of probes.cases){
 const measured=h.shoot(probe.setup),control=c.shoot(probe.setup);cases.push({id:probe.id,kind:probe.kind,candidate:summary(measured,entries.candidate),control:summary(control,entries.control),callbacks:measured.callbacks});
 if(captureIds.has(probe.id)){
  const last=measured.last,line=packWorldcraftLine({id:'intent-reply-benches-'+probe.id,createdAt:'2026-11-29T00:00:00.000Z',worldSnapshot:captureWorldSnapshot(last.world,sourceSha),setup:last.setup,launch:last.launch,points:last.samples,events:last.evidence,contacts:last.contacts,terminal:last.terminal,performance:performanceFromResonance(last.resonance)});
  const recording=captureCounterlineRecording(line,last.resonance,entries.candidate.profile);assert.deepEqual(validateCounterlineRecording(JSON.parse(JSON.stringify(recording))),recording);
  assert.deepEqual(counterlineRecordedImpacts(recording.line,recording.acoustics),last.resonance.impacts.map(n=>counterlineVoicedImpact(line.performance.impacts[last.resonance.impacts.indexOf(n)],entries.candidate.profile,n.normalSpeed)));
  await writeFile(new URL('recordings/'+probe.id+'.json',out),JSON.stringify(recording)+'\n');recordings.push({id:probe.id,file:'recordings/'+probe.id+'.json',bytes:JSON.stringify(recording).length,recordingSHA256:hash(recording),positiveAttacks:summary(measured,entries.candidate).pieces.length});
 }
}
const grid=[];
for(const originX of [-7,0,7])for(const yaw of [-10,0,10])for(const elevation of [5,10,20,40])for(const charge of [.2,.3,.4,.6]){
 const setup={railIndex:1,originX,yaw,elevation,charge};grid.push({setup,candidate:summary(h.shoot(setup),entries.candidate),control:summary(c.shoot(setup),entries.control)});
}
h.dispose();c.dispose();
// Compare exact captures after fresh construction, reset, every original world,
// then deliberate source restore. Historical lines remain immutable either way.
const histories=[];
for(const id of ['west-single-wall','west-two-return','west-three','east-three']){
 const probe=probes.cases.find(p=>p.id===id),fresh=harness(entries.candidate,'fresh-'+id),first=fresh.shoot(probe.setup),again=fresh.shoot(probe.setup);fresh.dispose();
 const switched=harness(entries.descending,'switch-'+id);for(const key of ['descending','terraces','exchange','hairpin','arc'])switched.shoot(entries[key].opening,entries[key]);const after=switched.shoot(probe.setup,entries.candidate),restore=switched.shoot(probe.setup,entries.candidate);switched.dispose();
 const rows=[first,again,after,restore].map(r=>summary(r,entries.candidate));histories.push({id,order:['fresh','reset','after-original-five','restore'],measurements:rows,exactPhysical:rows.every(r=>r.physicalSHA256===rows[0].physicalSHA256),exactNotesAndTimes:rows.every(r=>JSON.stringify([r.pieces,r.notes,r.times])===JSON.stringify([rows[0].pieces,rows[0].notes,rows[0].times]))});
}
// A relevant existing one-note control is independently replayed, not ranked.
const desc=harness(entries.descending,'descending-sparse-control'),sparse={railIndex:1,originX:0,yaw:0,elevation:18,charge:.55};
// Use the published sparse-opening probe rather than assuming its settings.
const descProbes=await read('worlds/instruments/descending-resonance/probes.json');const published=descProbes.cases.find(p=>p.id==='sparse-opening');assert.ok(published);Object.assign(sparse,published.setup);
const descendingControl={probe:published,measured:summary(desc.shoot(sparse),entries.descending),neighbors:[]};
for(const [control,step]of [['originX',.5],['yaw',.5],['elevation',.5],['charge',.01]])for(const sign of [-1,1]){
 const setup={...sparse,[control]:Math.round((sparse[control]+step*sign)*1000)/1000};descendingControl.neighbors.push({control,delta:step*sign,...summary(desc.shoot(setup),entries.descending)});
}
desc.dispose();
for(const path of sourceFiles)assert.equal(hash(await readFile(new URL(path,root),'utf8')),sourceHashes[path]);
const report={format:'rail-golf-musical-intent-short-study',version:1,startingSha,sourceSha,sourceHashes,authority:{solver:'Actual Havok / Babylon NullEngine',Hz:120,mass:RAIL_RULES.projectileMass,radius:RAIL_RULES.projectileRadius,gravity:RAIL_RULES.gravity,firstGround:'unchanged',audio:'Captured acoustic parameters; no audio rendering or listening'},cases,grid,descendingControl,histories,recordings,lifecycle,limits:['No WebGL, listening, rendered frame timing, draw-call or physical-phone claim','Registered caster counts instrument the real scene builder without rendering a shadow map','144 sampled setups per layout are not player discovery frequency','Callback outgoing velocities are observed during the Havok callback; immutable line data remains runtime authority','All five original instruments and shared physical/acoustic code remain unchanged']};
await writeFile(new URL('evidence.json',out),JSON.stringify(report)+'\n');
console.log(JSON.stringify({sourceSha,cases:cases.map(r=>({id:r.id,candidate:r.candidate.pieces,control:r.control.pieces})),grid: grid.length,histories:histories.map(r=>({id:r.id,exactPhysical:r.exactPhysical,exactNotesAndTimes:r.exactNotesAndTimes})),recordings,lifecycleCount:lifecycle.length}));
