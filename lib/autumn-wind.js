// Versioned, launch-locked physical weather. The simulation never reads a
// sound preference, the wall clock, a random generator, or a user vector.
import {Vector3} from '@babylonjs/core';
import {RAIL_RULES} from './rail-golf-v02.js';

export const APRON_PROFILE='gate-apron-v1';
export const WIND_STRENGTHS=Object.freeze({
  'gate-apron-light-v1':'Light',
  [APRON_PROFILE]:'Medium',
  'gate-apron-strong-v1':'Strong',
});
const scale=Object.freeze({'gate-apron-light-v1':.6,[APRON_PROFILE]:1,'gate-apron-strong-v1':2});
const validProfile=p=>typeof p==='string'&&Object.hasOwn(scale,p);
const direction=(x,z)=>Object.freeze({x,z});
export const APRON_DIRECTIONS=Object.freeze({
  east:direction(1.6,0), west:direction(-1.6,0),
  northeast:direction(1.25,1.1), northwest:direction(-1.6,.75),
  southeast:direction(.95,-1.25), southwest:direction(-1.15,-1.05),
});
export function autumnWeather(preset,profile=APRON_PROFILE){
  if(!validProfile(profile))throw Error('Unknown Autumn strength.');
  if(preset==='still')return null;
  if(typeof preset!=='string'||!Object.hasOwn(APRON_DIRECTIONS,preset))throw Error('Unknown Autumn wind.');
  return Object.freeze({profile,preset});
}
export function windVector(preset,profile=APRON_PROFILE){
  if(preset==='still')return {x:0,z:0};
  const {x,z}=APRON_DIRECTIONS[preset];
  return {x:x*scale[profile],z:z*scale[profile]};
}
const smooth=n=>n<=0?0:n>=1?1:n*n*(3-2*n);
// Acceleration in m/s² tapers away before the leading edge of the gate.
// Preserve the earlier Three Eaves order of operations for east and west.
export function apronComponent({x,y,z},strength){
  return strength*smooth((z+1)/4)*smooth((20-z)/4)*smooth((y-1)/2)*
    smooth((31-y)/6)*smooth((34-Math.abs(x))/4);
}
export function applyApronWind(flight,weather){
  if(!weather)return;
  const p=flight.mesh.position;
  if(p.z>=20||p.z<=-1)return;
  const dir=windVector(weather.preset,weather.profile);
  const x=apronComponent(p,dir.x),z=apronComponent(p,dir.z);
  if(x||z)flight.aggregate.body.applyImpulse(
    new Vector3(RAIL_RULES.projectileMass*x/120,0,RAIL_RULES.projectileMass*z/120),p);
}

// The fixture is a launch suggestion only. Both routes run it through Havok.
export const GATE_LINE=Object.freeze({carriageMode:'approach',railIndex:1,yaw:14.2,elevation:28.9,charge:.59});
export const WIND_LABELS=Object.freeze({
  still:'Still',east:'E',west:'W',northeast:'NE',northwest:'NW',southeast:'SE',southwest:'SW',
});

export function validCourtState(s,layout){
  if(!s||s.layout!==layout)return false;
  const keys=Object.keys(s).sort().join(',');
  return keys==='layout'||(keys==='layout,wind,windProfile'&&validProfile(s.windProfile)&&
    typeof s.wind==='string'&&Object.hasOwn(APRON_DIRECTIONS,s.wind));
}

// Store a flat snapshot for the playground shelf. Calm retains the original
// one-field representation. The same snapshot drives Resonance and verification.
export function windCourt(yard,contract){
  let selected=null,locked=null,flying=false;
  const choose=(preset,profile)=>{if(!flying)selected=autumnWeather(preset,profile)};
  const layout=contract.layout;
  return {...yard,
    environment:{
      snapshot:()=>selected?{layout,windProfile:selected.profile,wind:selected.preset}:{layout},
      restore(state){
        if(!contract.validateEnvironment(state))throw Error('Unknown Autumn Court setup.');
        choose(state.wind??'still',state.windProfile);
      },
      setControl(key,preset,profile){
        if(key!=='wind')throw Error('Unknown court control.');
        choose(preset,profile);
      },
      reset(){choose('still')},
    },
    onLaunch(f){
      locked=autumnWeather(f.start.wind??'still',f.start.windProfile);
      flying=true;
      yard.onLaunch?.(f);
    },
    onResolve(f,reason){
      flying=false;
      yard.onResolve?.(f,reason);
    },
    beforeStep(f,dt){
      applyApronWind(f,locked);
      yard.beforeStep?.(f,dt);
    },
  };
}

// Compass coordinates use north = +z. Return components in the actual aim
// frame, including the station turn. A positive lateral component is right.
export function windAtAim(preset,yaw,profile){
  const {x,z}=windVector(preset,profile);
  const angle=yaw*Math.PI/180;
  return {right:x*Math.cos(angle)-z*Math.sin(angle),forward:x*Math.sin(angle)+z*Math.cos(angle)};
}

export function newDiagonal(current,random=Math.random){
  const choices=Object.keys(APRON_DIRECTIONS).filter(key=>key!==current&&APRON_DIRECTIONS[key].z!==0);
  return choices[Math.floor(random()*choices.length)];
}

// URLs carry only the starting controls. The destination builds a fresh flight.
// Use the full numbers here so even a dragged aim survives a change of view.
export function courtLink(path,setup,wind,profile=APRON_PROFILE,auto=false){
  const line=[setup.carriageMode,setup.railIndex,setup.yaw,setup.elevation,setup.charge].join(',');
  const q=new URLSearchParams({wind,line});
  if(profile!==APRON_PROFILE)q.set('profile',profile);
  if(auto)q.set('mode','auto');
  return path+'?'+q.toString();
}
export function readCourtLaunch(search,config){
  const q=new URLSearchParams(search),wind=q.get('wind')??'still',line=q.get('line');
  if(!q.has('wind')&&!line)return null;
  if(!Object.hasOwn(WIND_LABELS,wind)||q.getAll('wind').length>1||q.getAll('line').length>1)return null;
  const profile=q.get('profile')??APRON_PROFILE,mode=q.get('mode');
  if(!validProfile(profile)||q.getAll('profile').length>1||q.getAll('mode').length>1||
    (mode!==null&&mode!=='auto')||(wind==='still'&&(mode||q.has('profile'))))return null;
  const choice={wind,...(mode?{auto:true}:{}),...(q.has('profile')?{profile}:{})};
  if(!line||line==='gate')return {...choice,setup:{...(line?GATE_LINE:config.defaultSetup)}};
  const [carriageMode,...controls]=line.split(',');
  if(!config.stationChoices.some(c=>c.id===carriageMode)||controls.length!==4||
    !controls.every(n=>n.trim()!==''&&Number.isFinite(Number(n))))return null;
  const [railIndex,yaw,elevation,charge]=controls.map(Number);
  if(!Number.isInteger(railIndex)||railIndex<0||railIndex>=RAIL_RULES.railPositions.length||
    yaw<RAIL_RULES.minYaw||yaw>RAIL_RULES.maxYaw||elevation<RAIL_RULES.minElevation||
    elevation>RAIL_RULES.maxElevation||charge<0||charge>1)return null;
  return {...choice,setup:{carriageMode,railIndex,yaw,elevation,charge}};
}
