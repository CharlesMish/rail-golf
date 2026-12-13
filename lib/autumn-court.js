import {TILE_COURT as original,courtClearance,buildCourtWorld} from './tile-court.js';
import {stationRailPosition} from './stations.js';
import {autumnSurround,stationInlays} from './autumn-surround.js';

// The choice of origin is part of a physical line. Keep the study's two
// stations and shelf intact even though all playable surfaces are shared.
export const AUTUMN_LAYOUT='playgrounds-tile-court-v2';
const valid=s=>s?.layout===AUTUMN_LAYOUT&&Object.keys(s).length===1;
const additions=[
  Object.freeze({id:'cross',label:'Inner crossing',x:3,z:40,yaw:-70}),
  Object.freeze({id:'ridge',label:'Gallery ridge',x:26,y:12.1,z:52,yaw:-90}),
];
const stationChoices=Object.freeze([...original.stationChoices,...additions]);
function station({carriageMode}){
  const s=stationChoices.find(a=>a.id===carriageMode);
  if(!s)throw Error('Unknown autumn court station');
  return s;
}

const oldRig=original.flightPresentation;
function launchFrame(frame,setup){
  return approachFrame(frame,setup,station(setup));
}
export function approachFrame(frame,setup,s,joined=false){
  if(!additions.some(a=>a.id===s.id))return oldRig.launchFrame(frame,setup);
  const rail=stationRailPosition(setup.railIndex,s),floor=s.y??0;
  const yaw=(setup.yaw+s.yaw)*Math.PI/180,x=Math.sin(yaw),z=Math.cos(yaw);
  const high=s.id==='ridge',reach=high?14:8.4,lift=high?6.8:4.25;
  // The lantern maple is close to the rear of the inner stone walk. Stay
  // on this side of it even when the player traverses the rail and turns.
  const from={...rail,y:floor+1.55},to={x:rail.x-x*reach,y:floor+lift,z:rail.z-z*reach};
  const length=Math.hypot(reach,lift-1.55),free=courtClearance(from,to,joined);
  const k=free<length-.001?Math.max(.1,(free-.45)/length):1;
  const y=from.y+(to.y-from.y)*k;
  return {...frame,position:[rail.x-x*reach*k,y,rail.z-z*reach*k],
    target:[rail.x+26*x,y+(high?-1.5:8.1),rail.z+26*z],fov:frame.horizontal?1.18:high?.9:1.19};
}
function desired(p,v,heading,setup){
  if(!['cross','ridge'].includes(setup?.carriageMode))return oldRig.desired(p,v,heading,setup);
  // Stay east of the side-on flight rather than looking north through the
  // gate. The original triangle-level constraint still runs after smoothing.
  return {position:{x:p.x+9.5,y:p.y+6,z:p.z+2.8},target:{x:p.x,y:p.y,z:p.z}};
}
export function autumnWorld(scene,root,mats,shadows,contract){
  const world=buildCourtWorld(scene,root,mats,shadows,Boolean(contract));
  const material=world.meshes.find(m=>m.name==='court-gravel').material;
  // The original disposer owns this array. No extra physics or shadow casters.
  for(const [name,shape] of [['court-foothills',autumnSurround()],['court-inlay',stationInlays(additions)]]){
    const mesh=shape.mesh(scene,name,material);
    mesh.parent=root;mesh.receiveShadows=true;world.meshes.push(mesh);
  }
  return {...world,environment:{
    snapshot:()=>({layout:contract?.layout??AUTUMN_LAYOUT}),
    restore:s=>{if(!(contract?.validateEnvironment??valid)(s))throw Error('Foreign court layout');},reset(){},
  },diagnostics:()=>({solids:world.bodies.length,paintLayers:2,sceneryBatches:3})};
}

export const AUTUMN_COURT=Object.freeze({
  ...original,id:'autumn-court',
  brief:'Try Maple walk for the side gallery, Inner crossing to face the tower or Gallery ridge to start on the tiles. The garden trees are solid. Gravel and paving end the shot.',
  station,stationChoices,playground:{layout:AUTUMN_LAYOUT,validateEnvironment:valid},
  flightPresentation:{...oldRig,launchFrame,desired},
  buildWorld:(scene,root,mats,shadows)=>autumnWorld(scene,root,mats,shadows),
});
