import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Logger,NullEngine,Scene,Vector3,Matrix,VertexBuffer} from '@babylonjs/core';
import {worldcraftBox} from '../lib/worldcraft-model.js';
import {prepareChamberPath,chamberPathAt,chamberFilmFrames,chamberFilmCamera} from '../lib/chamber-film.js';
import {buildChamberFilmWorld} from '../lib/chamber-film-scene.js';

Logger.LogLevels=0;
const vector=p=>new Vector3(p.x,p.y,p.z);
const fixture=JSON.parse(await readFile(new URL('../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url),'utf8'));
const all=fixture.cases.flatMap(entry=>entry.record.sources).filter(Boolean);
const lines=[...new Map(all.map(line=>[line.worldSnapshot.world.id,line])).values()];
const close=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
function simplePlan(){
  const part={id:'one',name:'One',gain:.2,muted:false,pan:0,transpose:0};
  const source={id:'source',name:'Source',line:lines[0],acoustics:null};
  const duration=source.line.terminal.elapsed;
  const instances=[{id:'a-0',clipId:'a',repeat:0,part,source,start:2,end:2+duration},{id:'a-1',clipId:'a',repeat:1,part,source,start:4+duration,end:4+2*duration}];
  return {composition:{parts:[part]},instances,duration:instances.at(-1).end};
}

test('recorded interpolation uses sample centres; contacts cannot pull the projectile onto a surface',()=>{
  const line={points:[{t:0,x:0,y:4,z:0},{t:.025,x:1,y:4,z:0},{t:.05,x:2,y:4,z:0},{t:.075,x:3,y:4,z:0}],terminal:{elapsed:.075},performance:{impacts:[{time:.035}]},contacts:[{first:.035,last:.04,point:{x:999,y:-999,z:999}}]};
  const before=JSON.stringify(line),path=prepareChamberPath(line);
  assert.equal(chamberPathAt(path,.0125).mode,'linear');close(chamberPathAt(path,.0125).x,.5);
  assert.deepEqual(chamberPathAt(path,.025),{x:1,y:4,z:0,sample:1,mode:'sample'});
  assert.equal(chamberPathAt(path,.03).x,1);assert.equal(chamberPathAt(path,.036).x,2);
  assert.equal(chamberPathAt(path,.036).mode,'contact-step');assert.equal(chamberPathAt(path,.09).x,3);
  assert.equal(JSON.stringify(line),before);
});

test('ambiguous or missing sample timestamps fail clearly instead of inventing a historical flight',()=>{
  const base={points:[{t:0,x:0,y:1,z:0},{t:.025,x:1,y:2,z:0}],terminal:{elapsed:.025}};
  for(const change of [line=>delete line.points[0].t,line=>line.points[1].t=0,line=>line.points[1].x=NaN,line=>line.terminal.elapsed=.01]){const line=structuredClone(base);change(line);assert.throws(()=>prepareChamberPath(line));}
});

test('unreconstructable target worlds are explicitly unavailable instead of silently losing physical geometry',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),line=structuredClone(lines[0]);
  line.worldSnapshot.world.rules={...line.worldSnapshot.world.rules,target:{id:'historical-bell',motion:{kind:'segment-shuttle'}}};
  try{assert.throws(()=>buildChamberFilmWorld(scene,line),/target motion is not reconstructed/);assert.equal(scene.meshes.length,0);assert.equal(scene.materials.length,0);}finally{scene.dispose();engine.dispose();}
});

test('free entrances, repeat starts and natural idle gaps use the composition clock',()=>{
  const plan=simplePlan(),first=plan.instances[0],second=plan.instances[1];
  const idle=chamberFilmFrames(plan,1)[0];assert.equal(idle.active,false);assert.equal(idle.next,2);
  assert.equal(chamberFilmFrames(plan,2)[0].localTime,0);assert.equal(chamberFilmFrames(plan,first.end+.5)[0].active,false);
  assert.equal(chamberFilmFrames(plan,second.start+.2)[0].instance.repeat,1);close(chamberFilmFrames(plan,second.start+.2)[0].localTime,.2);
  assert.equal(chamberFilmFrames(plan,plan.duration+2)[0].active,false);
});

test('25ms-separated musical strikes remain independent even on muted parts and terminal flashes survive',()=>{
  const plan=simplePlan(),instance=plan.instances[0];instance.part.muted=true;
  instance.source=structuredClone(instance.source);
  instance.source.line.performance.impacts=[{piece:'one',time:.7916666667,note:'G4'},{piece:'two',time:.8166666667,note:'E4'},{piece:'last',time:instance.end-instance.start,note:'D4'}];
  const events=chamberFilmFrames(plan,instance.start+.817)[0].impacts;
  assert.equal(events.length,2);close(events[1].time-events[0].time,.025);assert.deepEqual(events.map(i=>i.index),[0,1]);
  const ending=chamberFilmFrames(plan,instance.end+.01)[0];assert.equal(ending.active,false);assert.equal(ending.impacts.at(-1).piece,'last');
});

test('all five instruments and captured flight samples fit fixed quadrant cameras at desktop and phone aspect ratios',()=>{
  assert.equal(lines.length,5);
  for(const line of lines)for(const aspect of [1.6,1.1,.75,2.2]){
    const camera=chamberFilmCamera(line,aspect),position=vector(camera.position),target=vector(camera.target);
    const view=Matrix.LookAtLH(position,target,Vector3.Up());
    for(const point of [...line.points,...line.worldSnapshot.world.objects.flatMap(o=>worldcraftBox(o).corners)]){
      const p=Vector3.TransformCoordinates(vector(point),view);
      assert.ok(Math.abs(p.x)<camera.halfWidth && Math.abs(p.y)<camera.halfHeight,`${line.worldSnapshot.world.name} ${aspect} crops ${JSON.stringify(point)}`);
      assert.ok(p.z>.1 && p.z<camera.far);
    }
  }
});

test('display meshes match shared oriented-box geometry and allocate no physics in all five original instruments',()=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  try{
    for(const line of lines){
      const world=buildChamberFilmWorld(scene,line,1);
      assert.equal(scene.getPhysicsEngine(),null);
      for(const object of line.worldSnapshot.world.objects){
        const mesh=world.objectMeshes.get(object.id),matrix=mesh.computeWorldMatrix(true);
        const positions=mesh.getVerticesData(VertexBuffer.PositionKind),expected=worldcraftBox(object).corners;
        for(let i=0;i<positions.length;i+=3){const actual=Vector3.TransformCoordinates(new Vector3(...positions.slice(i,i+3)),matrix);assert.ok(expected.some(p=>Vector3.Distance(vector(p),actual)<1e-5),`${object.id} visual corner differs`);}
      }
      assert.ok(world.meshes.every(mesh=>mesh.physicsBody===undefined && !mesh.isPickable && !mesh.receiveShadows));
      world.dispose();
    }
  }finally{scene.dispose();engine.dispose();}
});

test('repeated four-world rebuild, frame sampling and double disposal release owned geometry and materials',()=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  try{
    for(let cycle=0;cycle<5;cycle++){
      const worlds=lines.slice(0,4).map((line,index)=>buildChamberFilmWorld(scene,line,index));
      assert.equal(scene.getPhysicsEngine(),null);assert.equal(scene.textures.length,0);
      for(const world of worlds){world.showTrail(.7,true);world.showTrail(0,false);world.dispose();world.dispose();}
      assert.equal(scene.meshes.length,0);assert.equal(scene.materials.length,0);assert.equal(scene.transformNodes.length,0);
    }
  }finally{scene.dispose();engine.dispose();}
});

test('actual saved source samples and musical contact histories remain byte-identical after replay queries',()=>{
  for(const line of lines){const before=JSON.stringify(line),path=prepareChamberPath(line);for(let t=0;t<=path.duration;t+=1/60)chamberPathAt(path,t);assert.equal(JSON.stringify(line),before);assert.ok(path.maxSampleGap<=.02500001);}
});
