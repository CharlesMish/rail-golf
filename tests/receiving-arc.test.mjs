import test from 'node:test';
import assert from 'node:assert/strict';
import {PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {RECEIVING_ARC,RECEIVING_ARC_CONFIGS,BEND_PLATES,arcBounds,arcMeshData,arcPlanes,facetClearance,bendLayout} from '../lib/receiving-arc.js';
import {arcShot,arcNeighbors} from '../scripts/receiving-arc/probe.mjs';
import {createPlaygroundShelf,validPlaygroundEntry} from '../lib/playgrounds-shelf.js';
import {spatialLaunch} from '../lib/spatial-lab-session.js';
import {validateInstrument} from '../lib/instrument-foundry.js';
import {WORLDCRAFT_CATALOG} from '../lib/worldcraft-model.js';
import {RAIL_RULES} from '../lib/rail-golf-v02.js';
import descending from '../worlds/instruments/descending-resonance/instrument.json' with {type:'json'};

const EAST={railIndex:1,yaw:4,elevation:16,charge:.55};
const WEST={railIndex:1,yaw:-4,elevation:16,charge:.55};
const CENTER={railIndex:1,yaw:0,elevation:18,charge:.55};
const pieces=result=>result.resonance.impacts.map(impact=>impact.piece);

function manifold(data){
  const edges=new Map();
  for(let k=0;k<data.indices.length;k+=3)for(let e=0;e<3;e++){
    const a=data.indices[k+e],b=data.indices[k+(e+1)%3],key=a<b?`${a},${b}`:`${b},${a}`;
    edges.set(key,(edges.get(key)||0)+1);
  }
  return {edges,bad:[...edges.values()].filter(count=>count!==2).length,euler:data.positions.length/3-edges.size+data.indices.length/3};
}
function outward(data){
  let inward=0;
  for(let k=0;k<data.indices.length;k+=3){
    const at=index=>[data.positions[index*3],data.positions[index*3+1],data.positions[index*3+2]];
    const a=at(data.indices[k]),b=at(data.indices[k+1]),c=at(data.indices[k+2]);
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=-(uy*vz-uz*vy),ny=-(uz*vx-ux*vz),nz=-(ux*vy-uy*vx);
    const mx=(a[0]+b[0]+c[0])/3,my=(a[1]+b[1]+c[1])/3,mz=(a[2]+b[2]+c[2])/3;
    if(nx*(mx-data.centre[0])+ny*(my-data.centre[1])+nz*(mz-data.centre[2])<=1e-6)inward++;
  }
  return inward;
}

test('the bow is a closed convex prism and the cup is a closed concave mesh of the same profile',()=>{
  const bulge=arcMeshData('bulge'),cup=arcMeshData('cup'),bulgeSkin=manifold(bulge),cupSkin=manifold(cup);
  assert.equal(bulgeSkin.bad,0);assert.equal(bulgeSkin.euler,2);assert.equal(bulge.indices.length/3,40);assert.equal(outward(bulge),0);
  assert.equal(cupSkin.bad,0);assert.equal(cupSkin.euler,2);assert.equal(cup.indices.length/3,48);assert.equal(outward(cup),0);
  const worldZ=(data,index)=>data.positions[index*3+2];
  const bulgeZ=[...Array(bulge.positions.length/3)].map((_,index)=>worldZ(bulge,index));
  assert.ok(Math.min(...bulgeZ)<=-RECEIVING_ARC.sagitta+1e-6);
  assert.ok(arcPlanes('bulge').length>=12);
  const lift=RECEIVING_ARC.zChord;
  for(let index=0;index<bulge.positions.length/3;index++){
    const point=[bulge.positions[index*3],bulge.positions[index*3+1],bulge.positions[index*3+2]+lift];
    for(const [x,y,z,d] of arcPlanes('bulge'))assert.ok(x*point[0]+y*point[1]+z*point[2]<=d+1e-4);
  }
  const cupFront=cup.positions.length/3-4;
  let recessed=false;
  for(let index=0;index<cupFront;index++)if(Math.abs(cup.positions[index*3])<1e-6&&cup.positions[index*3+2]>-RECEIVING_ARC.sagitta+1)recessed=true;
  assert.equal(recessed,true,'the cup center sits behind its wings');
  const clearance=facetClearance();
  assert.equal(clearance.ballFitsOnFacet,true);
  assert.ok(clearance.facetSagitta<RAIL_RULES.projectileRadius/10,'one facet is flat at the scale of the ball');
  const gap=arcBounds('bulge').minZ-(BEND_PLATES[1].z+WORLDCRAFT_CATALOG.plate.depth/2);
  assert.ok(gap>RAIL_RULES.projectileRadius*4);
});

test('ordinary neighbors reach a side plate from the bow and not from the flat, cup, or dull wall',()=>{
  const harnesses=Object.fromEntries(['bulge','flat','cup','damped'].map(shape=>[shape,architectureHarness(RECEIVING_ARC_CONFIGS[shape])]));
  try{
    const bendBody=shape=>harnesses[shape].world.meshes.find(mesh=>mesh.name==='worldcraft-object-bend').physicsBody;
    assert.equal(bendBody('bulge').shape.type,PhysicsShapeType.CONVEX_HULL);
    assert.equal(bendBody('flat').shape.type,PhysicsShapeType.BOX);
    assert.equal(bendBody('cup').shape.type,PhysicsShapeType.MESH);
    assert.equal(bendBody('damped').shape.type,PhysicsShapeType.BOX);
    assert.equal(bendBody('bulge').shape.material.restitution,WORLDCRAFT_CATALOG.bank.restitution);
    assert.equal(bendBody('damped').shape.material.restitution,WORLDCRAFT_CATALOG.block.restitution);
    assert.equal(bendBody('flat').shape.material.restitution,bendBody('bulge').shape.material.restitution);
    for(const [setup,side] of [[EAST,'east'],[WEST,'west']]){
      for(const shape of ['bulge','flat','cup','damped']){
        const shot=arcShot(harnesses[shape],setup);
        const got=pieces(shot);
        assert.deepEqual(got,shape==='bulge'?['bend',side]:['bend'],shape);
        const hits=shot.impacts.filter(impact=>impact.body==='worldcraft-object-bend');
        const planes=arcPlanes(shape).map(plane=>{const length=Math.hypot(...plane.slice(0,3));return plane.slice(0,3).map(value=>value/length);});
        for(const hit of hits){
          const length=Math.hypot(...hit.normal);
          assert.ok(planes.some(plane=>Math.abs(plane.reduce((sum,value,index)=>sum+value*hit.normal[index]/length,0))>.999));
        }
        for(const neighbor of arcNeighbors(setup)){
          assert.equal(neighbor.rejected,false,neighbor.control);
          const heard=pieces(arcShot(harnesses[shape],neighbor.setup));
          assert.deepEqual(heard,shape==='bulge'?['bend',side]:['bend'],`${shape} ${neighbor.control} ${neighbor.delta}`);
        }
        for(const originX of [-.5,.5])assert.deepEqual(pieces(arcShot(harnesses[shape],{...setup,originX})),shape==='bulge'?['bend',side]:['bend'],`${shape} origin ${originX}`);
      }
    }
    const center=Object.fromEntries(['bulge','flat','damped'].map(shape=>[shape,arcShot(harnesses[shape],CENTER)]));
    assert.deepEqual(pieces(center.bulge),['bend']);
    assert.equal(center.bulge.resonance.impacts[0].gain,center.flat.resonance.impacts[0].gain);
    assert.equal(center.damped.resonance.impacts[0].gain,center.flat.resonance.impacts[0].gain);
    assert.equal(center.bulge.resonance.impacts[0].time,center.flat.resonance.impacts[0].time);
    assert.notDeepEqual(pieces(arcShot(harnesses.bulge,{...EAST,railIndex:2})),['bend','east']);
    assert.deepEqual(pieces(arcShot(harnesses.flat,{...EAST,railIndex:2})),['bend','east']);
    assert.deepEqual(pieces(arcShot(harnesses.bulge,{railIndex:1,yaw:0,elevation:40,charge:.8})),[]);
  }finally{for(const harness of Object.values(harnesses))harness.dispose();}
});

test('study keeps restore only their own form and a bow is not an Instrument Foundry piece',()=>{
  const harness=architectureHarness(RECEIVING_ARC_CONFIGS.bulge);
  try{
    const result=arcShot(harness,EAST);
    const contract={...RECEIVING_ARC_CONFIGS.bulge.playground,station:RECEIVING_ARC_CONFIGS.bulge.station};
    const shelf=createPlaygroundShelf(contract,null);
    const muzzle=spatialLaunch(RECEIVING_ARC_CONFIGS.bulge,result.record.setup).muzzle;
    const entry=shelf.keep(result.record,[[0,muzzle.x,muzzle.y,muzzle.z],...result.path.map(point=>point.slice(0,4))],'f69c5e1');
    assert.equal(validPlaygroundEntry(entry,contract),true);
    assert.equal(validPlaygroundEntry(entry,{...RECEIVING_ARC_CONFIGS.flat.playground,station:RECEIVING_ARC_CONFIGS.flat.station}),false);
    assert.throws(()=>harness.world.environment.restore({layout:bendLayout('flat')}));
    harness.world.environment.restore(entry.record.environment);
    const forged=structuredClone(descending);
    forged.preset.objects[0].kind='bend';
    assert.throws(()=>validateInstrument(forged));
    assert.equal(harness.world.bodies.length,4);
    const cleaned=harness.disposeWorld();
    assert.equal(cleaned.staticBodies+cleaned.dynamicBodies+cleaned.meshes+cleaned.materials+cleaned.casters,0);
  }finally{harness.dispose();}
});
