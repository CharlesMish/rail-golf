import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Vector3,VertexBuffer} from '@babylonjs/core';
import {architectureHarness,havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {timberFixture} from './helpers/open-timber-physics.mjs';
import {OPEN_TIMBER_CARDS,OPEN_TIMBER_SCENE} from '../lib/open-timber.js';
import {TIMBER_FILM_DIGEST,TIMBER_FILM_PARTS,TIMBER_FILM_NAMES} from '../lib/timber-film-geometry.js';
import {TIMBER_MUSIC} from '../lib/timber-resonance.js';
import {AUTUMN_V3} from '../lib/autumn-v3.js';
import {createPlaceRecorder,exampleYardRecording} from '../lib/yard-recording.js';
import {journeyPanel,projectJourney,journeyFrame,journeyIntervals} from '../lib/journey-film.js';
import {paintJourneyPlate} from '../lib/journey-plate.js';

const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-5;
function compareSolid(solid,mesh) {
  const {id}=solid.piece;
  assert(mesh,id);
  const xyz=mesh.getVerticesData(VertexBuffer.PositionKind),indices=mesh.getIndices();
  assert.equal(solid.vertices.length*3,xyz.length,id);
  const matrix=mesh.computeWorldMatrix(true);
  for(const [i,vertex] of solid.vertices.entries()){
    const p=Vector3.TransformCoordinates(Vector3.FromArray(xyz,3*i),matrix);
    assert(near(vertex,p),id+' vertex '+i);
  }
  assert.deepEqual(solid.triangles.flat(),Array.from(indices),id+' triangle indices');
}

test('Free Play Film matches both authored builds, down to the rotated banks, saw, bells and swept pad',async()=>{
  const take=await exampleYardRecording('timber',havok);
  const panel=journeyPanel(take);
  assert.equal(createHash('sha256').update(JSON.stringify(TIMBER_FILM_PARTS)).digest('hex'),TIMBER_FILM_DIGEST);
  assert.equal(take.geometry.sha256,TIMBER_FILM_DIGEST);
  const parts=[panel.ground,...panel.objects];
  assert.equal(parts.length,TIMBER_FILM_NAMES.length+1);
  for(const card of OPEN_TIMBER_CARDS){
    const h=timberFixture(havok,card,OPEN_TIMBER_SCENE);
    try{
      const names=h.scene.meshes.filter(m=>m.physicsBody).map(m=>m.name);
      assert.deepEqual(names,[...TIMBER_FILM_NAMES]);
      for(const solid of parts){
        const {id}=solid.piece;
        const mesh=id==='skip-pad'?h.scene.meshes.find(m=>m.name.startsWith('courtyard-delivery-pad-')):h.scene.getMeshByName(id);
        compareSolid(solid,mesh);
      }
    }finally{h.dispose();}
  }
});

test('Autumn Film reproduces every indexed face of the joined V3 court including undersides, recesses and foliage',async()=>{
  const take=await exampleYardRecording('autumn',havok);
  const panel=journeyPanel(take);
  const h=architectureHarness(AUTUMN_V3);
  try{
    const parts=[panel.ground,...panel.objects];
    assert.equal(parts.length,h.resources().staticBodies);
    assert.equal(parts.reduce((n,s)=>n+s.triangles.length,0),15532);
    assert(!parts.some(p=>p.piece.id==='west-inner-stones'));
    for(const solid of parts)compareSolid(solid,h.scene.getMeshByName('court-'+solid.piece.id));
  }finally{h.dispose();}
});

test('The swept pad flashes between measured centres. The silent landing never becomes a note or an extra sample.',()=>{
  const setup={carriageMode:'gate',railIndex:1,yaw:0,elevation:20,charge:.8};
  const take=TIMBER_MUSIC.solve(setup,havok,createPlaceRecorder('timber'));
  const panel=journeyPanel(take);
  assert.deepEqual(take.contacts.map(c=>c.piece),['skip-pad','landing-plane']);
  assert.deepEqual(take.strikes.map(c=>c.piece),['skip-pad']);
  const [pad,ground]=take.contacts;
  const intervals=journeyIntervals(panel);
  for(const contact of [pad,ground]){
    const next=take.path.findIndex(p=>p.t>contact.time);
    assert.equal(intervals[next-1],false);
    assert(near(journeyFrame(panel,contact.time-1e-8).centre,take.path[next-1]));
    assert(near(journeyFrame(panel,contact.time).centre,take.path[next]));
  }
  assert.deepEqual(journeyFrame(panel,pad.time).flashes,[{at:pad.point,age:0}]);
  assert.deepEqual(journeyFrame(panel,ground.time).flashes,[]);
});

for(const world of ['timber','autumn']){
  test(world+' Film fits the actual take, preserves every sample and marks each attack on the common clock',async()=>{
    const take=await exampleYardRecording(world,havok);
    const panel=journeyPanel(take);
    assert.throws(()=>journeyPanel(structuredClone(take)),/verified/);
    for(const p of take.path)assert(near(journeyFrame(panel,p.t).centre,p));
    for(const hit of take.strikes){
      const {flashes}=journeyFrame(panel,hit.time);
      assert(flashes.some(f=>f.age===0&&f.at===hit.point));
      assert(!journeyFrame(panel,hit.time-1e-7).flashes.some(f=>f.at===hit.point));
    }
    for(const [w,h] of [[770,363],[310,201]]){
      const view=projectJourney(panel,w,h),pixels=new Uint8ClampedArray(w*h*4);
      const hidden=paintJourneyPlate(panel,view,pixels);
      for(const p of [...take.path,...panel.objects.flatMap(o=>o.vertices)]){
        const {x,y,depth}=view.screen(p);
        assert(x>0&&x<w&&y>0&&y<h);
        assert(near(p,view.world(x,y,depth)));
      }
      assert(pixels.some(n=>n>0));
      assert(take.path.some(p=>!hidden(view.screen(p))));
    }
    const over={...panel,objects:[{triangles:{length:65536}}]};
    assert.throws(()=>paintJourneyPlate(over,projectJourney(panel,1,1),new Uint8ClampedArray(4)),/mesh exceeds/);
  });
}
