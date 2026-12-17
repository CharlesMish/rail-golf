import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import Havok from '@babylonjs/havok';
import {DirectionalLight,HavokPlugin,Logger,MeshBuilder,NullEngine,PhysicsAggregate,PhysicsShapeType,
  Scene,ShadowGenerator,StandardMaterial,TransformNode,Vector3} from '@babylonjs/core';
import {OPEN_TIMBER_CARDS,OPEN_TIMBER_SCENE} from '../lib/open-timber.js';
import {buildCourtyard} from '../lib/courtyard-scene.js';
import {createYardPresentationMaterials} from '../lib/yard-presentation.js';
import {batchTimber} from '../lib/line-batching.js';

function faces(meshes){
  // Compare ordered triangle vertices in world space, including the per-corner
  // normals and the actual atlas coordinates. Object order may change.
  return meshes.flatMap(m=>{
    const transform=m.computeWorldMatrix(true);
    const uv=m.getVerticesData('uv'), xyz=m.getVerticesData('position'), normal=m.getVerticesData('normal');
    const corners=Array.from({length:m.getTotalVertices()},(_,i)=>{
      const p=Vector3.TransformCoordinates(Vector3.FromArray(xyz,3*i),transform);
      const n=Vector3.TransformNormal(Vector3.FromArray(normal,3*i),transform);
      return [m.material.uniqueId,...p.asArray(),...n.asArray(),uv[2*i],uv[2*i+1]].map(v=>Math.round(v*1000)).join(',');
    });
    const indices=m.getIndices(), triangles=[];
    for(let i=0;i<indices.length;i+=3)triangles.push([0,1,2].map(k=>corners[indices[i+k]]).join('|'));
    return triangles;
  }).sort();
}

test('Timber trim batches preserve oriented faces, UVs, world placement, tags, bodies and live shadow membership',async t=>{
  Logger.LogLevels=Logger.NoneLogLevel;
  const hv=await Havok({wasmBinary:await readFile(new URL('../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',import.meta.url))});
  const engine=new NullEngine(), scene=new Scene(engine), root=new TransformNode('yard',scene);
  t.after(()=>{scene.dispose();engine.dispose();});
  scene.enablePhysics(new Vector3(0,-9.8,0),new HavokPlugin(true,hv));
  const shadows=new ShadowGenerator(64,new DirectionalLight('sun',new Vector3(-.5,-1,.4),scene));
  const materials=Object.fromEntries(['timber','brick','machine','bark','sand','steel','amber','boost'].map(k=>[k,new StandardMaterial(k,scene)]));
  Object.assign(materials,createYardPresentationMaterials(scene,materials));
  const allBodies=[];
  buildCourtyard(scene,root,materials,shadows,b=>allBodies.push(b.body),OPEN_TIMBER_CARDS[0],OPEN_TIMBER_SCENE);
  const add=(key,cast=true)=>{
    const m=MeshBuilder.CreateBox(key,{},scene);
    m.parent=root;m.material=materials.timber;m.receiveShadows=true;
    if(cast)shadows.addShadowCaster(m);
    return m;
  };
  // Even an identical decorative name is ineligible with a body, live
  // reference, metadata, different shadow policy, or an attached child.
  const physical=add('courtyard-end-grain-780');
  allBodies.push(new PhysicsAggregate(physical,PhysicsShapeType.BOX,{mass:0},scene).body);
  const tagged=add('courtyard-end-grain-781');tagged.metadata={lineFeature:{id:'unique'}};
  const animated=add('courtyard-bank-board-782');animated.onBeforeRenderObservable.add(()=>{});
  const parent=add('courtyard-stack-gap-783');
  new TransformNode('anchor',scene).parent=parent;
  const unlit=add('courtyard-stack-gap-784',false),unknown=add('courtyard-stack-gap-784-back');
  const before=root.getChildMeshes(),protectedMeshes=before.filter(m=>m.metadata||m.physicsBody);
  for(const [i,m] of before.entries())if(m.name.startsWith('courtyard-end-grain-')){
    const uv=m.getVerticesData('uv');
    m.setVerticesData('uv',uv.map(v=>(v+i%19)/20));
  }
  const original=faces(before);
  batchTimber(root,shadows);
  const after=root.getChildMeshes(),casters=shadows.getShadowMap().renderList;
  assert.ok(after.length<before.length/2,'expect a substantial reduction in decorative meshes');
  const actual=faces(after);
  assert.equal(original.length,actual.length);
  assert.equal(original.findIndex((tri,i)=>tri!==actual[i]),-1,'first reordered or altered corner');
  for(const m of [...protectedMeshes,animated,parent,unlit,unknown])assert.ok(after.includes(m)&&!m.isDisposed(),m.name);
  for(const b of allBodies)assert.equal(b.transformNode.physicsBody,b);
  assert.ok(casters.every(m=>after.includes(m)&&!m.isDisposed()));
  assert.equal(new Set(casters).size,casters.length);
  for(const m of after.filter(m=>m.name.startsWith('timber-trim-')))assert.ok(casters.includes(m));
  assert.ok(!casters.includes(unlit));
  batchTimber(root,shadows);
  assert.equal(after.length,root.getChildMeshes().length);
});
