import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {AUTUMN_COURT as court,AUTUMN_LAYOUT} from '../lib/autumn-court.js';
import {TILE_COURT as original,TILE_LAYOUT,courtClearance} from '../lib/tile-court.js';
import {spatialLaunch,spatialCameraFrame} from '../lib/spatial-lab-session.js';
import {advanceFlightCamera} from '../lib/flight-framing.js';
import {createPlaygroundShelf,validPlaygroundEntry} from '../lib/playgrounds-shelf.js';

const xyz=([x,y,z])=>({x,y,z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const claims=shot=>shot.record.evidence.filter(e=>e.kind==='redirect').map(e=>e.feature);
const shoot=(h,patch={})=>h.shoot({...court.defaultSetup,...patch},{fullPath:true});
const contract=c=>({...c.playground,station:c.station});
const setup=(carriageMode,yaw,elevation,power)=>({...court.defaultSetup,carriageMode,yaw,elevation,charge:power/100});

test('Only the approach directions change. The creek remains scenery and all 51 physical meshes are unchanged',()=>{
  const a=architectureHarness(original),b=architectureHarness(court);
  try{
    assert.deepEqual(court.bounds,original.bounds);
    assert.deepEqual(court.stationChoices.slice(0,2),original.stationChoices);
    assert.equal(b.resources().staticBodies,51);
    assert.equal(b.resources().casters,a.resources().casters);
    assert.equal(b.resources().materials,a.resources().materials);
    assert.equal(b.resources().meshes-a.resources().meshes,2);
    for(const [i,body] of b.world.bodies.entries()){
      const m=body.body.transformNode,before=a.world.bodies[i].body.transformNode;
      assert.equal(m.name,before.name);
      assert.deepEqual(m.getVerticesData('position'),before.getVerticesData('position'));
      assert.deepEqual(m.getIndices(),before.getIndices());
    }
    const {minX,maxX,minZ,maxZ}=court.bounds;
    const m=b.world.meshes.find(m=>m.name==='court-foothills');
    const p=m.getVerticesData('position'),indices=m.getIndices();
    for(let i=0;i<indices.length;i+=3){
      const pts=[indices[i],indices[i+1],indices[i+2]];
      assert.ok(pts.every(j=>p[j*3]<minX)||pts.every(j=>p[j*3]>maxX)||
        pts.every(j=>p[j*3+2]<minZ)||pts.every(j=>p[j*3+2]>maxZ));
    }
    assert.ok(Object.values(b.disposeWorld()).every(n=>n===0));
  }finally{a.dispose();b.scene.dispose();b.engine.dispose();}
});

test('Legacy stations replay complete paths, impact histories and decisions across court versions',()=>{
  const a=architectureHarness(original),b=architectureHarness(court);
  try{
    for(const patch of [{},{carriageMode:'grove'},{railIndex:0,yaw:-22,elevation:34,charge:1},
      {yaw:-18,elevation:60,charge:.55},setup('grove',24,26,45),{elevation:34,charge:.84}]){
      const before=shoot(a,patch),after=shoot(b,patch);
      for(const key of ['environment','endEnvironment']){
        assert.deepEqual(before.record[key],{layout:TILE_LAYOUT});
        assert.deepEqual(after.record[key],{layout:AUTUMN_LAYOUT});
        delete after.record[key];delete before.record[key];
      }
      assert.deepEqual(after,before);
    }
  }finally{a.dispose();b.dispose();}
});

test('Both new rails are clear at address over the aim sweep, with the carriage and muzzle in view',()=>{
  for(const id of ['cross','ridge'])for(const railIndex of [0,1,2])
    for(let yaw=-70;yaw<=70;yaw+=2)for(const elevation of [5,14,45,85]){
      const s={...setup(id,yaw,elevation,85),railIndex};
      const {rail,muzzle}=spatialLaunch(court,s);
      const pivot={...rail,y:rail.y+1.55},eye=xyz(spatialCameraFrame(court,s,1280,800).position);
      for(const [a,b] of [[pivot,muzzle],[muzzle,eye],[pivot,eye]])
        assert.ok(courtClearance(a,b)>=distance(a,b)-.001);
    }
});

function follow({record,path}){
  const rig=court.flightPresentation;
  const initial=spatialCameraFrame(court,record.setup,1280,800);
  let frame={...initial,position:xyz(initial.position),target:xyz(initial.target)},prev=null;
  for(let i=0;i<path.length;i+=2){
    const p=xyz(path[i].slice(1)),desired=rig.desired(p,null,null,record.setup);
    frame=rig.constrain(advanceFlightCamera(frame,p,prev,desired,1/60,1.5),p);
    assert.ok(courtClearance(p,frame.position)>=distance(p,frame.position)-.001);
    prev=p;
  }
}

test('Roof pairs tolerate small variations, while a three-roof crossing needs closer aim',()=>{
  const h=architectureHarness(court);
  try{
    for(const [id,yaw,e,p,sequence,n] of [
      ['cross',-6,46,65,['middle-tower-tiles','lower-tower-tiles'],6],
      ['cross',-12,38,65,['lower-tower-tiles','gallery-roof'],6],
      ['ridge',6,38,45,['middle-tower-tiles','upper-tower-tiles'],6],
      ['cross',0,34,65,['lower-tower-tiles','gallery-roof','great-hall-roof'],2],
    ]){
      const matches=shot=>shot.record.reason==='first-ground-contact'&&
        claims(shot).filter(s=>/-(roof|tiles)$/.test(s)).join()===sequence.join();
      const line=shoot(h,setup(id,yaw,e,p));
      assert.ok(matches(line));
      assert.equal(line.record.contacts.at(-1).body,'court-gravel');
      if(id==='cross'&&yaw===-6){
        const middle=line.impacts.find(i=>i.body==='court-middle-tower-tiles');
        const lower=line.impacts.filter(i=>i.body==='court-lower-tower-tiles');
        // An upward strike below the middle eave, then a downward catch.
        assert.ok(middle.point[1]<18.3&&middle.incoming[1]>10&&middle.outgoing[1]<0);
        assert.ok(lower[0].point[1]>10.3&&lower[0].incoming[1]<-10&&lower.some(i=>i.outgoing[1]>10));
      }
      follow(line);
      const near=[[.5,0,0],[-.5,0,0],[0,.5,0],[0,-.5,0],[0,0,1],[0,0,-1]];
      assert.equal(near.filter(([dx,dy,dp])=>matches(shoot(h,setup(id,yaw+dx,e+dy,p+dp)))).length,n);
    }
    const low=shoot(h,setup('cross',0,6,0)),out=shoot(h,setup('cross',0,60,85));
    assert.deepEqual(low.record.contacts.map(c=>c.body),['court-gravel']);
    assert.deepEqual(claims(low),[]);
    assert.equal(out.record.reason,'out-of-bounds');
    assert.deepEqual(claims(out),[]);
  }finally{h.dispose();}
});

test('Gallery launch height is part of the kept line. Recall and storage are isolated from the old layout',()=>{
  const h=architectureHarness(court);
  try{
    const first=shoot(h,setup('ridge',6,38,45)),{record}=first;
    const recalled=h.session.action('recall');
    assert.equal(h.session.flight,null);
    assert.deepEqual(shoot(h,recalled),first);
    const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const shelf=createPlaygroundShelf(contract(court),store),{muzzle}=spatialLaunch(court,recalled);
    const entry=shelf.keep(record,[[0,muzzle.x,muzzle.y,muzzle.z],[record.elapsed,...record.position]],'unknown');
    assert.equal(createPlaygroundShelf(contract(original),store).entries().length,0);
    assert.deepEqual(createPlaygroundShelf(contract(court),store).get(entry.id).record.setup,record.setup);
    assert.ok(!validPlaygroundEntry(entry,contract(original)));
    entry.record.station.y=0;
    assert.ok(!validPlaygroundEntry(entry,contract(court)));
    assert.throws(()=>h.world.environment.restore({layout:TILE_LAYOUT}));
    assert.throws(()=>original.station(recalled));
  }finally{h.dispose();}
});
