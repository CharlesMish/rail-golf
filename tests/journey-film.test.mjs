import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3,VertexBuffer} from '@babylonjs/core';
import {architectureHarness,havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {OPEN_YARD} from '../lib/open-yard.js';
import {buildChamberFilmWorld} from '../lib/chamber-film-scene.js';
import {exampleYardRecording} from '../lib/yard-recording.js';
import {journeyPanel,companionPanel,exchangeFilmSolid,projectJourney,journeyFrame,journeyIntervals} from '../lib/journey-film.js';
import {paintJourneyPlate} from '../lib/journey-plate.js';

const take=await exampleYardRecording(havok);
const panel=journeyPanel(take);
const {sources}=JSON.parse(await readFile(new URL('../public/play-compose/bow-and-answer.json',import.meta.url))).score;
const near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<1e-5;
function sameVertices(object,mesh){
  const matrix=mesh.computeWorldMatrix(true),xyz=mesh.getVerticesData(VertexBuffer.PositionKind);
  const live=Array.from({length:xyz.length/3},(_,i)=>Vector3.TransformCoordinates(Vector3.FromArray(xyz,i*3),matrix));
  const film=object.vertices;
  for(const a of live)assert(film.some(b=>near(a,b)),object.piece.id+' missing vertex');
  for(const b of film)assert(live.some(a=>near(a,b)),object.piece.id+' invented vertex');
  assert.equal(object.triangles.length*3,mesh.getTotalIndices(),object.piece.id);
}
test('Exchange miniature matches every physical mesh including gables, barrel and ramp',()=>{
  const h=architectureHarness(OPEN_YARD);
  try{
    assert.equal(panel.objects.length+1,h.resources().staticBodies);
    for(const solid of [panel.ground,...panel.objects])sameVertices(solid,h.scene.getMeshByName('exchange-'+solid.piece.id));
    for(const [shape,n] of [['gable',6],['barrel',22],['wedge',6]])
      assert.equal(panel.objects.find(s=>s.piece.shape===shape).vertices.length,n);
    assert.throws(()=>exchangeFilmSolid({shape:'unsupported'}),/Unsupported/);
  }finally{h.dispose();}
});
test('Companions match the existing Counterline Film down to curved receiver vertices',()=>{
  const h=architectureHarness(OPEN_YARD);
  try{
    for(const {line} of sources){
      const panel=companionPanel(line);
      const reference=buildChamberFilmWorld(h.scene,line);
      try{
        for(const solid of [panel.ground,...panel.objects])sameVertices(solid,h.scene.getMeshByName('film-0-'+solid.piece.id));
      }finally{reference.dispose();}
    }
  }finally{h.dispose();}
});
test('Flight is sampled at the captured centres. Strike flashes belong to measured contact points.',()=>{
  const original=JSON.stringify(take);
  assert.equal(panel.path.points.length,take.path.length);
  for(const [i,p] of take.path.entries()){
    const {centre}=journeyFrame(panel,p.t);
    assert.equal(centre.sample,i);
    assert.equal(centre.mode,'sample');
    assert(near(centre,p));
  }
  for(const [i,e] of take.strikes.entries()){
    const at=journeyFrame(panel,e.time),before=journeyFrame(panel,e.time-.00001);
    assert.equal(at.count,i+1);assert.equal(before.count,i);
    assert.equal(at.flashes.at(-1).at,e.point);
    assert(!near(at.centre,e.point));
  }
  assert(near(journeyFrame(panel,take.elapsed+2).centre,take.path.at(-1)));
  assert.equal(JSON.stringify(take),original);
  assert.throws(()=>journeyPanel({...take,path:[take.path[0],...take.path]}),/strictly timed/);
});
test('Replies wait for their offset. Impacts use the scheduled sum even at fractional boundaries.',()=>{
  const panel=companionPanel(sources[0].line);
  assert(journeyIntervals(panel).includes(false));
  for(const offset of [0,.1,1.7,2.1,5.3,12.4,40.9]){
    assert.equal(journeyFrame(panel,offset-.01,offset).active,false);
    for(const [i,e] of panel.events.entries()){
      const at=journeyFrame(panel,offset+e.time,offset);
      assert.equal(at.count,i+1);
      assert.equal(at.local,e.time);
      assert.equal(at.flashes.at(-1).age,0);
    }
    assert.equal(journeyFrame(panel,offset+panel.path.duration+.01,offset).active,false);
  }
});
test('Desktop and narrow cameras include every physical vertex and shot. Plate depth resolves occlusion.',()=>{
  for(const p of [panel,...sources.map(s=>companionPanel(s.line))]){
    for(const [w,h] of [[768,362],[320,206],[155,110]]){
      const view=projectJourney(p,w,h);
      for(const point of [...p.path.points,...p.objects.flatMap(s=>s.vertices)]){
        const {x,y,depth}=view.screen(point);
        assert(x>0&&x<w&&y>0&&y<h);assert(near(point,view.world(x,y,depth)));
      }
    }
  }
  const view=projectJourney(panel,480,240),pixels=new Uint8ClampedArray(480*240*4);
  const behind=paintJourneyPlate(panel,view,pixels);
  const obscured=take.path.filter(p=>behind(view.screen(p))).length;
  assert(obscured>0&&obscured<take.path.length);
  assert.throws(()=>paintJourneyPlate(panel,projectJourney(panel,1201,10),new Uint8ClampedArray(1201*10*4)),/budget/);
});
