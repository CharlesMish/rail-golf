import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import Havok from '@babylonjs/havok';
import {Logger,NullEngine,Scene,HavokPlugin,Vector3,PhysicsMotionType,PhysicsShapeType} from '@babylonjs/core';
import {CURVED_GEOMETRY,CURVED_RECEIVERS,curvedMeshData,curvedWorldVertices} from '../lib/curved-receiver.js';
import {arcMeshData,RECEIVING_ARC} from '../lib/receiving-arc.js';
import {validateWorld,worldcraftIdentity,captureWorldSnapshot,packWorldcraftLine,worldcraftBox} from '../lib/worldcraft-model.js';
import * as legacy from './fixtures/legacy-worldcraft-model-9c3ace9.mjs';
import {validateInstrument,instrumentWorld,INSTRUMENT_CURVED_VERSION} from '../lib/instrument-foundry.js';
import {createWorldcraftRuntime} from '../lib/worldcraft-runtime.js';
import {performanceFromResonance} from '../lib/worldcraft-resonance.js';
import {captureCounterlineRecording,counterlineRecordedImpacts,validateCounterlineRecording} from '../lib/counterline-recording.js';
import {saveIntentCapture,queueIntentRestore,readIntentRestore} from '../lib/intent-bridge.js';
import {loadChamberStore,chamberPart,chamberPhraseSummary} from '../lib/chamber-model.js';
import {createScoreComposition,compileScoreComposition} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {counterlineWorldMatch} from '../lib/counterline-worlds.js';
import {buildChamberFilmWorld} from '../lib/chamber-film-scene.js';
import {createSurfaceTuning} from '../lib/musical-intent-model.js';
import {RAIL_RULES} from '../lib/rail-golf-v02.js';

Logger.LogLevels=0;
const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const bowInstrument=await json('../worlds/instruments/curved/answering-bow-v1/instrument.json');
const havok=await Havok({wasmBinary:await readFile(new URL('../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',import.meta.url))});
const BUILD='9c3ace925ef7e7feaa7a0a29a8bd542080255016';
const memoryStorage=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};

function physics(){
 const engine=new NullEngine(),scene=new Scene(engine);
 scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));scene.physicsEnabled=false;
 const p=scene.getPhysicsEngine();p.setTimeStep(1/120);p.setSubTimeStep(1000/120);
 return {engine,scene,p};
}
function shoot(runtime,p,setup){
 if(runtime.mode!=='build')runtime.setMode('build');runtime.setMode('play');
 assert.equal(runtime.launch({railIndex:1,...setup}),true);
 for(let i=0;i<7300&&!runtime.flight.ended;i++){runtime.beforeStep();p._step(1/120);runtime.afterStep();}
 const last=runtime.last;runtime.clearShot();runtime.setMode('build');return last;
}
const curvedWorld=()=>instrumentWorld(bowInstrument).world;

test('the bow is the receiving-arc study prism, recentred, with the bank coefficients',()=>{
 const mine=curvedMeshData('bow'),study=arcMeshData('bulge'),shift=RECEIVING_ARC.sagitta/2;
 const key=(x,y,z)=>[x,y,z].map(v=>v.toFixed(9)).join(',');
 const a=new Set(),b=new Set();
 for(let i=0;i<mine.positions.length;i+=3)a.add(key(mine.positions[i],mine.positions[i+1],mine.positions[i+2]));
 for(let i=0;i<study.positions.length;i+=3)b.add(key(study.positions[i],study.positions[i+1],study.positions[i+2]+shift));
 assert.deepEqual([...a].sort(),[...b].sort());
 assert.equal(mine.indices.length,study.indices.length);
 const spec=CURVED_RECEIVERS.bow;
 assert.deepEqual([spec.chord,spec.height,spec.sagitta,spec.segments],[RECEIVING_ARC.chord,RECEIVING_ARC.height,RECEIVING_ARC.sagitta,RECEIVING_ARC.segments]);
 assert.deepEqual([spec.friction,spec.restitution],[.18,.86]);
 // Every placed vertex lies inside the bounding box used for overlap admission and Film framing.
 const record={id:'b',kind:'bow',x:4,z:40,yaw:35,voice:{material:'timber',degree:1}},box=worldcraftBox(record);
 const dot=(u,v)=>u.x*v.x+u.y*v.y+u.z*v.z;
 for(const v of curvedWorldVertices(record)){const d={x:v.x-box.center.x,y:v.y-box.center.y,z:v.z-box.center.z};box.axes.forEach((axis,i)=>assert.ok(Math.abs(dot(d,axis))<=box.half[i]+1e-9));}
});

test('existing worlds keep their exact identity; the geometry key appears only on curved worlds',async()=>{
 const files=[];
 const walk=async dir=>{for(const entry of await readdir(new URL(dir,import.meta.url),{withFileTypes:true})){if(entry.isDirectory())await walk(`${dir}${entry.name}/`);else if(entry.name==='instrument.json')files.push(`${dir}${entry.name}`);}};
 await walk('../worlds/instruments/');
 let compared=0;
 for(const file of files){
  const value=await json(file);if(value.version!==1)continue;
  const world=instrumentWorld(value).world;
  assert.equal(worldcraftIdentity(world),legacy.worldcraftIdentity(world),file);
  assert.equal(Object.hasOwn(world,'geometry'),false);compared++;
 }
 assert.ok(compared>=17,`compared ${compared} catalog instruments`);
 // Every recorded snapshot shipped with the app still recomputes to its stored identity.
 let recorded=0;
 const visit=value=>{if(Array.isArray(value)){value.forEach(visit);return;}if(!value||typeof value!=='object')return;
  if(value.worldSnapshot?.world&&typeof value.worldSnapshot.worldIdentity==='string'){
   assert.equal(worldcraftIdentity(value.worldSnapshot.world),value.worldSnapshot.worldIdentity);
   assert.equal(value.worldSnapshot.worldIdentity.includes('geometry'),false);recorded++;}
  Object.values(value).forEach(visit);};
 for(const path of ['../public/counterline-placement/six-part-study.json','../public/counterline-placement/after-the-rain-four-bars.json','../public/counterline-score/after-the-rain-owner-original.json','../public/refinement/counterline-examples.json','../public/forms-ensemble/ensemble-examples.json'])visit(await json(path));
 assert.ok(recorded>=8,`checked ${recorded} recorded snapshots`);
 const world=curvedWorld();
 assert.equal(world.geometry,CURVED_GEOMETRY);
 assert.ok(JSON.parse(worldcraftIdentity(world)).geometry===CURVED_GEOMETRY);
 assert.throws(()=>legacy.validateWorld(world),/unsupported|missing/i,'an older build refuses a curved world instead of misreading it');
});

test('malformed or unsupported curved records are refused before admission',()=>{
 const base=curvedWorld();
 const variant=change=>{const w=structuredClone(base);change(w);return w;};
 const bow=w=>w.objects.find(o=>o.kind==='bow');
 const cases=[
  ['bow without the contract',w=>{delete w.geometry;},/geometry contract/],
  ['unknown contract',w=>{w.geometry='rail-golf-curved-receiver-v2';},/Unsupported world geometry/],
  ['contract without a bow',w=>{w.objects=w.objects.filter(o=>o.kind!=='bow');w.rules.locked=w.rules.locked.filter(id=>id!=='bow');},/at least one curved receiver/],
  ['bow without a voice',w=>{delete bow(w).voice;},/material and a pitch/],
  ['author dimensions',w=>{bow(w).chord=20;},/unsupported or missing/],
  ['author restitution',w=>{bow(w).restitution=.99;},/unsupported or missing/],
  ['author mesh',w=>{bow(w).positions=[0,0,0];},/unsupported or missing/],
  ['lifted bow',w=>{bow(w).lift=2;bow(w).tilt=10;},/unsupported or missing/],
  ['off-grid yaw',w=>{bow(w).yaw=3;},/yaw/i],
  ['movable bow',w=>{w.rules.locked=w.rules.locked.filter(id=>id!=='bow');w.rules.allowance={};},/code-owned and must be fixed/],
  ['overlapping a plate',w=>{bow(w).z=15;},/overlaps/],
  ['in the launcher corridor',w=>{bow(w).z=10;},/corridor|yard/],
  ['bow allowance',w=>{w.rules.allowance={bow:1};},/allowance/],
 ];
 for(const [label,change,pattern] of cases)assert.throws(()=>validateWorld(variant(change)),pattern,label);
 // Instrument v1 cannot carry a bow or the contract; v2 must carry both.
 const v1=structuredClone(bowInstrument);v1.version=1;
 assert.throws(()=>validateInstrument(v1),/v1/);
 const v1NoGeometry=structuredClone(v1);delete v1NoGeometry.preset.geometry;
 assert.throws(()=>validateInstrument(v1NoGeometry));
 const plain=structuredClone(bowInstrument);plain.preset.objects=plain.preset.objects.filter(o=>o.kind!=='bow');plain.preset.rules.fixed=plain.preset.rules.fixed.filter(id=>id!=='bow');
 assert.throws(()=>validateInstrument(plain));
 assert.equal(validateInstrument(bowInstrument).version,INSTRUMENT_CURVED_VERSION);
});

test('discover, collect, restore, arrange and film a curved phrase',()=>{
 const {engine,scene,p}=physics();
 const world=curvedWorld(),profile=instrumentWorld(bowInstrument).profile;
 const runtime=createWorldcraftRuntime(scene,{world,build:BUILD});runtime.setDynamics(profile.dynamics);
 try{
  const bowMesh=scene.getMeshByName('worldcraft-object-bow');
  assert.equal(bowMesh.physicsBody.shape.type,PhysicsShapeType.CONVEX_HULL,'collision is the curved hull, not a box');
  assert.equal(bowMesh.physicsBody.shape.material.restitution,.86);
  // Discover.
  const last=shoot(runtime,p,{originX:0,yaw:8,elevation:16,charge:.6});
  const line=packWorldcraftLine({worldSnapshot:captureWorldSnapshot(last.world,BUILD),setup:last.setup,launch:last.launch,points:last.samples,events:last.evidence,contacts:last.contacts,terminal:last.terminal,performance:performanceFromResonance(last.resonance)});
  assert.deepEqual(line.performance.impacts.filter(i=>i.gain>.05).map(i=>[i.piece,i.role,i.note]),[['bow','bank','D4'],['east-wall','bank','G4']]);
  // Collect into the Phrase Library through the unchanged bridge.
  const capture=validateCounterlineRecording(captureCounterlineRecording(line,last.resonance,profile));
  const local=memoryStorage(),saved=saveIntentCapture(local,capture);
  const phrase=loadChamberStore(local).store.phrases[0];
  assert.equal(saved.phrase.id,phrase.id);
  assert.equal(phrase.line.worldSnapshot.world.objects.find(o=>o.id==='bow').kind,'bow');
  // Restore: the queued phrase validates, matches its registered world, and its setup replays the same notes.
  const session=memoryStorage();queueIntentRestore(session,phrase);
  const restored=readIntentRestore(session).phrase;
  assert.equal(restored.id,phrase.id);
  assert.equal(counterlineWorldMatch([instrumentWorld(bowInstrument)],restored.line.worldSnapshot.world)?.id,'answering-bow-v1');
  const again=shoot(runtime,p,restored.line.setup);
  assert.deepEqual(again.resonance.impacts.map(i=>[i.piece,i.time]),last.resonance.impacts.map(i=>[i.piece,i.time]));
  // Arrange: a solo clip compiles and plans the captured notes unchanged.
  const score=createScoreComposition({name:'Curved solo',sources:[phrase],parts:[chamberPart('solo','Solo')],clips:[{id:'clip-1',sourceId:phrase.id,partId:'solo',start:0,repeats:1,interval:Math.ceil(chamberPhraseSummary(phrase).duration*2)/2,anchor:'launch',tuningId:null,rate:1}]});
  assert.equal(compileScoreComposition(score).instances.length,1);
  const plan=scoreAudioPlan(score);
  assert.ok(plan.attacks>=2);
  assert.deepEqual(counterlineRecordedImpacts(phrase.line,phrase.acoustics).map(i=>i.note),line.performance.impacts.map(i=>i.note));
  // A surface tuning can name the bow, because its identity rebuilds with the contract.
  assert.ok(createSurfaceTuning(phrase,{pitches:[{piece:'bow',midi:62}]}).pitches.length===1);
  // Film: the bow is redrawn from the same triangles, with no collider.
  const film=new Scene(engine),panel=buildChamberFilmWorld(film,phrase.line,0);
  const drawn=panel.objectMeshes.get('bow');
  assert.equal(drawn.metadata.curvedReceiver,'bow');
  assert.equal(drawn.physicsBody??null,null);
  assert.equal(drawn.getTotalIndices(),curvedMeshData('bow').indices.length,'not a 36-index box');
  assert.equal(panel.objectMeshes.get('east').getTotalIndices(),36);
  panel.dispose();
  assert.equal(film.meshes.length,0);assert.equal(film.materials.length,0);
  film.dispose();
 }finally{runtime.dispose();}
 assert.equal(p.getBodies().length,0,'runtime disposal leaves no bodies');
 scene.dispose();engine.dispose();
});

test('a curved shot does not depend on construction history',()=>{
 const run=setups=>{
  const {engine,scene,p}=physics(),first=createWorldcraftRuntime(scene,{world:validateWorld({...curvedWorld(),objects:[...curvedWorld().objects].reverse()}),build:BUILD});
  const out=setups.map(s=>JSON.stringify(shoot(first,p,s).samples));first.dispose();
  const second=createWorldcraftRuntime(scene,{world:curvedWorld(),build:BUILD});
  const after=setups.map(s=>JSON.stringify(shoot(second,p,s).samples));second.dispose();
  assert.equal(p.getBodies().filter(b=>b.getMotionType()===PhysicsMotionType.STATIC).length,0);
  scene.dispose();engine.dispose();return [out,after];
 };
 const setups=[{originX:0,yaw:4,elevation:16,charge:.55},{originX:-2,yaw:-9,elevation:17,charge:.62}];
 const [a,b]=run(setups),[c]=run(setups);
 assert.deepEqual(a,b,'a rebuilt runtime in a used scene replays bit-identically');
 assert.deepEqual(a,c,'a fresh scene replays bit-identically');
});
