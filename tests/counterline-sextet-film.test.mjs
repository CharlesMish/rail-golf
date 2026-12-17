import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {Logger,NullEngine,Scene,Vector3,Matrix} from '@babylonjs/core';
import {chamberFilmLayout,chamberFilmCamera,chamberFilmFrames,prepareChamberPath,chamberPathAt} from '../lib/chamber-film.js';
import {buildChamberFilmWorld,createChamberFilmWithEngine} from '../lib/chamber-film-scene.js';
import {worldcraftBox} from '../lib/worldcraft-model.js';
import {filmEvidenceLines,filmEvidencePlan,measureFilmResources} from '../scripts/musical-placement/film-evidence.mjs';
Logger.LogLevels=0;
const lines=await filmEvidenceLines(),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} differs from ${b}`);

test('six panels require an explicit budget; existing quartet layout remains exact',()=>{
  assert.throws(()=>chamberFilmLayout(6),/at most 4/);
  for(const invalid of [0,5,7,Infinity])assert.throws(()=>chamberFilmLayout(4,1600,1000,invalid),/four- or six-part/);
  for(const count of [0,1,2,3,4]){
    const expected=[{x:0,y:.5,width:.5,height:.5},{x:.5,y:.5,width:.5,height:.5},{x:0,y:0,width:.5,height:.5},{x:.5,y:0,width:.5,height:.5}];
    assert.deepEqual(chamberFilmLayout(count).viewports,expected);
    assert.deepEqual(chamberFilmLayout(count,390,844,6).viewports,expected);
  }
  assert.throws(()=>chamberFilmLayout(7,1600,1000,6),/at most 6/);
  assert.throws(()=>chamberFilmLayout(5.5,1600,1000,6));
});

test('sextet layout tiles landscape three-by-two and portrait two-by-three with no overlap',()=>{
  for(const count of [5,6])for(const [width,height,columns,rows] of [[1200,750,3,2],[390,600,2,3],[844,390,3,2]]){
    const layout=chamberFilmLayout(count,width,height,6);assert.equal(layout.columns,columns);assert.equal(layout.rows,rows);assert.equal(layout.panels,6);
    close(layout.viewports.reduce((n,v)=>n+v.width*v.height,0),1);
    for(const [i,a] of layout.viewports.entries()){
      assert.ok(a.x>=0&&a.y>=0&&a.x+a.width<=1+1e-10&&a.y+a.height<=1+1e-10);
      for(const b of layout.viewports.slice(i+1))assert.ok(a.x+a.width<=b.x+1e-10||b.x+b.width<=a.x+1e-10||a.y+a.height<=b.y+1e-10||b.y+b.height<=a.y+1e-10);
    }
  }
});

test('all seven actual recorded instruments fit per-panel cameras in quartet and sextet viewports',()=>{
  assert.equal(lines.length,7);
  for(const line of lines)for(const [count,width,height] of [[4,1200,750],[6,1200,750],[6,390,600],[6,844,390]]){
    const layout=chamberFilmLayout(count,width,height,6),aspect=width/height*layout.rows/layout.columns;
    const camera=chamberFilmCamera(line,aspect),v=p=>new Vector3(p.x,p.y,p.z),view=Matrix.LookAtLH(v(camera.position),v(camera.target),Vector3.Up());
    for(const point of [...line.points,...line.worldSnapshot.world.objects.flatMap(o=>worldcraftBox(o).corners)]){
      const p=Vector3.TransformCoordinates(v(point),view);assert.ok(Math.abs(p.x)<camera.halfWidth&&Math.abs(p.y)<camera.halfHeight,`${line.worldSnapshot.world.id} is cropped`);assert.ok(p.z>.1&&p.z<camera.far);
    }
  }
});

test('six simultaneous frame queries preserve independent recorded clocks, rates, musical flashes and idle gaps',()=>{
  const plan=filmEvidencePlan(lines,6),before=JSON.stringify(plan);plan.composition.parts[5].muted=true;const changed=JSON.stringify(plan);
  for(const instance of plan.instances){
    const path=prepareChamberPath(instance.source.line);
    for(const impact of instance.source.line.performance.impacts){
      const time=instance.start+impact.time/instance.playbackRate,frame=chamberFilmFrames(plan,time).find(f=>f.part.id===instance.part.id);
      assert.equal(frame.instance.id,instance.id);assert.ok(frame.impacts.some(i=>i.time===impact.time));close(frame.localTime,impact.time);
      const actual=chamberPathAt(path,frame.localTime),expected=chamberPathAt(path,impact.time);for(const axis of ['x','y','z'])close(actual[axis],expected[axis]);
    }
    const beforeStart=chamberFilmFrames(plan,Math.max(0,instance.start-.01)).find(f=>f.part.id===instance.part.id);
    if(instance.start>0){assert.equal(beforeStart.active,false);assert.equal(beforeStart.next,instance.start);}
    assert.equal(chamberFilmFrames(plan,instance.end+1).find(f=>f.part.id===instance.part.id).active,false);
  }
  assert.equal(chamberFilmFrames(plan,0).length,6);assert.equal(JSON.stringify(plan),changed);assert.notEqual(before,changed);
});

test('six panel worlds have independent layers, including the additional two colors, without physics',()=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  try{
    const worlds=Array.from({length:6},(_,i)=>buildChamberFilmWorld(scene,lines[i],i));
    for(const [i,world]of worlds.entries())assert.ok(world.meshes.every(m=>m.layerMask===(1<<i)&&m.physicsBody===undefined));
    assert.equal(new Set(worlds.map(w=>w.ball.material.diffuseColor.toHexString())).size,6);assert.equal(scene.getPhysicsEngine(),null);
    for(const world of worlds)world.dispose();assert.equal(scene.meshes.length,0);assert.equal(scene.materials.length,0);
    assert.throws(()=>buildChamberFilmWorld(scene,lines[0],6),/zero through five/);assert.equal(scene.meshes.length,0);
  }finally{scene.dispose();engine.dispose();}
});

test('default renderer rejects six before changing the retained quartet and opt-in switches release obsolete cameras',()=>{
  const canvas={clientWidth:1200,clientHeight:750},engine=new NullEngine({renderWidth:1200,renderHeight:750}),viewer=createChamberFilmWithEngine(canvas,engine),scene=engine.scenes[0];
  try{viewer.setPlan(filmEvidencePlan(lines,4));const before=viewer.stats();assert.throws(()=>viewer.setPlan(filmEvidencePlan(lines,6)),/at most 4/);assert.equal(viewer.stats().meshes,before.meshes);assert.equal(scene.cameras.length,4);assert.equal(viewer.render(.5).length,4);}finally{viewer.dispose();}
});

test('actual headless renderer switches 4→6→4 repeatedly and disposes all owned resources',async()=>{
  const evidence=await measureFilmResources();
  assert.deepEqual(evidence.runs.map(r=>r.cameras),[4,6,4,6,4]);
  for(const run of evidence.runs){assert.equal(run.engines,1);assert.equal(run.scenes,1);assert.equal(run.physicsBodies,0);assert.equal(run.shadowCasters,0);assert.equal(run.textures,0);assert.equal(run.transformNodes,0);}
  assert.equal(evidence.runs[0].meshes,evidence.runs[2].meshes);assert.equal(evidence.runs[0].materials,evidence.runs[4].materials);assert.ok(evidence.runs[1].meshes>evidence.runs[0].meshes);
  for(const key of ['scenes','meshes','materials','cameras','textures','transformNodes'])assert.equal(evidence.cleanup[key],0);
  assert.equal(evidence.cleanup.sceneDisposed,true);assert.equal(evidence.sourcesUnchanged,true);
});


test('exact scheduled impacts select the recorded contact side without snapping neighboring frames',()=>{
  const sourceBefore=JSON.stringify(lines);
  for(const line of lines)for(const playbackRate of [.8,1,1.25]){
    const part={id:'clock',name:'Clock',gain:.2,pan:0,transpose:0,muted:false},start=1.5;
    const instance={id:'clock-0',clipId:'clock',repeat:0,part,source:{id:'clock-source',name:'Clock',line,acoustics:null},start,end:start+line.terminal.elapsed/playbackRate,playbackRate};
    const plan={composition:{parts:[part]},instances:[instance],duration:instance.end};
    for(const impact of line.performance.impacts){
      const exact=start+impact.time/playbackRate,at=chamberFilmFrames(plan,exact)[0];
      assert.equal(at.localTime,impact.time);
      for(const shift of [-1e-6,1e-6]){
        const time=exact+shift,frame=chamberFilmFrames(plan,time)[0];
        const expected=Math.max(0,Math.min((time-start)*playbackRate,line.terminal.elapsed));
        assert.equal(frame.localTime,expected,'nonexact frames keep their original inverse clock');
      }
    }
    if(playbackRate===1){const omitted=structuredClone(plan);delete omitted.instances[0].playbackRate;for(const time of [0,start+.2,instance.end+.5])assert.deepEqual(chamberFilmFrames(plan,time),chamberFilmFrames(omitted,time).map(frame=>({...frame,instance:frame.instance?{...frame.instance,playbackRate:1}:null})));}
  }
  assert.equal(JSON.stringify(lines),sourceBefore);
});

test('the published six-part demonstration retains every source and agrees with the admitted audio clock',async()=>{
  const score=JSON.parse(await readFile(new URL('../public/counterline-placement/six-part-study.json',import.meta.url),'utf8')),before=JSON.stringify(score);
  const plan=scoreAudioPlan(score);assert.equal(plan.composition.parts.length,6);assert.equal(new Set(plan.instances.map(i=>i.source.line.worldSnapshot.world.id)).size,6);
  for(const event of plan.events){
    const frame=chamberFilmFrames(plan,event.impact.time).find(f=>f.part.id===event.partId);
    assert.equal(frame.instance.id,event.instanceId);assert.ok(frame.impacts.some(i=>i.index===event.impactIndex));assert.equal(frame.localTime,event.originalTime);
  }
  for(const part of plan.composition.parts){
    const flights=plan.instances.filter(i=>i.part.id===part.id),busy=flights.reduce((n,i)=>n+i.end-i.start,0);assert.ok(busy<plan.physicalDuration*.65,'each part retains deliberate idle space');
  }
  assert.equal(JSON.stringify(score),before);
});
