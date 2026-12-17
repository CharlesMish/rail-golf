import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Logger,NullEngine} from '@babylonjs/core';
import {scoreAudioPlan} from '../../lib/counterline-score-audio.js';
import {createChamberFilmWithEngine} from '../../lib/chamber-film-scene.js';

Logger.LogLevels=0;
export async function filmEvidenceLines(){
  const fixture=JSON.parse(await readFile(new URL('../../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url),'utf8'));
  const owner=JSON.parse(await readFile(new URL('../../public/counterline-score/after-the-rain-owner-original.json',import.meta.url),'utf8'));
  return [...new Map([...fixture.cases.flatMap(c=>c.record.sources),...owner.sources.map(s=>s.line)].filter(Boolean).map(l=>[l.worldSnapshot.world.id,l])).values()];
}
export function filmEvidencePlan(lines,count){
  const parts=Array.from({length:count},(_,i)=>({id:`film-evidence-part-${i+1}`,name:`Part ${i+1}`,gain:.2,pan:0,transpose:0,muted:false}));
  const instances=parts.map((part,i)=>{const line=lines[i%lines.length],start=i*.5,playbackRate=[1,.8,1.25][i%3];return{id:`film-evidence-${i}`,clipId:`film-evidence-${i}`,repeat:0,part,source:{id:`film-evidence-source-${i}`,name:line.worldSnapshot.world.name,line,acoustics:null},start,end:start+line.terminal.elapsed/playbackRate,playbackRate};});
  return {composition:{parts},instances,duration:Math.max(...instances.map(i=>i.end))};
}
export async function measureFilmResources(){
  const lines=await filmEvidenceLines(),sourceBytes=JSON.stringify(lines),canvas={clientWidth:1200,clientHeight:750};
  const engine=new NullEngine({renderWidth:1200,renderHeight:750}),viewer=createChamberFilmWithEngine(canvas,engine,{maxParts:6});
  const scene=engine.scenes[0],runs=[],demonstrations=[];
  try{
    for(const count of [4,6,4,6,4]){
      const plan=filmEvidencePlan(lines,count),before=performance.now();viewer.setPlan(plan);const buildCpuMs=performance.now()-before;
      const previous=viewer.stats();for(let frame=0;frame<60;frame++)viewer.render(frame/30);
      const after=viewer.stats(),renderCpuMs=(after.meanRenderCpuMs*after.renderCount-previous.meanRenderCpuMs*previous.renderCount)/60;
      runs.push({parts:count,panelColumns:after.columns,panelRows:after.rows,engines:1,scenes:engine.scenes.length,cameras:after.cameras,meshes:after.meshes,materials:after.materials,textures:after.textures,physicsBodies:after.physicsBodies,shadowCasters:after.shadowCasters,transformNodes:scene.transformNodes.length,buildCpuMs:Number(buildCpuMs.toFixed(3)),meanNullEngineRenderCpuMs:Number(renderCpuMs.toFixed(3))});
    }
    for(const filename of ['after-the-rain-four-bars.json','six-part-study.json']){
      const score=JSON.parse(await readFile(new URL(`../../public/counterline-placement/${filename}`,import.meta.url),'utf8')),original=JSON.stringify(score),plan=scoreAudioPlan(score);
      const startBuild=performance.now();viewer.setPlan(plan);const buildCpuMs=performance.now()-startBuild,before=viewer.stats();let maxMeshes=0,maxMaterials=0;
      const frames=Math.ceil(plan.duration*30)+1;
      for(let index=0;index<frames;index++){viewer.render(Math.min(plan.duration,index/30));const stats=viewer.stats();maxMeshes=Math.max(maxMeshes,stats.meshes);maxMaterials=Math.max(maxMaterials,stats.materials);}
      const after=viewer.stats();
      demonstrations.push({id:score.id,parts:score.parts.length,instances:plan.instances.length,attacks:plan.events.length,preRoll:plan.preRoll,physicalDuration:plan.physicalDuration,completeAudioDuration:plan.duration,headlessFrames:frames,maxMeshes,maxMaterials,cameras:after.cameras,physicsBodies:after.physicsBodies,shadowCasters:after.shadowCasters,textures:after.textures,buildCpuMs:Number(buildCpuMs.toFixed(3)),meanNullEngineRenderCpuMs:Number(((after.meanRenderCpuMs*after.renderCount-before.meanRenderCpuMs*before.renderCount)/frames).toFixed(3))});
      if(JSON.stringify(score)!==original)throw Error('Film modified demonstration source data.');
    }
    if(JSON.stringify(lines)!==sourceBytes)throw Error('Film modified historical source data.');
  }finally{viewer.dispose();viewer.dispose();}
  return {format:'rail-golf-sextet-film-evidence',version:1,source:'b49daa25a6b3723f19a45b36a4dad8298e3812d8',environment:{engine:'Babylon NullEngine',viewport:[1200,750],node:process.version,renderedWebGL:false,physicsSimulation:false},qualification:'CPU timings measure headless scene work, not GPU rendering, frame rate, listening, or physical-phone performance. Raw timings vary between runs.',runs,demonstrations,cleanup:{scenes:engine.scenes.length,meshes:scene.meshes.length,materials:scene.materials.length,cameras:scene.cameras.length,textures:scene.textures.length,transformNodes:scene.transformNodes.length,sceneDisposed:scene.isDisposed,engineDisposed:engine.isDisposed},sourcesUnchanged:true};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const result=await measureFilmResources(),output=process.argv[2];
  if(output)await writeFile(output,JSON.stringify(result,null,2)+'\n');
  else console.log(JSON.stringify(result,null,2));
}
