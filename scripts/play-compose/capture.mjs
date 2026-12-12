// Actual fixed-step Havok capture helper. No predicted or decorative trajectories.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import Havok from '@babylonjs/havok';
import {Logger,NullEngine,Scene,HavokPlugin,Vector3} from '@babylonjs/core';
import {instrumentWorld} from '../../lib/instrument-foundry.js';
import {createWorldcraftRuntime} from '../../lib/worldcraft-runtime.js';
import {captureWorldSnapshot,packWorldcraftLine} from '../../lib/worldcraft-model.js';
import {performanceFromResonance} from '../../lib/worldcraft-resonance.js';
import {captureCounterlineRecording} from '../../lib/counterline-recording.js';
import {RAIL_RULES} from '../../lib/rail-golf-v02.js';
Logger.LogLevels=0;
let havok;
export async function captureInstrument(instrument,build,setup){
 havok??=await Havok({wasmBinary:await readFile(new URL('../../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',import.meta.url))});
 const entry=instrumentWorld(instrument),engine=new NullEngine(),scene=new Scene(engine);
 scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));scene.physicsEnabled=false;
 const physics=scene.getPhysicsEngine();physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
 const runtime=createWorldcraftRuntime(scene,{world:entry.world,build});runtime.setDynamics(entry.profile.dynamics);
 try{
  runtime.setMode('play');assert.equal(runtime.launch({railIndex:1,...(setup??entry.opening)}),true);
  for(let i=0;i<7300&&!runtime.flight.ended;i++){runtime.beforeStep();physics._step(1/120);runtime.afterStep();}
  assert.ok(runtime.flight.ended,'bounded capture must terminate');
  const last=runtime.last;
  const line=packWorldcraftLine({worldSnapshot:captureWorldSnapshot(last.world,build),setup:last.setup,launch:last.launch,points:last.samples,events:last.evidence,contacts:last.contacts,terminal:last.terminal,performance:performanceFromResonance(last.resonance)});
  return captureCounterlineRecording(line,last.resonance,entry.profile);
 }finally{
  runtime.dispose();assert.equal(physics.getBodies().length,0,'runtime bodies cleaned');
  scene.dispose();engine.dispose();
 }
}
