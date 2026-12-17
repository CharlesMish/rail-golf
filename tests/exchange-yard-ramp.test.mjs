import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine,Scene,PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import * as yard from '../lib/places-architecture.js';
import {wedgeCorners,wedgePlanes,wedgeMesh} from '../lib/architectural-forms.js';
import {EXCHANGE_RAMP_INTENTIONS,matchIntentions,intentionContacts,readNotebook,writeNotebook,clearNotebook,notebookKey} from '../lib/exchange-yard-intentions.js';
import {yardShot,neighbours,history,RAMP_CASES,LAYOUTS} from '../scripts/exchange-yard/play-measure.mjs';

const ramp=yard.EXCHANGE_RAMP_ADDITION[0];

test('the loading ramp is one added solid with its own layout identity; v1 to v3 are untouched',()=>{
 assert.equal(yard.EXCHANGE_RAMP_ADDITION.length,1);
 assert.deepEqual(yard.EXCHANGE_RAMP_SOLIDS.slice(0,yard.EXCHANGE_FORMS_SOLIDS.length),[...yard.EXCHANGE_FORMS_SOLIDS]);
 assert.deepEqual([yard.EXCHANGE_LAYOUT,yard.EXCHANGE_REFINED_LAYOUT,yard.EXCHANGE_FORMS_LAYOUT,yard.EXCHANGE_RAMP_LAYOUT],['playgrounds-exchange-yard-v1','playgrounds-exchange-yard-v2','playgrounds-exchange-yard-v3','playgrounds-exchange-yard-v4']);
 assert.equal(yard.EXCHANGE_SOLIDS.length,20);assert.equal(yard.EXCHANGE_FORMS_SOLIDS.length,25);
 assert.equal(yard.EXCHANGE_SOLIDS.concat(yard.EXCHANGE_FORMS_ADDITION).some(s=>s.shape==='wedge'),false);
 // A record of one layout is refused by the others, in both directions.
 const v3=yard.PLACES_ARCHITECTURE_FORMS.playground,v4=yard.PLACES_ARCHITECTURE_RAMP.playground;
 assert.equal(v4.validateEnvironment({layout:v4.layout}),true);
 assert.equal(v4.validateEnvironment({layout:v3.layout}),false);
 assert.equal(v3.validateEnvironment({layout:v4.layout}),false);
 // Stations and the earlier openings are unchanged; only the new yard opens on the low drive.
 assert.deepEqual(yard.PLACES_ARCHITECTURE_RAMP.stationChoices,yard.PLACES_ARCHITECTURE_FORMS.stationChoices);
 assert.deepEqual(yard.PLACES_ARCHITECTURE_FORMS.defaultSetup,{railIndex:1,yaw:0,elevation:35,charge:.4,carriageMode:'forecourt'});
 assert.equal(yard.PLACES_ARCHITECTURE_FORMS.intentions,undefined);
 assert.equal(yard.PLACES_ARCHITECTURE.intentions,undefined);
});

test('the wedge is a closed outward prism whose planes contain its corners, and it meets the dock edge',()=>{
 for(const rise of ['+z','-z','+x','-x']){
  const record={w:15,h:3.5,d:14,rise},corners=wedgeCorners(record);
  assert.equal(corners.length,6);
  for(const [x,y,z,limit] of wedgePlanes(record))for(const p of corners)assert.ok(p[0]*x+p[1]*y+p[2]*z-limit<=1e-9);
  assert.equal(corners.filter(p=>p[1]===3.5).length,2,'one top edge');
 }
 assert.throws(()=>wedgeCorners({w:1,h:1,d:1,rise:'up'}),/rise/);
 const engine=new NullEngine(),scene=new Scene(engine),mesh=wedgeMesh({...ramp},scene);
 const positions=mesh.getVerticesData('position'),normals=mesh.getVerticesData('normal'),indices=mesh.getIndices();
 assert.equal(indices.length/3,8,'two triangles per quad, one per end');
 assert.equal(mesh.isUnIndexed,false,'drawn through its indices');
 const centre=[0,ramp.h/3,ramp.d/6];
 for(let i=0;i<indices.length;i+=3){
  const [a,b,c]=[0,1,2].map(k=>[0,1,2].map(j=>positions[indices[i+k]*3+j]));
  const u=b.map((v,j)=>v-a[j]),w=c.map((v,j)=>v-a[j]),front=[-(u[1]*w[2]-u[2]*w[1]),-(u[2]*w[0]-u[0]*w[2]),-(u[0]*w[1]-u[1]*w[0])];
  const out=a.map((v,j)=>v-centre[j]),n=[0,1,2].map(j=>normals[indices[i]*3+j]);
  assert.ok(front[0]*out[0]+front[1]*out[1]+front[2]*out[2]>0,'Babylon front face points outward');
  assert.ok(n[0]*front[0]+n[1]*front[1]+n[2]*front[2]>0,'normal agrees with the drawn face');
 }
 scene.dispose();engine.dispose();
 const dock=yard.EXCHANGE_SOLIDS.find(s=>s.id==='freight-dock');
 assert.equal(ramp.z+ramp.d/2,dock.z-dock.d/2,'the top edge is the dock front edge');
 assert.equal(ramp.y+ramp.h,dock.y+dock.h/2,'at the dock top height');
 assert.deepEqual([ramp.x,ramp.w],[dock.x,dock.w],'as wide as the dock');
 assert.ok(ramp.z-ramp.d/2>41.5+7,'a street crossing remains behind the viaduct');
});

test('the ramp is a convex hull with the yard coefficients; building and disposing leave nothing behind',()=>{
 const h=architectureHarness(yard.PLACES_ARCHITECTURE_RAMP);
 const body=h.world.meshes.find(m=>m.name==='exchange-loading-ramp').physicsBody;
 assert.equal(body.shape.type,PhysicsShapeType.CONVEX_HULL);
 assert.equal(body.shape.material.restitution,.86);assert.equal(body.shape.material.friction,.18);
 const ready=h.resources();
 assert.equal(ready.staticBodies,27);assert.equal(ready.dynamicBodies,0);
 const v3=architectureHarness(yard.PLACES_ARCHITECTURE_FORMS),before=v3.resources(),diagnostics=v3.world.diagnostics();v3.dispose();
 assert.equal(ready.staticBodies-before.staticBodies,1);assert.equal(ready.materials,before.materials,'no new material');
 assert.equal(diagnostics.worldMeshes,29,'the canopy yard still draws what its report recorded');
 assert.equal(h.world.diagnostics().worldMeshes,30);
 const left=h.disposeWorld();
 assert.deepEqual([left.staticBodies,left.meshes,left.materials,left.geometries,left.casters],[0,0,0,0,0]);
 h.scene.dispose();h.engine.dispose();
});

test('a low drive under the crossing now continues; the same setup in the canopy yard is unchanged',()=>{
 const before=architectureHarness(LAYOUTS.canopy),after=architectureHarness(LAYOUTS.ramp);
 try{
  const opening=yard.PLACES_ARCHITECTURE_RAMP.defaultSetup;
  assert.deepEqual(RAMP_CASES.opening.setup,opening);
  assert.deepEqual(yardShot(before,opening).solids,[],'in the canopy yard this drive ends on the street');
  const line=yardShot(after,opening);
  assert.deepEqual(line.solids,['loading-ramp','far-retaining-wall']);
  for(const n of neighbours(opening))assert.deepEqual(yardShot(after,n.setup).solids.slice(0,2),['loading-ramp','far-retaining-wall'],`${n.control} ${n.delta}`);
  const home=yardShot(after,RAMP_CASES['bring-one-home'].setup);
  assert.ok(home.intentions.includes('bring-one-home'));assert.ok(home.position[2]<28.5,'finishes on the forecourt side');
  const tour=yardShot(after,RAMP_CASES['grand-tour'].setup);
  assert.deepEqual(tour.solids,['loading-ramp','far-retaining-wall','station-platform','viaduct-deck','maintenance-canopy']);
  for(const id of ['miss-short','miss-wide-low','miss-over-everything'])assert.deepEqual(yardShot(after,RAMP_CASES[id].setup).intentions,[],id);
 }finally{before.dispose();after.dispose();}
});

test('earlier named lines: exactly four change, each because it now meets the ramp',()=>{
 const rows=history(),changed=rows.filter(r=>!r.identical);
 assert.equal(rows.length,28);
 assert.deepEqual(changed.map(r=>r.id).sort(),['v1 underpass-delivery','v1 viaduct-top','v2 freight platform-hall','v2 freight short-ground']);
 for(const r of changed)assert.ok(r.ramp.solids.includes('loading-ramp')&&!r.canopy.solids.includes('loading-ramp'),r.id);
});

test('intentions only read a completed record',()=>{
 const record=(bodies,extra={})=>({reason:'first-ground-contact',setup:{carriageMode:'forecourt'},position:[0,.4,10],contacts:bodies.map((b,i)=>({body:'exchange-'+b,first:i,last:i,count:1})),...extra});
 const ids=r=>matchIntentions(EXCHANGE_RAMP_INTENTIONS,r);
 assert.deepEqual(intentionContacts(record(['loading-ramp','street'])),['loading-ramp'],'the street is not a structure');
 assert.deepEqual(ids(record(['loading-ramp','far-retaining-wall','street'])),['ramp-first','ring-the-wall','bring-one-home']);
 assert.deepEqual(ids(record(['loading-ramp','far-retaining-wall','street'],{position:[0,.4,50]})),['ramp-first','ring-the-wall'],'ending in the back court is not home');
 assert.deepEqual(ids(record(['far-retaining-wall','street'],{setup:{carriageMode:'freight'}})),[],'home belongs to Forecourt');
 assert.deepEqual(ids(record(['far-retaining-wall','loading-ramp'],{position:[0,.4,60]})),[],'order matters');
 assert.deepEqual(ids(record(['maintenance-canopy','viaduct-deck'],{position:[0,.4,40]})),['canopy-send']);
 assert.deepEqual(ids(record(['viaduct-deck','maintenance-canopy'],{position:[0,.4,40]})),[]);
 assert.deepEqual(ids(record(['signal-roof','viaduct-deck','maintenance-canopy'],{position:[0,.4,40]})),['roof-to-roof']);
 assert.deepEqual(ids(record(['a','b','c','d','e'],{position:[0,.4,40]})),['grand-tour']);
 assert.deepEqual(ids(record(['a','b','a','b','a'],{position:[0,.4,40]})),[],'five visits to two structures is not a tour');
 assert.deepEqual(ids({...record(['loading-ramp']),reason:'interrupted'}),[],'a stopped shot notes nothing');
 assert.deepEqual(ids(null),[]);assert.deepEqual(matchIntentions(undefined,record(['loading-ramp'])),[]);
 const frozen=Object.freeze(record(['loading-ramp','far-retaining-wall']));ids(frozen);
 // Notebook storage: per layout, tolerant of damage, never throws.
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 assert.deepEqual(readNotebook(storage,'v4',EXCHANGE_RAMP_INTENTIONS),[]);
 assert.equal(writeNotebook(storage,'v4',['ramp-first','ramp-first','not-an-intention']),true);
 assert.deepEqual(readNotebook(storage,'v4',EXCHANGE_RAMP_INTENTIONS),['ramp-first']);
 assert.deepEqual(readNotebook(storage,'v3',EXCHANGE_RAMP_INTENTIONS),[],'another layout has its own notebook');
 m.set(notebookKey('v4'),'{broken');assert.deepEqual(readNotebook(storage,'v4',EXCHANGE_RAMP_INTENTIONS),[]);
 m.set(notebookKey('v4'),JSON.stringify({layout:'v3',noted:['ramp-first']}));assert.deepEqual(readNotebook(storage,'v4',EXCHANGE_RAMP_INTENTIONS),[]);
 assert.equal(clearNotebook(storage,'v4'),true);assert.equal(m.has(notebookKey('v4')),false);
 assert.equal(writeNotebook({setItem(){throw Error('full');}},'v4',[]),false);
 assert.deepEqual(readNotebook(null,'v4',EXCHANGE_RAMP_INTENTIONS),[]);
});
