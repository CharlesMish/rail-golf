// An optional biased search of physical opportunities. Run outside npm test.
// Each launch uses the unmodified real spatial session and Havok wasm.
import {architectureHarness} from './architecture-harness.mjs';
import {TILE_COURT as config} from '../../lib/tile-court.js';

const h=architectureHarness(config);
try{
  const count={launches:0,terminations:{},twoRoofs:0,threeRoofs:0,twoTowerTiers:0};
  const fire=(yaw,elevation,power,railIndex=1,carriageMode='approach')=>{
    const {record}=h.shoot({yaw,elevation,charge:power/100,railIndex,carriageMode});
    return {reason:record.reason,features:record.evidence.filter(e=>e.kind==='redirect').map(e=>e.feature)};
  };
  function check(...setup){
    const {reason,features}=fire(...setup);
    count.launches++;
    count.terminations[reason]=(count.terminations[reason]??0)+1;
    if(reason!=='first-ground-contact')return;
    const roofs=new Set(features.filter(s=>/roof|tiles/.test(s)));
    if(roofs.size>=2)count.twoRoofs++;
    if(roofs.size>=3)count.threeRoofs++;
    if([...roofs].filter(s=>s.endsWith('-tower-tiles')).length>=2)count.twoTowerTiers++;
  }
  for(const rail of [1,0,2])for(const power of [85,70,100,55,45])
    for(const yaw of [-22,-18,-24,-20,-26])for(const el of [32,40,50,60,34,28,44,56,24])
      check(yaw,el,power,rail);
  for(const station of ['approach','grove'])for(const power of [85,65,100])
    for(const yaw of [0,-8,8,-16,16,-24,24,-32,32])for(const el of [14,12,10,15,28,36,25,30,46,52,58,62])
      check(yaw,el,power,1,station);

  const sensitivity=[];
  for(const [yaw,el,power,rail,station] of [[0,14,85,1,'approach'],[-22,34,100,0,'approach'],[-18,60,55,1,'approach'],[0,14,85,1,'grove']]){
    const base=fire(yaw,el,power,rail,station);
    let same=0,total=0;
    for(const [a,b,c] of [[.5,0,0],[-.5,0,0],[0,.5,0],[0,-.5,0],[0,0,1],[0,0,-1]]){
      if(power+c>100)continue;
      total++;
      if(JSON.stringify(base)===JSON.stringify(fire(yaw+a,el+b,power+c,rail,station)))same++;
    }
    sensitivity.push({station,yaw,el,power,rail,...base,same,total});
  }
  console.log(JSON.stringify({count,sensitivity},null,2));
}finally{h.dispose();}
