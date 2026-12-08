import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../playgrounds/architecture-harness.mjs';
import {RECEIVING_ARC,RECEIVING_ARC_CONFIGS,BEND_PLATES,arcBounds,facetClearance,arcPlanes} from '../../lib/receiving-arc.js';
import {arcNeighbors,arcShot,describeShot} from './probe.mjs';
import {WORLDCRAFT_CATALOG} from '../../lib/worldcraft-model.js';
import {RAIL_RULES} from '../../lib/rail-golf-v02.js';

export const ARC_CASES={
  east:{railIndex:1,yaw:4,elevation:16,charge:.55},
  west:{railIndex:1,yaw:-4,elevation:16,charge:.55},
  center:{railIndex:1,yaw:0,elevation:18,charge:.55},
  glance:{railIndex:1,yaw:12,elevation:16,charge:.65},
  high:{railIndex:1,yaw:0,elevation:40,charge:.8},
  low:{railIndex:1,yaw:0,elevation:8,charge:.3},
  wide:{railIndex:1,yaw:8,elevation:18,charge:.6},
};
const shapes=['bulge','flat','cup','damped'];
const pieceList=result=>result.resonance.impacts.map(impact=>impact.piece);
function keeps(id,shape,result){
  const got=pieceList(result);
  if(id==='east')return shape==='bulge'?got.join('-')==='bend-east':got.join('-')==='bend';
  if(id==='west')return shape==='bulge'?got.join('-')==='bend-west':got.join('-')==='bend';
  if(id==='center')return got.join('-')==='bend';
  if(id==='high'||id==='low')return got.length===0;
  return null;
}
function alignment(shape,impacts){
  const planes=arcPlanes(shape).map(plane=>{const length=Math.hypot(...plane.slice(0,3));return plane.slice(0,3).map(value=>value/length);});
  return impacts.filter(impact=>impact.body==='worldcraft-object-bend').map(impact=>{
    const length=Math.hypot(...impact.normal);
    return +Math.max(...planes.map(plane=>Math.abs(plane.reduce((sum,value,index)=>sum+value*impact.normal[index]/length,0)))).toFixed(4);
  });
}
function returnX(result,zPlane=14){
  const hit=result.impacts.find(impact=>impact.body==='worldcraft-object-bend');
  if(!hit)return null;
  for(let index=1;index<result.path.length;index++){
    const previous=result.path[index-1],next=result.path[index];
    if(previous[0]<hit.time||(previous[3]-zPlane)*(next[3]-zPlane)>0)continue;
    const t=(zPlane-previous[3])/(next[3]-previous[3]||1);
    return +(previous[1]+(next[1]-previous[1])*t).toFixed(3);
  }
  return null;
}
async function main(){
  const harnesses=Object.fromEntries(shapes.map(shape=>[shape,architectureHarness(RECEIVING_ARC_CONFIGS[shape])]));
  try{
    const identity={};
    for(const shape of shapes){
      const body=harnesses[shape].world.meshes.find(mesh=>mesh.name==='worldcraft-object-bend').physicsBody;
      identity[shape]={shape:body.shape.type===PhysicsShapeType.CONVEX_HULL?'convex-hull':body.shape.type===PhysicsShapeType.MESH?'mesh':body.shape.type===PhysicsShapeType.BOX?'box':'other',restitution:body.shape.material.restitution,friction:body.shape.material.friction,triangles:harnesses[shape].world.meshes.find(mesh=>mesh.name==='worldcraft-object-bend').getTotalIndices()/3};
    }
    const cases={};
    for(const [id,setup] of Object.entries(ARC_CASES)){
      const byShape={};
      for(const shape of shapes){
        const result=arcShot(harnesses[shape],setup);
        const neighbors=arcNeighbors(setup).map(neighbor=>{
          if(neighbor.rejected)return {...neighbor,rejected:true};
          const shot=arcShot(harnesses[shape],neighbor.setup);
          return {control:neighbor.control,delta:neighbor.delta,pieces:pieceList(shot),keeps:keeps(id,shape,shot),...describeShot(shot)};
        });
        const origins=[-.5,.5].map(originX=>{
          const shot=arcShot(harnesses[shape],{...setup,originX});
          return {originX,pieces:pieceList(shot),keeps:keeps(id,shape,shot)};
        });
        const rails=[0,2].map(railIndex=>{
          const shot=arcShot(harnesses[shape],{...setup,railIndex});
          return {railIndex,pieces:pieceList(shot)};
        });
        byShape[shape]={...describeShot(result),pieces:pieceList(result),keeps:keeps(id,shape,result),alignment:alignment(shape,result.impacts),neighbors,origins,rails};
      }
      cases[id]={setup,byShape};
    }
    const wideNeighbors=[ARC_CASES.wide,...arcNeighbors(ARC_CASES.wide).map(neighbor=>neighbor.setup)];
    const wideSpan={};
    for(const shape of ['bulge','flat']){
      const xs=wideNeighbors.map(setup=>returnX(arcShot(harnesses[shape],setup))).filter(value=>value!==null);
      wideSpan[shape]={samples:xs.length,min:Math.min(...xs),max:Math.max(...xs),span:+(Math.max(...xs)-Math.min(...xs)).toFixed(3)};
    }
    const atlas={};
    for(const shape of shapes)atlas[shape]=[];
    for(const yaw of [-12,-8,-4,0,4,8,12])for(const elevation of [10,16,22,32])for(const charge of [.4,.55,.7]){
      const setup={railIndex:1,yaw,elevation,charge};
      for(const shape of shapes){
        const shot=arcShot(harnesses[shape],setup);
        atlas[shape].push({setup,pieces:pieceList(shot),reason:shot.record.reason});
      }
    }
    const summary=Object.fromEntries(shapes.map(shape=>{
      const rows=atlas[shape];
      return [shape,{shots:rows.length,silent:rows.filter(row=>!row.pieces.length).length,bend:rows.filter(row=>row.pieces.includes('bend')).length,east:rows.filter(row=>row.pieces.includes('east')).length,west:rows.filter(row=>row.pieces.includes('west')).length,bendThenEast:rows.filter(row=>row.pieces[0]==='bend'&&row.pieces.includes('east')).length,bendThenWest:rows.filter(row=>row.pieces[0]==='bend'&&row.pieces.includes('west')).length}];
    }));
    const cycles=[];
    for(const shape of shapes)for(let index=0;index<3;index++){
      const harness=architectureHarness(RECEIVING_ARC_CONFIGS[shape]);
      arcShot(harness,ARC_CASES.east);
      harness.session.action('retry');
      arcShot(harness,ARC_CASES.center);
      harness.session.action('reset');
      const cleanup=harness.disposeWorld();
      cycles.push({shape,index,buildMs:+harness.buildMs.toFixed(2),cleanup});
      harness.scene.dispose();harness.engine.dispose();
    }
    const plate=WORLDCRAFT_CATALOG.plate,bounds=arcBounds('bulge');
    const sourceFiles=['lib/receiving-arc.js','lib/architectural-forms.js','scripts/receiving-arc/measure.mjs','scripts/receiving-arc/probe.mjs','tests/receiving-arc.test.mjs'];
    const hashes={};
    for(const file of sourceFiles)hashes[file]=createHash('sha256').update(await readFile(file)).digest('hex');
    let sourceSha='unknown';
    try{sourceSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{}
    const evidence={
      format:'rail-golf-receiving-arc-evidence',version:1,
      baseSha:'f69c5e10890095f746280597700d5fbe6667a6bb',
      sourceSha,sourceFiles:hashes,
      authority:'Actual Havok at 120 Hz through the unchanged SpatialLab session, projectile, gravity, and first-ground rule. Onsets use the existing resonance ear. They are not qualified sport redirects and they were not rendered as sound. The bow is one convex hull of the visible facets. The cup is that profile as a triangle mesh. The flat and dull controls are boxes.',
      contract:{format:'rail-golf-receiving-arc',version:1,arc:RECEIVING_ARC,plates:BEND_PLATES,plateCatalog:{width:plate.width,height:plate.height,depth:plate.depth},clearance:{...facetClearance(),wallToPlate:bounds.minZ-(BEND_PLATES[1].z+plate.depth/2),ballRadius:RAIL_RULES.projectileRadius}},
      identity,cases,wideSpan,summary,cycles,
      limits:[
        'A facet sagitta much smaller than the ball means the contact normal is a facet normal, not a sliding curve.',
        'Centered hits on the bow match the flat wall.',
        'The dull wall uses the block restitution and the same approach-speed gain as the lively wall.',
        'No listening, WebGL timing, or Performance Film import is claimed by this measurement.',
      ],
    };
    await writeFile('docs/experiments/receiving-arc/evidence.json',JSON.stringify(evidence));
    const brief={summary,wideSpan,identity,east:Object.fromEntries(shapes.map(shape=>[shape,{pieces:cases.east.byShape[shape].pieces,neighbors:cases.east.byShape[shape].neighbors.filter(row=>row.keeps).length,origins:cases.east.byShape[shape].origins}])),centerGain:Object.fromEntries(shapes.map(shape=>[shape,cases.center.byShape[shape].onsets]))};
    console.log(JSON.stringify(brief,null,2));
  }finally{for(const harness of Object.values(harnesses))harness.dispose();}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main();
