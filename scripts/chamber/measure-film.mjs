// Bookkeeping and CPU construction only: NullEngine is not rendered FPS evidence.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {Logger,NullEngine,Scene} from '@babylonjs/core';
import {buildChamberFilmWorld} from '../../lib/chamber-film-scene.js';
import {prepareChamberPath,chamberPathAt} from '../../lib/chamber-film.js';
Logger.LogLevels=0;
const input=JSON.parse(await readFile(new URL('../../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url),'utf8'));
const lines=[...new Map(input.cases.flatMap(c=>c.record.sources).filter(Boolean).map(line=>[line.worldSnapshot.world.id,line])).values()];
const engine=new NullEngine(),scene=new Scene(engine),rows=[];
try{
  for(const line of lines){
    const builds=[],disposals=[];let counts;
    for(let i=0;i<12;i++){
      const start=performance.now(),world=buildChamberFilmWorld(scene,line,0);builds.push(performance.now()-start);
      counts={meshes:scene.meshes.length,materials:scene.materials.length,vertices:world.meshes.reduce((n,m)=>n+m.getTotalVertices(),0),triangles:world.meshes.filter(m=>m.getClassName()!=='LinesMesh').reduce((n,m)=>n+m.getTotalIndices()/3,0),lineSegments:world.meshes.filter(m=>m.getClassName()==='LinesMesh').reduce((n,m)=>n+m.getTotalIndices()/2,0),physicsBodies:0,shadowCasters:0,textures:scene.textures.length};
      world.showTrail(line.terminal.elapsed*.5,true);
      const stop=performance.now();world.dispose();world.dispose();disposals.push(performance.now()-stop);
      if(scene.meshes.length || scene.materials.length)throw Error('Film resources leaked.');
    }
    const path=prepareChamberPath(line),start=performance.now();let queries=0;
    for(let repeat=0;repeat<20;repeat++)for(let t=0;t<=path.duration;t+=1/60){chamberPathAt(path,t);queries++;}
    rows.push({instrument:line.worldSnapshot.world.name,sourceLineId:line.id,points:line.points.length,maxSampleGap:path.maxSampleGap,counts,firstBuildMs:builds[0],meanWarmBuildMs:builds.slice(1).reduce((a,b)=>a+b,0)/11,meanDisposeMs:disposals.reduce((a,b)=>a+b,0)/12,queryCount:queries,queryTotalMs:performance.now()-start});
  }
  const quartet=lines.slice(0,4).map((line,index)=>buildChamberFilmWorld(scene,line,index));
  const combined={instruments:lines.slice(0,4).map(l=>l.worldSnapshot.world.name),meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length,physicsBodies:0,shadowCasters:0};
  quartet.forEach(world=>world.dispose());
  const output={authority:'Display-only geometry and recorded trajectories from previously measured Havok fixtures. No new Havok runs. No WebGL or audio measurement.',sourceBaseline:'9179453a28abe92d1cd20bd3e0483fe88effa5ae',runtime:'Babylon NullEngine',cyclesPerInstrument:12,rows,combined,afterDisposal:{meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length}};
  const out=new URL('../../docs/experiments/chamber-studio/film-measure.json',import.meta.url);await mkdir(new URL('.',out),{recursive:true});await writeFile(out,JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output,null,2));
}finally{scene.dispose();engine.dispose();}
