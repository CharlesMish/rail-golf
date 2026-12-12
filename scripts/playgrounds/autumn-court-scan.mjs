// Run from the repository root with node scripts/playgrounds/autumn-court-scan.mjs.
// The final two alternatives exist only in this offline comparison.
import {architectureHarness} from './architecture-harness.mjs';
import {AUTUMN_COURT as court} from '../../lib/autumn-court.js';

const alternatives=[
  {id:'west',label:'West approach',x:-23,z:0,yaw:0},
  {id:'steps',label:'Below steps',x:3,z:46,yaw:0},
];
const h=architectureHarness({...court,stationChoices:[...court.stationChoices,...alternatives],
  station:s=>alternatives.find(a=>a.id===s.carriageMode)??court.station(s)});
function shoot(carriageMode,yaw,elevation,power){
  const {record}=h.shoot({railIndex:1,yaw,elevation,charge:power/100,carriageMode});
  const ground=record.reason==='first-ground-contact';
  const features=record.evidence.filter(e=>e.kind==='redirect').map(e=>e.feature);
  const roofs=features.filter(v=>/-(roof|tiles)$/.test(v));
  return {ground,reason:record.reason,features,roofs,unique:new Set(roofs).size,
    tiers:new Set(roofs.filter(v=>v.endsWith('-tower-tiles'))).size,time:record.elapsed};
}
try{
  console.log('Court cost with a single fixture material',h.resources());
  const table=[];
  for(const {id} of [...court.stationChoices,...alternatives]){
    const runs=[];
    for(let yaw=-36;yaw<=36;yaw+=6)
      for(const elev of [6,10,14,18,22,26,30,34,38,42,46,50,55,60])
        for(const power of [85,65,45])runs.push(shoot(id,yaw,elev,power));
    const landed=runs.filter(r=>r.ground);
    const reasons=Object.fromEntries([...new Set(runs.map(r=>r.reason))].map(k=>[k,runs.filter(r=>r.reason===k).length]));
    table.push({id,shots:runs.length,ground:landed.length,roof:landed.filter(r=>r.unique).length,
      multi:landed.filter(r=>r.unique>=2).length,tierPair:landed.filter(r=>r.tiers>=2).length,
      threeRoofs:landed.filter(r=>r.unique>=3).length,exits:reasons['out-of-bounds'],settled:reasons.settled??0});
  }
  console.table(table);

  // Only one control at a time changes. Require a ground finish and the same
  // complete ordered set of qualified roof redirects, ignoring other features.
  for(const [id,yaw,elev,power] of [
    ['grove',24,26,45],['cross',-6,46,65],['cross',-12,38,65],['ridge',6,38,45],['cross',0,34,65],
  ]){
    const r=shoot(id,yaw,elev,power);
    const neighbours=[[.5,0,0],[-.5,0,0],[0,.5,0],[0,-.5,0],[0,0,1],[0,0,-1]];
    const same=neighbours.filter(([dx,dy,dp])=>{
      const n=shoot(id,yaw+dx,elev+dy,power+dp);
      return n.ground&&r.ground&&n.roofs.join()===r.roofs.join();
    }).length;
    console.log(id,yaw,elev,power,r.reason,r.time.toFixed(2),r.features.join(' > '),same+'/6');
  }
}finally{h.dispose();}
