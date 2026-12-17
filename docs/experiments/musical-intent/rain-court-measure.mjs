// Actual-Havok author study. No live runtime, geometry or acoustic changes.
// Run from repo root: node docs/experiments/musical-intent/rain-court-measure.mjs
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import Havok from '@babylonjs/havok';
import {Logger,NullEngine,Scene,HavokPlugin,Vector3,PhysicsMotionType} from '@babylonjs/core';
import {instrumentWorld,importInstrument,validateInstrument} from '../../../lib/instrument-foundry.js';
import {createWorldcraftRuntime} from '../../../lib/worldcraft-runtime.js';
import {RAIL_RULES} from '../../../lib/rail-golf-v02.js';
import {worldcraftIdentity,validateWorldcraftShot,captureWorldSnapshot,packWorldcraftLine} from '../../../lib/worldcraft-model.js';
import {performanceFromResonance} from '../../../lib/worldcraft-resonance.js';
import {counterlineVoicedImpact,captureCounterlineRecording,validateCounterlineRecording} from '../../../lib/counterline-recording.js';
const base=new URL('../../../',import.meta.url),out=new URL('./',import.meta.url);
const sourceSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const file='worlds/instruments/studies/rain-court-v1/instrument.json';
const instrument=importInstrument(await readFile(new URL(file,base),'utf8'));
const entry=instrumentWorld(instrument),probes=JSON.parse(await readFile(new URL('worlds/instruments/studies/rain-court-v1/probes.json',base),'utf8')).cases;
const references=await Promise.all(['descending-resonance','chime-terraces','exhibition/exchange','exhibition/hairpin-fable-v1','exhibition/antiphonal-arc-v1'].map(async p=>instrumentWorld(importInstrument(await readFile(new URL(`worlds/instruments/${p}/instrument.json`,base),'utf8')))));
const sourceFiles=['lib/worldcraft-model.js','lib/worldcraft-runtime.js','lib/worldcraft-scene.js','lib/worldcraft-resonance.js','lib/counterline-recording.js','docs/experiments/musical-intent/rain-court-measure.mjs',file];
const sourceHashes=Object.fromEntries(await Promise.all(sourceFiles.map(async p=>[p,sha(await readFile(new URL(p,base),'utf8'))])));
const native=await Havok({wasmBinary:await readFile(new URL('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',base))});Logger.LogLevels=0;
const physical=s=>Object.fromEntries(['world','setup','launch','contacts','samples','evidence','terminal','resonance'].map(k=>[k,s[k]]));
const lifecycle=[];
function harness(initial,label){
 const started=performance.now(),engine=new NullEngine(),scene=new Scene(engine);scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,native));scene.physicsEnabled=false;
 const physics=scene.getPhysicsEngine();physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
 const casters=new Set(),shadows={addShadowCaster:m=>casters.add(m),removeShadowCaster:m=>casters.delete(m)};
 const runtime=createWorldcraftRuntime(scene,{world:initial.world,build:sourceSha,shadows});runtime.setDynamics(initial.profile.dynamics);
 const count=()=>({staticBodies:physics.getBodies().filter(b=>b.getMotionType()===PhysicsMotionType.STATIC).length,dynamicBodies:physics.getBodies().filter(b=>b.getMotionType()===PhysicsMotionType.DYNAMIC).length,meshes:scene.meshes.length,materials:scene.materials.length,shadowCasters:casters.size});
 const ready=count(),buildCpuMs=performance.now()-started;let shots=0;const switches=[];
 return {shoot(setup,next=initial,inspect=false){
  runtime.setMode('build');
  if(worldcraftIdentity(runtime.world)!==worldcraftIdentity(next.world)){const t=performance.now();assert.ok(runtime.replaceWorld(next.world,{intent:'load'}).ok);runtime.setDynamics(next.profile.dynamics);switches.push({world:next.id,cpuMs:performance.now()-t,ready:count()});}
  const before=count(),started=performance.now();runtime.setMode('play');assert.ok(runtime.launch(validateWorldcraftShot(next.world,setup)));assert.equal(count().dynamicBodies,1);
  const raw=[],body=runtime.flight.aggregate.body;let incoming=null;
  if(inspect)body.getCollisionObservable().add(e=>{const other=e.collider===body?e.collidedAgainst:e.collider;if(raw.length<80)raw.push({time:runtime.flight.elapsed,body:other.transformNode.name,point:e.point?.asArray()??null,normal:e.normal?.asArray()??null,incoming,outgoing:body.getLinearVelocity().asArray()});});
  for(let tick=0;tick<7300&&!runtime.flight.ended;tick++){incoming=inspect?body.getLinearVelocity().asArray():null;runtime.beforeStep();physics._step(1/120);runtime.afterStep();}
  assert.ok(runtime.last);const last=runtime.last;runtime.clearShot();runtime.setMode('build');assert.deepEqual(count(),before);shots++;return {last,raw,acceleratedCpuMs:performance.now()-started};
 },dispose(){runtime.dispose();const afterRuntime=count();assert.equal(afterRuntime.staticBodies+afterRuntime.dynamicBodies+afterRuntime.meshes+afterRuntime.materials+afterRuntime.shadowCasters,0);scene.dispose();engine.dispose();lifecycle.push({label,ready,buildCpuMs,shots,switches,afterRuntime});}};
}
function summary(result,next=entry){
 const s=result.last,impacts=s.resonance.impacts.map(n=>counterlineVoicedImpact(n,next.profile,n.normalSpeed)),audible=impacts.filter(n=>n.gain>0);
 return {setup:s.setup,terminal:s.terminal,impacts:audible.map(n=>({piece:n.piece,note:n.note,time:n.time,gain:n.gain,point:n.point})),redirects:s.evidence.filter(e=>e.kind==='redirect').length,maxHeight:Math.max(...s.samples.map(p=>p.y)),physicalSHA256:sha(physical(s)),pathSHA256:sha(s.samples),acceleratedCpuMs:result.acceleratedCpuMs,...(result.raw.length?{rawContacts:result.raw}:{})};
}
const h=harness(entry,'family-capture-and-accessibility'),families=[];
for(const probe of probes){
 const result=h.shoot(probe.setup,entry,true);families.push({id:probe.id,kind:probe.kind,...summary(result)});
 if(['east-answer','west-foundation','east-single'].includes(probe.id)){
  const s=result.last,line=packWorldcraftLine({id:`rain-court-${probe.id}`,createdAt:'2026-11-29T00:00:00.000Z',worldSnapshot:captureWorldSnapshot(s.world,sourceSha),setup:s.setup,launch:s.launch,points:s.samples,events:s.evidence,contacts:s.contacts,terminal:s.terminal,performance:performanceFromResonance(s.resonance)});
  const recording=captureCounterlineRecording(line,s.resonance,entry.profile);assert.deepEqual(validateCounterlineRecording(JSON.parse(JSON.stringify(recording))),recording);
  await writeFile(new URL(`rain-court-${probe.id}.json`,out),JSON.stringify(recording)+'\n');
 }
}
const grid=[];for(const yaw of [-25,-18,-10,0,10,18,25])for(const elevation of [55,65,70,75,80])for(const charge of [.35,.45,.55,.65,.75])grid.push(summary(h.shoot({railIndex:1,originX:0,yaw,elevation,charge})));
const lowControl=[];for(const yaw of [-25,-18,-10,0,10,18,25])for(const elevation of [5,20,35])for(const charge of [.35,.45,.55,.65,.75])lowControl.push(summary(h.shoot({railIndex:1,originX:0,yaw,elevation,charge})));
h.dispose();
// Simpler control removes the remote eastern receiver. It does not change the ramp, launch or coefficients.
const controlData=structuredClone(instrument);controlData.preset.id='rain-court-no-far-answer-control-v1';controlData.preset.name='Rain Court — no far answer control';controlData.preset.objects=controlData.preset.objects.filter(p=>p.id!=='rain-east');controlData.preset.rules.fixed=controlData.preset.objects.map(p=>p.id);const control=instrumentWorld(validateInstrument(controlData));
const ch=harness(control,'remove-second-receiver-control'),controls=[];
for(const name of ['east-answer','east-single','west-foundation']){const probe=probes.find(p=>p.id===name);controls.push({id:name,...summary(ch.shoot(probe.setup,control,true),control)});}ch.dispose();
const histories=[];
for(const probe of probes.filter(p=>['east-answer','west-foundation','east-single'].includes(p.id))){
 const fresh=harness(entry,'fresh-'+probe.id),a=summary(fresh.shoot(probe.setup));const repeat=summary(fresh.shoot(probe.setup));fresh.dispose();
 const switched=harness(references[0],'five-world-history-'+probe.id);for(const ref of references)switched.shoot(ref.opening,ref);const b=summary(switched.shoot(probe.setup,entry));switched.dispose();
 histories.push({id:probe.id,fresh:a,repeated:repeat,switched:b,repeatPhysicalIdentical:a.physicalSHA256===repeat.physicalSHA256,switchPhysicalIdentical:a.physicalSHA256===b.physicalSHA256,phraseIdentical:JSON.stringify(a.impacts)===JSON.stringify(b.impacts)});
}
for(const p of sourceFiles)assert.equal(sha(await readFile(new URL(p,base),'utf8')),sourceHashes[p]);
const counts=rows=>({shots:rows.length,silent:rows.filter(r=>!r.impacts.length).length,single:rows.filter(r=>r.impacts.length===1).length,multiple:rows.filter(r=>r.impacts.length>1).length,visitedPieces:[...new Set(rows.flatMap(r=>r.impacts.map(n=>n.piece)))].sort()});
const report={format:'rail-golf-rain-court-study',version:1,sourceSha,sourceHashes,instrumentIdentity:worldcraftIdentity(entry.world),authority:{solver:'Actual Havok / NullEngine',Hz:120,mass:RAIL_RULES.projectileMass,radius:RAIL_RULES.projectileRadius,gravity:RAIL_RULES.gravity,geometry:'Four unchanged stock ramp boxes, honest matching visible/collision forms',audio:'Validated acoustic records only; no listening claim'},families,grid:{counts:counts(grid),rows:grid},lowControl:{counts:counts(lowControl),rows:lowControl},controlInstrument:controlData,controls,histories,lifecycle,limits:['Sample grids describe these setups, not player frequency or musical enjoyment','The longer western return and inner edges are deliberately retained fragile negatives','Runtime-only cost excludes lights, launch rig, presentation, trails and WebGL draw calls','No browser/rendered frame rate, physical-phone or listening validation']};
await writeFile(new URL('rain-court-evidence.json',out),JSON.stringify(report)+'\n');
console.log(JSON.stringify({grid:report.grid.counts,lowControl:report.lowControl.counts,histories:histories.map(({id,repeatPhysicalIdentical,switchPhysicalIdentical,phraseIdentical})=>({id,repeatPhysicalIdentical,switchPhysicalIdentical,phraseIdentical})),controls:controls.map(c=>({id:c.id,notes:c.impacts.map(n=>n.note)})),lifecycle:lifecycle.map(({label,ready,buildCpuMs,shots})=>({label,ready,buildCpuMs,shots}))}));
