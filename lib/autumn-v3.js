import {validCourtState,windCourt} from './autumn-wind.js';
import {AUTUMN_COURT,approachFrame,autumnWorld} from './autumn-court.js';
import {joinedSolids,constrainCourt} from './tile-court.js';

export const AUTUMN_V3_LAYOUT='playgrounds-tile-court-v3';
export const autumnSolids=joinedSolids;
const playground=Object.freeze({
  layout:AUTUMN_V3_LAYOUT,
  validateEnvironment:s=>validCourtState(s,AUTUMN_V3_LAYOUT),
  validateRun:r=>r.environment.wind===r.endEnvironment.wind&&r.environment.windProfile===r.endEnvironment.windProfile,
});
// Keep the three physical stops and their paving. Only the turntable's
// available fan moves, from absolute −140…0° to −85…55°.
const stationChoices=Object.freeze(AUTUMN_COURT.stationChoices.map(s=>
  s.id==='cross'?Object.freeze({...s,yaw:-15,railYaw:s.yaw}):s));
function station({carriageMode}){
  const s=stationChoices.find(a=>a.id===carriageMode);
  if(!s)throw Error('Unknown autumn court station');
  return s;
}

export const AUTUMN_V3=Object.freeze({
  ...AUTUMN_COURT,id:'autumn-court-v3',
  brief:'Try Inner crossing to sweep from the tower to the gallery, or Gallery ridge to start high on the tiles. Trees are solid. Gravel and paving end the shot.',
  station,stationChoices,playground,
  flightPresentation:{
    ...AUTUMN_COURT.flightPresentation,
    launchFrame:(frame,setup)=>approachFrame(frame,setup,station(setup),true),
    constrain:(frame,ball)=>constrainCourt(frame,ball,true),
  },
  buildWorld:(scene,root,mats,shadows)=>windCourt(autumnWorld(scene,root,mats,shadows,playground),playground),
});
