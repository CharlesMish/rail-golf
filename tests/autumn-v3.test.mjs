import test from 'node:test';
import assert from 'node:assert/strict';
import {PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {AUTUMN_V3 as court,AUTUMN_V3_LAYOUT,autumnSolids} from '../lib/autumn-v3.js';
import {AUTUMN_COURT as earlier,AUTUMN_LAYOUT} from '../lib/autumn-court.js';
import {courtClearance} from '../lib/tile-court.js';
import {spatialLaunch,spatialCameraFrame} from '../lib/spatial-lab-session.js';
import {advanceFlightCamera} from '../lib/flight-framing.js';
import {createPlaygroundShelf,validPlaygroundEntry} from '../lib/playgrounds-shelf.js';

const xyz=([x,y,z])=>({x,y,z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const setup=(yaw,elevation,power,carriageMode='cross',railIndex=1)=>({railIndex,carriageMode,yaw,elevation,charge:power/100});
const shoot=(h,...args)=>h.shoot(setup(...args),{fullPath:true});
const contract=c=>({...c.playground,station:c.station});
const claims=shot=>shot.record.evidence.filter(e=>e.kind==='redirect').map(e=>e.feature);

function roofTriangles(mesh,cutoff){
  const p=mesh.getVerticesData('position'),ids=mesh.getIndices(),edges=new Map(),outer=[];
  for(let i=0;i<ids.length;i+=3){
    const tri=[0,1,2].map(j=>Array.from(p.slice(3*ids[i+j],3*ids[i+j]+3)));
    const v=tri.map(point=>point.map(x=>Math.round(x*10000)).join(','));
    for(let j=0;j<3;j++){
      const a=v[j],b=v[(j+1)%3];
      assert.notEqual(a,b);
      const key=a<b?a+' '+b:b+' '+a;
      if(!edges.has(key))edges.set(key,[]);
      edges.get(key).push(a<b?1:-1);
    }
    if(tri.every(([x,,z])=>Math.max(Math.abs(x+21),Math.abs(z-52))>cutoff))outer.push(tri);
  }
  for(const pair of edges.values())assert.deepEqual(pair.sort(),[-1,1],mesh.name+' is open');
  return outer;
}

test('Film and Havok share indexed solids. Only the two intermediate roof joints and buried stones change',()=>{
  const a=architectureHarness(earlier),b=architectureHarness(court);
  try{
    const before=new Map(a.world.bodies.map(body=>[body.body.transformNode.name,body.body.transformNode]));
    const film=autumnSolids();
    assert.equal(film.length,50);
    assert.equal(b.resources().staticBodies,film.length);
    const changed=[];
    for(const [i,body] of b.world.bodies.entries()){
      const mesh=body.body.transformNode,old=before.get(mesh.name);
      const {id,positions,indices,colors}=film[i];
      assert.equal(mesh.name,'court-'+id);
      assert.equal(mesh,b.world.meshes[i]);
      assert.equal(body.shape.type,PhysicsShapeType.MESH);
      assert.deepEqual(mesh.getVerticesData('position'),positions);
      assert.deepEqual(mesh.getVerticesData('color'),colors);
      assert.deepEqual(mesh.getIndices(),indices);
      if(/-(lower|middle)-tower-tiles$/.test(mesh.name)){
        const cutoff=mesh.name.includes('lower')?4.90:4.18;
        const outer=roofTriangles(mesh,cutoff);
        assert.equal(outer.length,480);
        assert.deepEqual(outer,roofTriangles(old,cutoff));
        changed.push(id);
      }else if(id==='middle-tower'||id==='upper-tower'){
        changed.push(id);
      }else{
        assert.deepEqual(positions,old.getVerticesData('position'));
        assert.deepEqual(indices,old.getIndices());
      }
      before.delete(mesh.name);
    }
    assert.deepEqual(changed,['lower-tower-tiles','middle-tower','middle-tower-tiles','upper-tower']);
    assert.deepEqual([...before.keys()],['court-west-inner-stones']);
    const stones=before.get('court-west-inner-stones').getVerticesData('position');
    for(let i=0;i<stones.length;i+=3){
      assert.ok(Math.abs(stones[i]+21)<9&&stones[i+1]<2.8&&Math.abs(stones[i+2]-52)<9);
    }
    // Through both old gaps, rays now meet the faces of the new supporting drums.
    for(const [y,w] of [[14,8.8],[21.8,6.6]])for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const from={x:-21+dx*9,y,z:52+dz*9},toward={x:-21,y,z:52};
      assert.ok(courtClearance(from,toward)>9-w/2+1);
      assert.ok(Math.abs(courtClearance(from,toward,true)-(9-w/2))<1e-6);
    }
    film[0].positions[0]=12000;
    assert.notEqual(autumnSolids()[0].positions[0],12000);
    assert.ok(Object.values(b.disposeWorld()).every(n=>n===0));
  }finally{a.dispose();b.scene.dispose();b.engine.dispose();}
});

test('The turntable gains 55° east without moving any stop or obstructing launch sight lines',()=>{
  for(const railIndex of [0,1,2])for(let yaw=-70;yaw<=70;yaw+=2)for(const elevation of [5,14,45,85]){
    const s=setup(yaw,elevation,85,'cross',railIndex);
    const {rail,muzzle,aim}=spatialLaunch(court,s);
    assert.deepEqual(rail,spatialLaunch(earlier,s).rail);
    assert.ok(Math.abs(Math.atan2(aim.x,aim.z)*180/Math.PI-(yaw-15))<1e-6);
    const pivot={...rail,y:rail.y+1.55},eye=xyz(spatialCameraFrame(court,s,1280,800).position);
    for(const [a,b] of [[pivot,muzzle],[muzzle,eye],[pivot,eye]])
      assert.ok(courtClearance(a,b,true)>=distance(a,b)-.001);
  }
});

function follow({record,path}){
  const rig=court.flightPresentation;
  const initial=spatialCameraFrame(court,record.setup,1280,800);
  let frame={...initial,position:xyz(initial.position),target:xyz(initial.target)},prev=null;
  for(let i=0;i<path.length;i+=2){
    const p=xyz(path[i].slice(1)),desired=rig.desired(p,null,null,record.setup);
    frame=rig.constrain(advanceFlightCamera(frame,p,prev,desired,1/60,1.5),p);
    assert.ok(courtClearance(p,frame.position,true)>=distance(p,frame.position)-.001);
    prev=p;
  }
}

test('Havok gives new eastward journeys, opposed tower eaves, a low miss and an exit',()=>{
  const a=architectureHarness(earlier),b=architectureHarness(court);
  try{
    for(const [args,sequence] of [
      [[60,22,55],['gallery-roof','great-hall','landing-3']],
      [[-61,46,65],['middle-tower-tiles','lower-tower-tiles']],
      [[6,38,45,'ridge'],['middle-tower-tiles','upper-tower-tiles']],
      [[-55,34,65],['lower-tower-tiles','gallery-roof','great-hall-roof','hall-terrace']],
    ]){
      const line=shoot(b,...args);
      assert.equal(line.record.reason,'first-ground-contact');
      assert.equal(line.record.contacts.at(-1).body,'court-gravel');
      assert.deepEqual(claims(line),sequence);
      follow(line);
    }
    const low=shoot(b,-55,6,0),high=shoot(b,-55,60,85);
    assert.deepEqual(low.record.contacts.map(c=>c.body),['court-gravel']);
    assert.deepEqual(claims(low),[]);
    assert.equal(high.record.reason,'out-of-bounds');
    assert.deepEqual(high.record.contacts,[]);
    // Reproduce identical absolute aim, including two lines hitting revised
    // roofs on the unchanged outer eaves. Compare at 120 Hz, not endpoints.
    for(const [yaw,e,p,id] of [[0,14,85,'approach'],[-10,24,65,'grove'],[-67,38,65],[-55,34,65]]){
      const before=shoot(a,id?yaw:yaw+55,e,p,id),after=shoot(b,yaw,e,p,id);
      for(const key of ['path','impacts'])assert.deepEqual(after[key],before[key]);
      for(const key of ['evidence','contacts','position','elapsed','reason'])assert.deepEqual(after.record[key],before.record[key]);
    }
  }finally{a.dispose();b.dispose();}
});

test('Earlier four-station shelf is isolated. Restored lines retain the new fan as well as the original track',()=>{
  const a=architectureHarness(earlier),b=architectureHarness(court);
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  function keep(config,shot){
    const {record}=shot,{muzzle}=spatialLaunch(config,record.setup);
    return createPlaygroundShelf(contract(config),storage).keep(record,[[0,muzzle.x,muzzle.y,muzzle.z],[record.elapsed,...record.position]],'unknown');
  }
  try{
    const first=keep(earlier,shoot(a,5,22,55)),snapshot=[...data.values()][0];
    const line=shoot(b,60,22,55),entry=keep(court,line);
    const recall=b.session.action('recall');
    assert.equal(b.session.flight,null);
    assert.deepEqual(b.shoot(recall,{fullPath:true}),line);
    assert.equal(entry.layout,AUTUMN_V3_LAYOUT);
    assert.equal(first.layout,AUTUMN_LAYOUT);
    assert.equal([...data.values()][0],snapshot);
    assert.equal(data.size,2);
    assert.deepEqual(createPlaygroundShelf(contract(earlier),storage).get(first.id).record.setup,first.record.setup);
    assert.deepEqual(createPlaygroundShelf(contract(court),storage).get(entry.id).record.setup,recall);
    assert.ok(!validPlaygroundEntry(first,contract(court)));
    assert.ok(!validPlaygroundEntry(entry,contract(earlier)));
    entry.record.station.railYaw=-15;
    assert.ok(!validPlaygroundEntry(entry,contract(court)));
    assert.throws(()=>b.world.environment.restore(first.record.environment));
    assert.throws(()=>a.world.environment.restore(line.record.environment));
  }finally{a.dispose();b.dispose();}
});
