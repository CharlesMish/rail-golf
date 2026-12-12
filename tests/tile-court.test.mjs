import assert from 'node:assert/strict';
import test from 'node:test';
import {PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {TILE_COURT as court,TILE_LAYOUT,courtClearance} from '../lib/tile-court.js';
import {spatialLaunch,spatialCameraFrame} from '../lib/spatial-lab-session.js';
import {advanceFlightCamera} from '../lib/flight-framing.js';
import {createPlaygroundShelf,validPlaygroundEntry} from '../lib/playgrounds-shelf.js';
import {PLACES_ARCHITECTURE_RAMP as exchange} from '../lib/places-architecture.js';

const xyz=([x,y,z])=>({x,y,z});
const vec=(x,y,z)=>({x,y,z});
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const claims=({record})=>record.evidence.filter(e=>e.kind==='redirect').map(e=>e.feature);
const shoot=(h,setup={})=>h.shoot({...court.defaultSetup,...setup},{fullPath:true});

// Follow an actual 120 Hz trace at a simulated 60 Hz. A constrained eye may
// shift sides under an eave, but the centre must remain in direct view.
function visible({path,record},smooth=false){
  const rig=court.flightPresentation;
  const start=spatialCameraFrame(court,record.setup,1280,800);
  let frame={...start,position:xyz(start.position),target:xyz(start.target)},prev=null;
  for(let i=0;i<path.length;i+=2){
    const p=xyz(path[i].slice(1));
    const next=rig.constrain(advanceFlightCamera(frame,p,prev,rig.desired(p),1/60,1.5),p);
    const distance=length(p,next.position);
    assert.ok(distance>2 && courtClearance(p,next.position)>=distance-.001);
    if(smooth)assert.ok(length(next.position,frame.position)<2,'discontinuous opening camera');
    frame=next;prev=p;
  }
}

test('Autumn Court uses its actual surfaces and leaves the gate open',()=>{
  const h=architectureHarness(court);
  try{
    const {bodies,meshes}=h.world;
    assert.equal(bodies.length,51);
    assert.equal(meshes.length,bodies.length+3);
    for(const [i,b] of bodies.entries()){
      assert.equal(b.body.transformNode,meshes[i]);
      assert.equal(b.shape.type,PhysicsShapeType.MESH);
    }
    // Check every folded ridge, corner seam, soffit and fascia closes.
    for(const mesh of meshes.filter(m=>/roof|tiles|coping/.test(m.name))){
      const coords=mesh.getVerticesData('position'),ids=mesh.getIndices(),edges=new Map();
      const vertex=i=>Array.from(coords.slice(i*3,i*3+3),x=>Math.round(x*10000)).join(',');
      for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){
        const a=vertex(ids[i+j]),b=vertex(ids[i+(j+1)%3]);
        assert.notEqual(a,b);
        const key=a<b?a+' '+b:b+' '+a;
        edges.set(key,(edges.get(key)??0)+(a<b?1:-1));
      }
      assert.ok([...edges.values()].every(e=>e===0),mesh.name);
    }
    const gap=(x,y)=>courtClearance(vec(x,y,10),vec(x,y,45));
    assert.equal(gap(0,4),35);
    assert.ok(gap(6.45,4)<13 && gap(0,8.5)<13);
    assert.throws(()=>h.world.environment.restore({layout:exchange.playground.layout}));
    assert.throws(()=>court.station({carriageMode:'forecourt'}));
    assert.ok(Object.values(h.disposeWorld()).every(n=>n===0));
  }finally{h.scene.dispose();h.engine.dispose();}
});

test('Low gate return, clean passage, blocked lintel, high miss and opposed eaves',()=>{
  const h=architectureHarness(court);
  try{
    const opening=shoot(h);
    assert.deepEqual(claims(opening),['landing-3']);
    assert.equal(opening.record.reason,'first-ground-contact');
    assert.equal(opening.record.contacts.at(-1).body,'court-gravel');
    assert.ok(opening.path.some(([,x,y,z])=>z>59&&Math.abs(x)<.1&&y>2));
    assert.ok(opening.record.position[2]<20);
    visible(opening,true);
    const passage=shoot(h,{elevation:5,charge:.84});
    assert.deepEqual(passage.record.contacts.map(c=>c.body),['court-gravel']);
    assert.ok(passage.record.position[2]>32);
    assert.deepEqual(claims(shoot(h,{elevation:18,charge:.84})),['gate-lintel']);
    const miss=shoot(h,{elevation:34,charge:.84});
    assert.equal(miss.record.reason,'out-of-bounds');
    assert.deepEqual(miss.record.contacts,[]);
    const tower=shoot(h,{railIndex:0,yaw:-22,elevation:34,charge:1});
    assert.deepEqual(claims(tower),['upper-tower-tiles','middle-tower-tiles']);
    const hit=s=>tower.impacts.find(i=>i.body==='court-'+s+'-tower-tiles');
    // An ascending strike against the underside turns down, then a lower
    // roof catches the descending projectile. No fabricated cascade.
    assert.ok(hit('upper').incoming[1]>0&&hit('upper').outgoing[1]<0);
    assert.ok(hit('middle').incoming[1]<0&&hit('middle').point[1]>18.3);
    assert.ok(tower.impacts.some(i=>i.body==='court-middle-tower-tiles'&&i.outgoing[1]>10));
    visible(tower,true);
    const long=shoot(h,{yaw:-18,elevation:60,charge:.55});
    assert.deepEqual(claims(long),['lower-tower-tiles','great-hall-roof','gallery-roof']);
    assert.equal(long.record.reason,'first-ground-contact');
    visible(long);
  }finally{h.dispose();}
});

test('Maple walk has its own journey and restores silently on its own shelf',()=>{
  const h=architectureHarness(court);
  try{
    const first=shoot(h,{carriageMode:'grove'});
    assert.deepEqual(claims(first),['gallery-terrace','north-wall','east-coping','east-plaster-wall']);
    visible(first);
    const {record}=first;
    const recalled=h.session.action('recall');
    assert.equal(h.session.flight,null);
    assert.deepEqual(recalled,record.setup);
    const replay=shoot(h,recalled);
    assert.deepEqual(replay.record,record);
    assert.deepEqual(replay.path,first.path);
    const contract={...court.playground,station:court.station};
    const shelf=createPlaygroundShelf(contract,null),{muzzle}=spatialLaunch(court,recalled);
    const entry=shelf.keep(record,[[0,muzzle.x,muzzle.y,muzzle.z],[record.elapsed,...record.position]],'unknown');
    assert.equal(entry.layout,TILE_LAYOUT);
    assert.ok(validPlaygroundEntry(entry,contract));
    assert.equal(validPlaygroundEntry(entry,{...exchange.playground,station:exchange.station}),false);
    entry.record.environment.layout=exchange.playground.layout;
    assert.equal(validPlaygroundEntry(entry,contract),false);
  }finally{h.dispose();}
});
