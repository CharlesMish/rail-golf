import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import Havok from '@babylonjs/havok';
import {DirectionalLight,HavokPlugin,HemisphericLight,Logger,NullEngine,Scene,ShadowGenerator,Vector3,VertexBuffer} from '@babylonjs/core';
import {COLLECTION_REPERTOIRE,collectionInstruments} from '../lib/collection-repertoire.js';
import {instrumentWorld} from '../lib/instrument-foundry.js';
import {RAIL_RULES} from '../lib/rail-golf-v02.js';
import {counterlineFinish} from '../lib/counterline-finish.js';
import {buildRangeLauncher,buildRangeProjectile} from '../lib/mechanism-range-presentation.js';
import {createWorldcraftPresentation,WORLDCRAFT_PRESENTATION} from '../lib/worldcraft-presentation.js';
import {createWorldcraftRuntime} from '../lib/worldcraft-runtime.js';

Logger.LogLevels=0;
const hk=await Havok({wasmBinary:await readFile(new URL('../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',import.meta.url))});

function play({world,profile,opening},look){
  const engine=new NullEngine(),scene=new Scene(engine);
  scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,hk));
  const physics=scene.getPhysicsEngine();
  physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
  scene.physicsEnabled=false;
  const sky=new HemisphericLight('sky',Vector3.Up(),scene);
  const sun=new DirectionalLight('sun',new Vector3(-.45,-1,.35),scene);
  const shadows=new ShadowGenerator(256,sun);
  const p=createWorldcraftPresentation(scene);
  const art=look!=='classic'&&counterlineFinish(scene,p,shadows,sky,sun);
  assert.equal(p.meshes.length,6);
  assert.ok(p.meshes.every(m=>!m.physicsBody&&!m.isPickable));
  assert.equal(p.stats.triangles,p.meshes.reduce((sum,m)=>sum+m.getTotalIndices()/3,0));
  assert.ok(p.stats.triangles<5000);
  assert.equal(p.stats.textureBytes,art?655360:0);
  const events=[],ticks=[];
  const runtime=createWorldcraftRuntime(scene,{world,materials:p.materials,shadows,build:'5f35df1',onEvent:e=>events.push(e)});
  try{
    runtime.setMode('play');runtime.setDynamics(profile.dynamics);
    const machine=art?art.launcher():buildRangeLauncher(scene,p.materials,shadows);
    machine.launcher.position.x=opening.originX;
    machine.yaw.rotation.y=opening.yaw*Math.PI/180;
    machine.loft.rotation.x=-opening.elevation*Math.PI/180;
    machine.charge?.(opening.charge);machine.charge?.(0);
    const casters=shadows.getShadowMap().renderList.length;
    assert.ok(scene.meshes.filter(m=>m.name.startsWith('line-')).every(m=>!m.physicsBody));
    assert.equal(runtime.launch(opening),true,runtime.error);
    const f=runtime.flight;
    const visual=look==='sphere'?art.projectile(f.mesh):buildRangeProjectile(scene,f.mesh,p.materials,shadows);
    do{
      runtime.beforeStep();physics._step(1/120);runtime.afterStep();
      const v=f.aggregate.body.getLinearVelocity();
      visual.sync(v);
      ticks.push([...f.mesh.position.asArray(),...v.asArray()]);
      assert.ok(visual.root.position.equals(f.mesh.position));
    }while(!f.ended&&ticks.length<7300);
    assert.ok(runtime.last);
    visual.dispose();
    assert.equal(shadows.getShadowMap().renderList.length,casters);
    return {ticks,events,last:runtime.last,bodies:runtime.diagnostics().staticBodies};
  }finally{
    runtime.dispose();p.dispose();
    assert.equal(scene.textures.length,1);
    scene.dispose();engine.dispose();
  }
}

test('Public discovery sphere and dart match classic Havok positions, velocities, all events and acoustic histories',t=>{
  let openings=0,ticks=0,notes=0;
  for(const set of COLLECTION_REPERTOIRE){
    for(const instrument of collectionInstruments(set.id)){
      const entry=instrumentWorld(instrument);
      const before=play(entry,'classic');
      for(const look of ['sphere','dart'])assert.deepEqual(play(entry,look),before,entry.id+' '+look);
      openings++;ticks+=before.ticks.length;notes+=before.events.filter(e=>e.kind==='resonance').length;
    }
  }
  t.diagnostic(openings+' openings, '+ticks+' physics ticks and '+notes+' resonance events per presentation');
  assert.equal(openings,20);assert.ok(notes>0);
});


test('Scenery stays outside the physical floor and within the discovery rendering budget',t=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  try{
    const sky=new HemisphericLight('sky',Vector3.Up(),scene);
    const sun=new DirectionalLight('sun',new Vector3(-.45,-1,.35),scene);
    const shadows=new ShadowGenerator(1024,sun);
    const p=createWorldcraftPresentation(scene);
    counterlineFinish(scene,p,shadows,sky,sun).launcher();
    const {minX,maxX,minZ,maxZ}=WORLDCRAFT_PRESENTATION.bounds;
    const ridge=p.meshes.find(m=>m.metadata.role==='ridge');
    const points=ridge.getVerticesData(VertexBuffer.PositionKind);
    for(let i=0;i<points.length;i+=3){
      const x=points[i],z=points[i+2];
      assert.ok(x<minX||x>maxX||z<minZ||z>maxZ);
    }
    const triangles=scene.meshes.reduce((sum,m)=>sum+m.getTotalIndices()/3,0);
    const casters=shadows.getShadowMap().renderList.length;
    t.diagnostic([scene.meshes.length+' meshes',scene.materials.length+' materials',triangles+' triangles',casters+' shadow casters'].join(', '));
    assert.ok(triangles<8000);
    assert.ok(scene.meshes.length<=11);
    assert.ok(scene.materials.length<=11);
    assert.ok(casters<=3);
    assert.equal(scene.textures.length,4);
  }finally{scene.dispose();engine.dispose();}
});
