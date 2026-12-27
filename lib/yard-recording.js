// Exchange v4 remains the sole v1 authority. V3 adds wind to Autumn only.
// V2 identifies Timber Free Play and Autumn Court V3 by their closed plans.
import {HavokPlugin,NullEngine,Scene,TransformNode,Vector3} from '@babylonjs/core';
import {autumnWeather} from './autumn-wind.js';
import {OPEN_YARD} from './open-yard.js';
import {EXCHANGE_GROUND,EXCHANGE_RAMP_SOLIDS,EXCHANGE_RAMP_LAYOUT} from './places-architecture.js';
import {RAIL_RULES} from './rail-golf-v02.js';
import {createSpatialSession,spatialLaunch,spatialSetup} from './spatial-lab-session.js';
import {AUTUMN_V3} from './autumn-v3.js';
import {AUTUMN_MUSIC} from './autumn-resonance.js';
import {TIMBER_MUSIC} from './timber-resonance.js';
import {createPlaceNotes,createYardRecorder,LONG_OPENING,MAP_ID} from './yard-pitch.js';

export const YARD_SHELF_KEY='rail-golf:exchange-journeys:v1';
export const YARD_LIMITS=Object.freeze({entries:8,bytes:1200000,characters:1800000,contacts:1024});
const verified=new WeakSet();
export const isVerifiedYardRecording=value=>verified.has(value);
const build=typeof __RAIL_BUILD__==='string'?__RAIL_BUILD__:'unknown';
const geometry=Object.freeze({ground:EXCHANGE_GROUND,solids:EXCHANGE_RAMP_SOLIDS});
const pieces=new Set([EXCHANGE_GROUND,...EXCHANGE_RAMP_SOLIDS].map(s=>s.id));
const authority=Object.freeze({
  format:'rail-golf-yard-recording',version:1,layout:EXCHANGE_RAMP_LAYOUT,
  pitchMap:MAP_ID,hz:120,radius:RAIL_RULES.projectileRadius,mass:RAIL_RULES.projectileMass,
  gravity:RAIL_RULES.gravity,geometry,
});
const xyz=v=>({x:v?.x,y:v?.y,z:v?.z});
const sample=f=>({t:f.elapsed,...xyz(f.mesh.position)});
const velocity=f=>xyz(f.aggregate.body.getLinearVelocity());
const setupId=s=>['exchange-v1',s.carriageMode,s.railIndex,s.yaw,s.elevation,s.charge].join(':');
function exact(o,keys){
  const names=keys.split(',');
  return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===names.length&&
    names.every(k=>Object.hasOwn(o,k));
}
const finite=v=>[v?.x,v?.y,v?.z].every(Number.isFinite);
const vector=v=>exact(v,'x,y,z')&&finite(v);
const bounded=text=>typeof text==='string'&&text.length<=YARD_LIMITS.bytes&&new TextEncoder().encode(text).length<=YARD_LIMITS.bytes;
function freezeTree(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const part of Object.values(value))freezeTree(part);
    Object.freeze(value);
  }
  return value;
}
function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  if(Array.isArray(a)&&a.length!==b.length)return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
function checked(ok){
  if(!ok)throw Error('Incomplete or incompatible architectural recording. Your saved takes are unchanged.');
}

const places=Object.freeze({autumn:AUTUMN_MUSIC,timber:TIMBER_MUSIC});
function placeFor(world){
  checked(typeof world==='string'&&Object.hasOwn(places,world));
  return places[world];
}
export const recordingWorld=r=>r.version===1?'exchange':r.world;
function placeAuthority(place,weather=null){
  if(weather){
    checked(place===AUTUMN_MUSIC);
    return {...placeAuthority(place),version:3,weather};
  }
  return {...authority,version:2,world:place.world,layout:place.layout,
    pitchMap:place.pitchMap,geometry:place.geometry};
}
const placeId=(place,s,weather=null)=>[
  place.world+(weather?'-v3':'-v2'),s.carriageMode,s.railIndex,s.yaw,s.elevation,s.charge,
  ...(weather?[weather.profile,weather.preset]:[]),
].join(':');

// A browser and Node can round Timber’s trigonometric unit vector to
// adjacent doubles. Permit one adjacent, nonzero component only in the
// redundant aim display. Setup, muzzle, applied velocity, all 120 Hz samples,
// contacts and musical evidence must still be exactly reproducible.
function timberAim(a,b){
  if(!vector(a)||!exact(a,'x,y,z'))return false;
  const different=Object.keys(b).filter(k=>a[k]!==b[k]);
  if(different.length!==1)return false;
  const k=different[0];
  if(!a[k]||Math.sign(a[k])!==Math.sign(b[k]))return false;
  const bits=new BigUint64Array(new Float64Array([a[k],b[k]]).buffer);
  return bits[0]+1n===bits[1]||bits[1]+1n===bits[0];
}
function matchLaunch(actual,expected,timber){
  return same(actual,expected)||(timber&&timberAim(actual?.aim,expected.aim)&&
    same(actual,{...expected,aim:actual.aim}));
}

// Cheap rejection pass before any solver work. Reading the shelf alone cannot
// authorize playback. For imported/reloaded data, only verifyYardRecording can.
// V1 stays Exchange-only, with its original embedded solids and setup identity.
// V2 allows two closed geometry authorities. V3 adds one named Autumn field.
function inspect(r,place=null){
  const fields='build,contacts,elapsed,format,geometry,gravity,hz,id,launch,layout,mass,path,pitchMap,radius,reason,setup,strikes,version';
  const windy=r?.version===3;
  checked(exact(r,fields+(place?',world':'')+(windy?',weather':'')));
  const weather=windy?autumnWeather(r.weather?.preset,r.weather?.profile):null;
  if(windy)checked(place===AUTUMN_MUSIC&&weather&&same(weather,r.weather));
  const physical=place?placeAuthority(place,weather):authority;
  checked(Object.entries(physical).every(([k,v])=>same(r[k],v)));
  const {setup,launch,path,contacts,elapsed,strikes}=r;
  checked(typeof r.build==='string'&&/^[a-zA-Z0-9._-]{1,80}$/.test(r.build));
  checked(exact(setup,'carriageMode,charge,elevation,railIndex,yaw')&&
    Number.isInteger(setup.railIndex)&&[setup.yaw,setup.elevation,setup.charge].every(Number.isFinite));
  if(place)checked(place.validSetup(setup)&&r.id===placeId(place,setup,weather));
  else checked(same(setup,spatialSetup(OPEN_YARD,setup))&&r.id===setupId(setup));
  checked(exact(launch,'aim,muzzle,rail,station,velocity')&&vector(launch.velocity)&&
    matchLaunch(launch,{...(place?place.launch(setup):spatialLaunch(OPEN_YARD,setup)),velocity:launch.velocity},place===TIMBER_MUSIC));
  checked(Array.isArray(path)&&path.length>=2&&path.length<=7201&&
    same(path[0],{t:0,...launch.muzzle})&&path.at(-1)?.t===elapsed);
  let clock=0;
  for(const p of path){
    checked(exact(p,'t,x,y,z')&&finite(p)&&p.t===clock);
    clock+=1/120;
  }
  checked(Array.isArray(contacts)&&contacts.length>0&&contacts.length<=YARD_LIMITS.contacts&&
    Array.isArray(strikes)&&strikes.length>0&&strikes.length<=96);
  const notes=place?createPlaceNotes(place,setup):createYardRecorder(setup);
  let prior=-1;
  for(const c of contacts){
    // The pad and landing plane use swept centres between two measured
    // poses, never a synthetic callback rounded to a Havok tick.
    const swept=place===TIMBER_MUSIC&&['skip-pad','landing-plane'].includes(c?.piece);
    const keys='incoming,normal,outgoing,piece,point,time';
    checked(exact(c,swept?keys+',kind':keys)&&typeof c.piece==='string'&&
      (place?place.validPiece(c.piece):pieces.has(c.piece))&&
      vector(c.point)&&vector(c.incoming)&&vector(c.outgoing)&&vector(c.normal)&&
      Math.hypot(c.normal.x,c.normal.y,c.normal.z)>0&&Number.isFinite(c.time)&&
      c.time>=0&&c.time>=prior);
    if(swept)checked(c.kind==='sweep'&&c.time<=elapsed&&same(c.normal,TIMBER_MUSIC.sweepNormal(c.piece,c.point)));
    else checked(c.time<elapsed&&path[Math.round(c.time*120)]?.t===c.time);
    prior=c.time;
    notes.beforeStep(c.incoming);
    notes.contact(place?c.piece:'exchange-'+c.piece,c.time,c);
  }
  checked(same(notes.finish(elapsed,r.reason)?.strikes,strikes));
  checked(bounded(JSON.stringify(r)));
  return freezeTree(r);
}

export function inspectYardRecording(input){
  const r=structuredClone(input);
  return inspect(r,[2,3].includes(r?.version)?placeFor(r.world):null);
}

// Both live and verification shots observe the same callbacks in the same
// order. A step begins at the event's time. Its solved centre is the next
// path sample, even for the last step before the ball becomes static.
export function recordExchange(args,hooks){
  const yard=OPEN_YARD.buildWorld(...args);
  let notes,launch,path,contacts,incoming,first,missing;
  return {...yard,
    onLaunch(f){
      yard.onLaunch(f);
      notes=createYardRecorder(f.setup);
      launch={...spatialLaunch(OPEN_YARD,f.setup),velocity:velocity(f)};
      path=[sample(f)];contacts=[];missing=false;
      hooks.launch?.();
    },
    beforeStep(f){
      yard.beforeStep(f);
      incoming=velocity(f);
      notes.beforeStep(incoming);
      first=contacts.length;
    },
    contact(other,point,f,event){
      const result=yard.contact(other,point,f,event);
      const body=other.transformNode.name;
      if(contacts.length>=YARD_LIMITS.contacts)missing=true;
      else contacts.push({time:f.elapsed,piece:body.slice(9),point:xyz(event.point),normal:xyz(event.normal),incoming});
      const strike=notes.contact(body,f.elapsed,event);
      if(strike)hooks.strike?.(strike);
      return result;
    },
    afterStep(f){
      path.push(sample(f));
      if(first<contacts.length){
        const outgoing=velocity(f);
        for(let i=first;i<contacts.length;i++)contacts[i].outgoing=outgoing;
      }
    },
    onResolve(f,reason){
      const take=notes.finish(f.elapsed,reason);
      let recording=null;
      if(take?.strikes.length&&!missing){
        try{
          recording=inspect({...authority,id:setupId(take.setup),build,setup:take.setup,
            launch,path,contacts,elapsed:f.elapsed,reason,strikes:take.strikes});
          verified.add(recording);
        }catch{ /* Leave the earlier strike-list audition usable on its own. */ }
      }
      hooks.end(take,recording,notes.excess);
      notes=launch=path=contacts=incoming=null;
    },
  };
}

// One bounded observer for both fixed-step producers. An incoming field is
// copied at the callback, an outgoing field at the end of the responding step.
// On any evidence loss retain the strike-list audition alone, never a partial
// recording. Neither a mute nor a live synthesis refusal erases a measurement.
export function createPlaceRecorder(world,hooks={}){
  return placeRecorder(world,hooks,null);
}
function placeRecorder(world,hooks,weather){
  const place=placeFor(world);
  let notes,launch,path,contacts,pending,missing;
  function end(reason){
    if(!notes)return null;
    const elapsed=path.at(-1).t;
    const take=notes.finish(elapsed,reason);
    let recording=null;
    if(take?.strikes.length&&!missing&&pending===contacts.length){
      try{
        recording=inspect({...placeAuthority(place,weather),id:placeId(place,take.setup,weather),build,
          setup:take.setup,launch,path,contacts,elapsed,reason,strikes:take.strikes},place);
        verified.add(recording);
      }catch{ /* A malformed observation must not interrupt physical play. */ }
    }
    const excess=notes.excess;
    notes=launch=path=contacts=null;
    hooks.end?.(take,recording,excess);
    return recording;
  }
  return {
    start(setup,velocity){
      if(notes)end('interrupted');
      notes=createPlaceNotes(place,{...setup});
      launch={...place.launch(setup),velocity:xyz(velocity)};
      path=[{t:0,...launch.muzzle}];contacts=[];pending=0;missing=false;
      hooks.launch?.();
    },
    contact(piece,event,time,incoming){
      if(!notes)return;
      const contact={time,piece,point:xyz(event?.point),normal:xyz(event?.normal),incoming:xyz(incoming)};
      if(event?.kind==='sweep')contact.kind='sweep';
      if(contacts.length>=YARD_LIMITS.contacts)missing=true;
      else contacts.push(contact);
      notes.beforeStep(contact.incoming);
      const strike=notes.contact(piece,time,contact);
      if(strike)hooks.strike?.(strike);
    },
    step(t,position,outgoing){
      if(!notes)return;
      if(path.length>=7201)missing=true;
      else path.push({t,...xyz(position)});
      while(pending<contacts.length)contacts[pending++].outgoing=xyz(outgoing);
    },
    end,
    cancel(){end('interrupted');},
  };
}

export function recordAutumn(args,hooks={},preset='still',profile){
  const yard=AUTUMN_V3.buildWorld(...args);
  yard.environment.setControl('wind',preset,profile);
  let incoming,recorder;
  return {...yard,
    onLaunch(f){
      recorder?.cancel();
      recorder=placeRecorder('autumn',hooks,autumnWeather(f.start.wind??'still',f.start.windProfile));
      yard.onLaunch(f);
      recorder.start(f.setup,velocity(f));
    },
    beforeStep(f,dt){
      yard.beforeStep(f,dt);
      incoming=velocity(f);
    },
    contact(other,point,f,event){
      const result=yard.contact?.(other,point,f,event);
      const name=other.transformNode.name;
      recorder.contact(name.startsWith('court-')?name.slice(6):'',event,f.elapsed,incoming);
      return result;
    },
    afterStep(f,dt){
      yard.afterStep?.(f,dt);
      recorder.step(f.elapsed,f.mesh.position,velocity(f));
    },
    onResolve(f,reason){yard.onResolve?.(f,reason);recorder.end(reason);},
  };
}

// An explicit example or restore runs a fresh, silent, bounded solver with
// the authored solids. No extra canvas, audio context or scene in the game.
let modulePromise;
async function solve(setup,provided,place=null,preset='still',profile){
  const havok=provided??await (modulePromise??=import('@babylonjs/havok')
    .then(({default:init})=>init()).catch(error=>{modulePromise=null;throw error;}));
  if(place===TIMBER_MUSIC){
    const recording=TIMBER_MUSIC.solve(setup,havok,createPlaceRecorder('timber'));
    checked(verified.has(recording));
    return recording;
  }
  const engine=new NullEngine({renderWidth:64,renderHeight:64,textureSize:64,deterministicLockstep:false,lockstepMaxSteps:4});
  const scene=new Scene(engine);
  let world,session,result;
  try{
    scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));
    const physics=scene.getPhysicsEngine();
    physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
    const root=new TransformNode('yard-evidence',scene);
    const record=place===AUTUMN_MUSIC?recordAutumn:recordExchange;
    world=record([scene,root,{}, {addShadowCaster(){},removeShadowCaster(){}}],
      {end:(_,recording)=>{result=recording;}},preset,profile);
    session=createSpatialSession(scene,world,place===AUTUMN_MUSIC?AUTUMN_V3:OPEN_YARD);
    checked(session.fire(setup));
    for(let step=0;step<7201&&!session.flight.ended;step++){
      session.beforeStep();physics._step(1/120);session.afterStep();
    }
    checked(verified.has(result));
    return result;
  }finally{
    session?.dispose();world?.dispose();scene.dispose();engine.dispose();
  }
}

// Reconstruct a complete musical take using the same launch path as the game.
export function solveExchangeJourney(setup,havok){
  checked(exact(setup,'carriageMode,charge,elevation,railIndex,yaw')&&
    Number.isInteger(setup.railIndex)&&[setup.yaw,setup.elevation,setup.charge].every(Number.isFinite)&&
    same(setup,spatialSetup(OPEN_YARD,setup)));
  return solve({...setup},havok);
}

export function solveAutumnJourney(setup,preset,havok,profile){
  checked(exact(setup,'carriageMode,charge,elevation,railIndex,yaw')&&
    Number.isInteger(setup.railIndex)&&[setup.yaw,setup.elevation,setup.charge].every(Number.isFinite)&&
    AUTUMN_MUSIC.validSetup(setup));
  autumnWeather(preset,profile);
  return solve({...setup},havok,AUTUMN_MUSIC,preset,profile);
}

export function exampleYardRecording(world='exchange',havok){
  // Keep the v1 Node helper's exampleYardRecording(havok) convention.
  if(typeof world!=='string')return solve(LONG_OPENING,world);
  if(world==='exchange')return solve(LONG_OPENING,havok);
  const place=placeFor(world);
  return solve(place.opening,havok,place);
}
export async function verifyYardRecording(input,havok){
  if(verified.has(input))return input;
  const r=inspectYardRecording(input);
  const reference=await solve(r.setup,havok,r.version===1?null:placeFor(r.world),
    r.version===3?r.weather.preset:'still',r.weather?.profile);
  // The producing build is provenance, not a requirement to use that build.
  // Compare the entire actual path and contact history, not a checksum alone.
  if(!matchLaunch(r.launch,reference.launch,recordingWorld(r)==='timber')||
    !same(r,{...reference,build:r.build,launch:r.launch}))
    throw Error('This recording differs from the measured flight. Playback was refused.');
  verified.add(r);
  return r;
}

export function createYardShelf(host=globalThis,havok){
  let storage,prior=null,rows=[],saved=[],warning='',writable=true;
  const blocked='Takes are temporary here. Download any you want to keep.';
  try{
    storage=host.localStorage;
    prior=storage.getItem(YARD_SHELF_KEY);
    if(prior!==null){
      checked(typeof prior==='string'&&prior.length<=YARD_LIMITS.characters);
      const shelf=JSON.parse(prior);
      checked(exact(shelf,'entries,version')&&shelf.version===1&&Array.isArray(shelf.entries)&&
        shelf.entries.length<=YARD_LIMITS.entries);
      const parsed=shelf.entries.map(r=>inspect(r));
      checked(new Set(parsed.map(r=>r.id)).size===parsed.length);
      rows=saved=parsed;
    }
  }catch{
    writable=false;
    warning=prior===null?blocked:'Saved takes could not be read. They remain untouched. '+blocked;
  }
  function persist(next){
    const text=JSON.stringify({version:1,entries:next});
    if(text.length>YARD_LIMITS.characters)
      throw Error('The journey shelf is full. Download a take before removing it to make room.');
    if(!writable)return false;
    try{
      if(storage.getItem(YARD_SHELF_KEY)!==prior){
        writable=false;
        warning='The journey shelf changed elsewhere. New takes are temporary. Download them before reloading.';
        return false;
      }
      storage.setItem(YARD_SHELF_KEY,text);
      prior=text;saved=next;warning='';
      return true;
    }catch{warning='The browser could not save changes. '+blocked;return false;}
  }
  function collect(r){
    checked(verified.has(r)&&r.version===1);
    const existing=rows.find(entry=>entry.id===r.id);
    if(existing){
      if(!same(r,{...existing,build:r.build}))
        throw Error('A different take has this setup. Its saved recording was preserved.');
      verified.add(existing);
      return existing;
    }
    if(rows.length>=YARD_LIMITS.entries)
      throw Error('All eight journey places are occupied. Download a take before removing it to make room.');
    const next=[r,...rows];
    persist(next);
    rows=next;
    return r;
  }
  return {
    entries:()=>[...rows],warning:()=>warning,collect,
    remove(id){
      checked(rows.some(r=>r.id===id));
      const next=rows.filter(r=>r.id!==id);
      if(!persist(next)&&saved.some(r=>r.id===id))throw Error('Removal was not saved. The take is still available.');
      rows=next;
    },
    async importFile(text){
      checked(bounded(text));
      return collect(await verifyYardRecording(JSON.parse(text),havok));
    },
  };
}
