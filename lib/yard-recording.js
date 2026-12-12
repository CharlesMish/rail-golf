// Exchange's v4 yard is the authority. Never translate ramps, gables or the
// segmented canopy into Worldcraft boxes or reinterpret a historical Keep.
import {HavokPlugin,NullEngine,Scene,TransformNode,Vector3} from '@babylonjs/core';
import {OPEN_YARD} from './open-yard.js';
import {EXCHANGE_GROUND,EXCHANGE_RAMP_SOLIDS,EXCHANGE_RAMP_LAYOUT} from './places-architecture.js';
import {RAIL_RULES} from './rail-golf-v02.js';
import {createSpatialSession,spatialLaunch,spatialSetup} from './spatial-lab-session.js';
import {createYardRecorder,LONG_OPENING,MAP_ID} from './yard-pitch.js';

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
  if(!ok)throw Error('Incomplete or incompatible Exchange recording. Your saved takes are unchanged.');
}

// Cheap rejection pass before any solver work. Reading the shelf alone cannot
// authorize playback. For imported/reloaded data, only verifyYardRecording can.
function inspect(r){
  checked(exact(r,'build,contacts,elapsed,format,geometry,gravity,hz,id,launch,layout,mass,path,pitchMap,radius,reason,setup,strikes,version'));
  checked(Object.entries(authority).every(([k,v])=>same(r[k],v)));
  const {setup,launch,path,contacts,elapsed,strikes}=r;
  checked(typeof r.build==='string'&&/^[a-zA-Z0-9._-]{1,80}$/.test(r.build));
  checked(exact(setup,'carriageMode,charge,elevation,railIndex,yaw')&&
    Number.isInteger(setup.railIndex)&&[setup.yaw,setup.elevation,setup.charge].every(Number.isFinite)&&
    same(setup,spatialSetup(OPEN_YARD,setup))&&r.id===setupId(setup));
  checked(exact(launch,'aim,muzzle,rail,station,velocity')&&vector(launch.velocity)&&
    same(launch,{...spatialLaunch(OPEN_YARD,setup),velocity:launch.velocity}));
  checked(Array.isArray(path)&&path.length>=2&&path.length<=7201&&
    same(path[0],{t:0,...launch.muzzle})&&path.at(-1)?.t===elapsed);
  let clock=0;
  for(const p of path){
    checked(exact(p,'t,x,y,z')&&finite(p)&&p.t===clock);
    clock+=1/120;
  }
  checked(Array.isArray(contacts)&&contacts.length>0&&contacts.length<=YARD_LIMITS.contacts&&
    Array.isArray(strikes)&&strikes.length>0&&strikes.length<=96);
  const notes=createYardRecorder(setup);
  let prior=-1;
  for(const c of contacts){
    checked(exact(c,'incoming,normal,outgoing,piece,point,time')&&pieces.has(c.piece)&&
      vector(c.point)&&vector(c.incoming)&&vector(c.outgoing)&&vector(c.normal)&&
      Math.hypot(c.normal.x,c.normal.y,c.normal.z)>0&&Number.isFinite(c.time)&&
      c.time>=prior&&c.time<elapsed&&path[Math.round(c.time*120)]?.t===c.time);
    prior=c.time;
    notes.beforeStep(c.incoming);
    notes.contact('exchange-'+c.piece,c.time,c);
  }
  checked(same(notes.finish(elapsed,r.reason)?.strikes,strikes));
  checked(bounded(JSON.stringify(r)));
  return freezeTree(r);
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

// An explicit example or restore runs a fresh, silent, bounded solver with
// the authored solids. No extra canvas, audio context or scene in the game.
let modulePromise;
async function solve(setup,provided){
  const havok=provided??await (modulePromise??=import('@babylonjs/havok')
    .then(({default:init})=>init()).catch(error=>{modulePromise=null;throw error;}));
  const engine=new NullEngine({renderWidth:64,renderHeight:64,textureSize:64,deterministicLockstep:false,lockstepMaxSteps:4});
  const scene=new Scene(engine);
  let world,session,result;
  try{
    scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));
    const physics=scene.getPhysicsEngine();
    physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
    const root=new TransformNode('yard-evidence',scene);
    world=recordExchange([scene,root,{}, {addShadowCaster(){},removeShadowCaster(){}}],
      {end:(_,recording)=>{result=recording;}});
    session=createSpatialSession(scene,world,OPEN_YARD);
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

export const exampleYardRecording=havok=>solve(LONG_OPENING,havok);
export async function verifyYardRecording(input,havok){
  if(verified.has(input))return input;
  const r=inspect(structuredClone(input));
  const reference=await solve(r.setup,havok);
  // The producing build is provenance, not a requirement to use that build.
  // Compare the entire actual path and contact history, not a checksum alone.
  if(!same(r,{...reference,build:r.build}))
    throw Error('This recording differs from the measured Exchange flight. Playback was refused.');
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
      const parsed=shelf.entries.map(inspect);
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
    checked(verified.has(r));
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
