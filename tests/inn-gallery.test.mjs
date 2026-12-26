import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {AUTUMN_V3} from '../lib/autumn-v3.js';
import {AUTUMN_COURT} from '../lib/autumn-court.js';
import {GALLERY_FACE as face} from '../lib/inn-court.js';
import {buildInn,buildScreens} from '../lib/inn-kit.js';

// Split the court's paint into the triangles on the gallery's west face and all the rest.
function paint(world){
  const mesh=world.meshes.find(m=>m.name==='court-paint');
  const p=mesh.getVerticesData('position'),n=mesh.getVerticesData('normal'),ids=mesh.getIndices(),wall=[],normals=[];
  for(let i=0;i<ids.length;i+=3){
    const tri=[0,1,2].map(k=>Array.from(p.slice(3*ids[i+k],3*ids[i+k]+3)));
    if(tri.every(([x,y,z])=>x<face.x&&x>face.x-.2&&y>face.y-.01&&y<face.y+face.height+.01&&Math.abs(z-face.z)<face.length/2+.01)){
      wall.push(tri);normals.push(Array.from(n.slice(3*ids[i],3*ids[i]+3)));
    }
  }
  return {wall,normals,total:ids.length/3};
}

test('Inn windows replace only the paint on the garden side of the east gallery',()=>{
  const now=architectureHarness(AUTUMN_V3),earlier=architectureHarness(AUTUMN_COURT);
  try{
    const a=paint(now.world),b=paint(earlier.world);
    // The earlier court keeps its eleven lattice bays.
    assert.equal(b.wall.length,378);
    assert.ok(a.wall.length>1500&&a.wall.length<2600,'a distant wall should stay light');
    const points=a.wall.flat(),span=k=>[Math.min(...points.map(v=>v[k])),Math.max(...points.map(v=>v[k]))];
    const near=(got,want)=>got.forEach((v,i)=>assert.ok(Math.abs(v-want[i])<1e-3,got+' '+want));
    near(span(1),[face.y,face.y+face.height]);
    near(span(2),[face.z-face.length/2,face.z+face.length/2]);
    // Between 12 and 50 mm proud, the same depth as the lattice, facing the garden.
    near(span(0),[face.x-.05,face.x-.012]);
    assert.ok(a.normals.every(([x])=>x<-.999));
    // One batch, no body, no shadow caster.
    const mesh=now.world.meshes.find(m=>m.name==='court-paint');
    assert.equal(now.world.meshes.filter(m=>/paint/.test(m.name)).length,1);
    assert.ok(!now.casters.has(mesh));
    assert.ok(now.world.bodies.every(body=>body.body.transformNode!==mesh));
    const solid=h=>h.world.meshes.find(m=>m.name==='court-east-gallery');
    for(const kind of ['position','color'])assert.deepEqual(solid(now).getVerticesData(kind),solid(earlier).getVerticesData(kind));
    assert.deepEqual(solid(now).getIndices(),solid(earlier).getIndices());
  }finally{now.dispose();earlier.dispose();}
});

test('A ball meets the same gallery wall behind the new windows',()=>{
  const now=architectureHarness(AUTUMN_V3),earlier=architectureHarness(AUTUMN_COURT);
  try{
    let walls=0;
    for(const yaw of [-15,-5,5,10])for(const elevation of [8,16,24])for(const charge of [.5,.65,.85]){
      const setup={carriageMode:'grove',railIndex:1,yaw,elevation,charge};
      const a=now.shoot(setup,{fullPath:true}),b=earlier.shoot(setup,{fullPath:true});
      if(![...a.record.contacts,...b.record.contacts].some(c=>c.body==='court-east-gallery'))continue;
      walls++;
      assert.deepEqual(a.path,b.path);assert.deepEqual(a.impacts,b.impacts);
    }
    assert.ok(walls>0,'the grid should reach the wall');
  }finally{now.dispose();earlier.dispose();}
});

test('The inn kit repeats itself and refuses recipes it cannot build',()=>{
  const once=buildScreens({length:37}),again=buildScreens({length:37});
  assert.deepEqual(once.parts[0].paint.positions,again.parts[0].paint.positions);
  assert.equal(once.parts[0].solid.indices.length,0);
  assert.throws(()=>buildScreens({bays:11,length:37}),RangeError);
  assert.throws(()=>buildInn({storeys:4}),RangeError);
  assert.throws(()=>buildInn({bays:2}),/odd number/);
});
