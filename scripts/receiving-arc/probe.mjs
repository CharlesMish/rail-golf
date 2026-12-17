import {pathToFileURL} from 'node:url';
import {PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../playgrounds/architecture-harness.mjs';
import {RECEIVING_ARC_CONFIGS,RECEIVING_ARC,facetClearance,arcMeshData} from '../../lib/receiving-arc.js';

const shapes=['bulge','flat','cup','damped'];
export function arcNeighbors(setup){
  const rows=[];
  for(const [control,delta] of [['yaw',.5],['elevation',.5],['charge',.01]])for(const sign of [-1,1]){
    const next={...setup,[control]:+(setup[control]+sign*delta).toFixed(2)};
    const rejected=next.elevation<5||next.elevation>85||next.charge<0||next.charge>1||next.yaw<-70||next.yaw>70;
    rows.push({control,delta:sign*delta,setup:next,rejected});
  }
  return rows;
}
export function arcShot(harness,setup){
  const result=harness.shoot(setup,{fullPath:true});
  const resonance=structuredClone(harness.world.resonance());
  return {...result,resonance};
}
function crossing(path,after,zPlane){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    if(a[0]<after)continue;
    if((a[3]-zPlane)*(b[3]-zPlane)>0)continue;
    const t=(zPlane-a[3])/(b[3]-a[3]||1);
    return {t:a[0]+(b[0]-a[0])*t,x:a[1]+(b[1]-a[1])*t,y:a[2]+(b[2]-a[2])*t};
  }
  return null;
}
export function describeShot(result){
  const hits=result.impacts.filter(c=>c.body==='worldcraft-object-bend');
  const first=hits[0]??null;
  const back=first?crossing(result.path,first.time,12):null;
  return {
    reason:result.record.reason,elapsed:+result.record.elapsed.toFixed(3),
    end:[...result.record.position].map(n=>+n.toFixed(2)),
    bendHits:hits.length,
    first:first?{t:+first.time.toFixed(3),p:first.point.map(n=>+n.toFixed(2)),n:first.normal.map(n=>+n.toFixed(3)),out:first.outgoing.map(n=>+n.toFixed(2))}:null,
    returnAt12:back?{t:+back.t.toFixed(3),x:+back.x.toFixed(2),y:+back.y.toFixed(2)}:null,
    onsets:result.resonance.impacts.map(i=>({piece:i.piece,t:+i.time.toFixed(3),gain:+i.gain.toFixed(3),note:i.note})),
    redirects:result.record.evidence.filter(e=>e.kind==='redirect').length,
  };
}
function grid(){
  const shots=[];
  for(const yaw of [-16,-8,0,8,16])for(const elevation of [10,14,18,24,32])for(const charge of [.4,.5,.6,.75])shots.push({railIndex:1,yaw,elevation,charge});
  return shots;
}
async function main(){
  const harnesses=Object.fromEntries(shapes.map(shape=>[shape,architectureHarness(RECEIVING_ARC_CONFIGS[shape])]));
  try{
    const identity={};
    for(const shape of shapes){
      const world=harnesses[shape].world,body=world.bodies.at(-1);
      identity[shape]={shapeType:body.shape.type,convex:body.shape.type===PhysicsShapeType.CONVEX_HULL,mesh:body.shape.type===PhysicsShapeType.MESH,box:body.shape.type===PhysicsShapeType.BOX,restitution:body.shape.material?.restitution??null,friction:body.shape.material?.friction??null,triangles:world.meshes.find(m=>m.name==='worldcraft-object-bend').getTotalIndices()/3};
    }
    const rows=[];
    for(const setup of grid()){
      const shot={setup};
      for(const shape of shapes)shot[shape]=describeShot(arcShot(harnesses[shape],setup));
      rows.push(shot);
    }
    const hit=shape=>rows.filter(r=>r[shape].bendHits>0).length;
    const both=rows.filter(r=>r.bulge.bendHits&&r.flat.bendHits);
    const diverge=both.filter(r=>{
      const a=r.bulge.returnAt12,b=r.flat.returnAt12;
      if(!a||!b)return true;
      return Math.abs(a.x-b.x)>1||Math.abs(a.y-b.y)>1;
    });
    const summary={
      arc:RECEIVING_ARC,clearance:facetClearance(),identity,
      mesh:Object.fromEntries(['bulge','cup'].map(shape=>[shape,{triangles:arcMeshData(shape).indices.length/3}])),
      shots:rows.length,hits:Object.fromEntries(shapes.map(s=>[s,hit(s)])),
      paired:both.length,returnDivergent:diverge.length,
    };
    const interesting=diverge.slice().sort((a,b)=>Math.abs((b.bulge.returnAt12?.x??0)-(b.flat.returnAt12?.x??0))-Math.abs((a.bulge.returnAt12?.x??0)-(a.flat.returnAt12?.x??0))).slice(0,12);
    console.log(JSON.stringify({summary,interesting:interesting.map(r=>({setup:r.setup,bulge:r.bulge,flat:r.flat,cup:r.cup,damped:r.damped}))},null,2));
  }finally{for(const h of Object.values(harnesses))h.dispose();}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main();
