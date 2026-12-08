// Broad-grid playability survey. Real Havok at 120 Hz through the same runtime,
// step loop and voiced-gain interpretation as scripts/instrument-foundry/validate.mjs.
// Nothing here predicts a flight or writes a physics coefficient.
//
// The validator answers "does a known setup replay?" (centre + eight neighbours).
// This survey answers a different question: across an ordinary sweep of the
// controls a player actually moves, how much of the space sounds, how many
// different physical relationships exist, how large each one's basin is, and
// whether a one-detent change of a surveyed cell usually keeps its first note.
// Grid counts are sampled setups, not a probability that a person finds a phrase.
//
// Usage:
//   node scripts/playable-instruments/survey.mjs instrument.json [--grid broad|fine|tiny] [--output out.json] [--shard i/n]
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import Havok from '@babylonjs/havok';
import {Logger,NullEngine,Scene,HavokPlugin,Vector3} from '@babylonjs/core';
import {importInstrument,instrumentWorld,validateInstrument} from '../../lib/instrument-foundry.js';
import {validateWorldcraftShot} from '../../lib/worldcraft-model.js';
import {counterlineVoicedImpact} from '../../lib/counterline-recording.js';
import {createWorldcraftRuntime} from '../../lib/worldcraft-runtime.js';
import {RAIL_RULES} from '../../lib/rail-golf-v02.js';

export const AUDIBLE=0.05;      // voiced gain at which a note is plainly part of the phrase
export const BEAT_WINDOW=0.08;  // onsets closer than this are heard as one attack (seam hits)
const series=(from,to,step)=>{const out=[];const n=Math.round((to-from)/step);for(let i=0;i<=n;i++)out.push(Math.round((from+i*step)*1000)/1000);return out;};
export const GRIDS={
 // What a player sweeps while exploring: every rail stop worth standing on, a wide yaw fan,
 // the full useful elevation range, and power in five-percent steps.
 broad:{originX:series(-10,10,5),yaw:series(-45,45,2.5),elevation:series(10,80,5),charge:series(.2,1,.05)},
 // Fine detents around the authored opening, for local learnability.
 fine:null,
 // Coarse design-search sweep: same span, fewer cells. Only for comparing candidate layouts.
 search:{originX:[-6,0,6],yaw:series(-45,45,7.5),elevation:series(10,77.5,7.5),charge:series(.2,.8,.075)},
 // Quicker design-iteration sweep with the same yaw/elevation/power span.
 medium:{originX:[-8,0,8],yaw:series(-45,45,5),elevation:series(10,80,5),charge:series(.2,1,.05)},
 tiny:{originX:[0],yaw:series(-20,20,5),elevation:series(20,70,10),charge:series(.3,.8,.1)},
};

export async function loadHavok(){
 return Havok({wasmBinary:await readFile(new URL('../../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm',import.meta.url))});
}

export function createShooter(definition,havok){
 const value=validateInstrument(definition),entry=instrumentWorld(value);
 Logger.LogLevels=0;
 const engine=new NullEngine(),scene=new Scene(engine);
 scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));scene.physicsEnabled=false;
 const physics=scene.getPhysicsEngine();physics.setTimeStep(1/120);physics.setSubTimeStep(1000/120);
 const runtime=createWorldcraftRuntime(scene,{world:entry.world,build:'survey'});runtime.setDynamics(entry.profile.dynamics);
 const fire=input=>{
  let setup;try{setup=validateWorldcraftShot(entry.world,{railIndex:1,...input});}catch(error){return {rejected:String(error.message??error)};}
  if(runtime.mode!=='build')runtime.setMode('build');runtime.setMode('play');
  if(!runtime.launch(setup))return {rejected:runtime.error||'launch refused'};
  for(let i=0;i<7300&&!runtime.flight.ended;i++){runtime.beforeStep();physics._step(1/120);runtime.afterStep();}
  const last=runtime.last;
  const notes=last.resonance.impacts.map(n=>{const v=counterlineVoicedImpact(n,entry.profile,n.normalSpeed);return {piece:n.piece,note:v.note,time:Math.round(n.time*1000)/1000,gain:Math.round(v.gain*1000)/1000,y:n.point?Math.round(n.point.y*100)/100:null};});
  runtime.clearShot();runtime.setMode('build');
  return {setup,notes,terminal:last.terminal.reason,elapsed:Math.round(last.terminal.elapsed*1000)/1000,end:last.terminal.position??null};
 };
 const dispose=()=>{runtime.dispose();scene.dispose();engine.dispose();};
 return {entry,fire,dispose};
}

/** Audible beats: voiced notes at or above AUDIBLE, onsets within BEAT_WINDOW merged. */
export function beats(notes){
 const loud=notes.filter(n=>n.gain>=AUDIBLE).sort((a,b)=>a.time-b.time),out=[];
 for(const n of loud){const prev=out.at(-1);if(prev&&n.time-prev.time<BEAT_WINDOW){prev.pieces.push(n.piece);prev.notes.push(n.note);prev.gain=Math.max(prev.gain,n.gain);}else out.push({time:n.time,pieces:[n.piece],notes:[n.note],gain:n.gain});}
 return out;
}
/** A relationship is the ordered list of pieces heard, collapsing immediate same-piece repeats. */
export function relationship(b){
 const seq=[];for(const beat of b){const key=[...new Set(beat.pieces)].sort().join('+');if(seq.at(-1)!==key)seq.push(key);}
 return seq.join(' > ')||'(silent)';
}

// Can a player deliberately reach one particular note? firstShare: the piece is the
// first audible beat. anyShare: it sounds anywhere. Gains are its audible strikes'
// 10th / 50th / 90th percentiles, so dynamic range is visible as well as reach.
export function noteAccess(rows,pieces){
 const q=(xs,f)=>xs.length?+xs.slice().sort((a,b)=>a-b)[Math.min(xs.length-1,Math.floor(f*xs.length))].toFixed(3):null;
 return Object.fromEntries(pieces.map(piece=>{
  let first=0,any=0;const gains=[];
  for(const r of rows){const b=beats(r.notes);if(b[0]?.pieces.includes(piece))first++;if(b.some(x=>x.pieces.includes(piece)))any++;for(const n of r.notes)if(n.piece===piece&&n.gain>=AUDIBLE)gains.push(n.gain);}
  return [piece,{firstShare:+(first/rows.length).toFixed(4),anyShare:+(any/rows.length).toFixed(4),gain:[q(gains,.1),q(gains,.5),q(gains,.9)]}];
 }));
}
// One-step neighbour pairs where at least one shot sounds: same phrase, a different
// sounding phrase (a meaningful change), or a change to silence.
export function contrast(rows,byKey,key){
 const axes=['originX','yaw','elevation','charge'],vals={};for(const a of axes)vals[a]=[...new Set(rows.map(r=>r.setup[a]))].sort((x,y)=>x-y);
 let same=0,different=0,silence=0;
 for(const r of rows)for(const a of axes){const i=vals[a].indexOf(r.setup[a]);if(i+1>=vals[a].length)continue;const n=byKey.get(key({setup:{...r.setup,[a]:vals[a][i+1]}}));if(!n)continue;
  const sr=r.rel!=='(silent)',sn=n.rel!=='(silent)';if(!sr&&!sn)continue;if(r.rel===n.rel)same++;else if(sr&&sn)different++;else silence++;}
 const t=Math.max(1,same+different+silence);
 return {same:+(same/t).toFixed(4),differentSounding:+(different/t).toFixed(4),toSilence:+(silence/t).toFixed(4),pairs:same+different+silence};
}
export function summarize(rows,entry){
 const pieces=entry.world.objects.map(o=>o.id);
 const ok=rows.filter(r=>!r.rejected);
 const key=r=>`${r.setup.originX}|${r.setup.yaw}|${r.setup.elevation}|${r.setup.charge}`;
 const byKey=new Map(ok.map(r=>[key(r),r]));
 const families=new Map(),reach=Object.fromEntries(pieces.map(p=>[p,0])),firsts=new Map();
 let audible=0,multi=0,returns=0,longRepeat=0,beatsTotal=0,distinctPitch2=0;
 for(const r of ok){
  const b=beats(r.notes);r.beats=b.length;r.rel=relationship(b);
  if(b.length)audible++;
  const set=new Set(b.flatMap(x=>x.pieces));for(const p of set)if(p in reach)reach[p]++;
  const seq=r.rel==='(silent)'?[]:r.rel.split(' > ');
  if(seq.length>=2)multi++;
  if(seq.some((p,i)=>seq.indexOf(p)<i))returns++;
  if(new Set(b.flatMap(x=>x.notes)).size>=2)distinctPitch2++;
  // A dribble: four or more beats on the same piece in a row.
  let run=1,maxRun=b.length?1:0;for(let i=1;i<b.length;i++){run=b[i].pieces.join()===b[i-1].pieces.join()?run+1:1;maxRun=Math.max(maxRun,run);}if(maxRun>=4)longRepeat++;
  beatsTotal+=b.length;
  const f=families.get(r.rel)??{count:0,beats:0,examples:[]};f.count++;f.beats+=b.length;if(f.examples.length<3)f.examples.push(r.setup);families.set(r.rel,f);
  firsts.set(key(r),seq[0]??'(silent)');
 }
 // One-detent learnability on the survey grid: for each cell, do grid neighbours one
 // step away in each control keep the same relationship / the same first piece?
 const axes=['originX','yaw','elevation','charge'],steps={};
 for(const a of axes){const vals=[...new Set(ok.map(r=>r.setup[a]))].sort((x,y)=>x-y);steps[a]=vals;}
 let pairs=0,sameRel=0,soundingPairs=0,soundingSameFirst=0;
 for(const r of ok)for(const a of axes){const vals=steps[a],i=vals.indexOf(r.setup[a]);if(i<0||i+1>=vals.length)continue;const n=byKey.get(key({setup:{...r.setup,[a]:vals[i+1]}}));if(!n)continue;pairs++;if(n.rel===r.rel)sameRel++;if(r.rel!=='(silent)'||n.rel!=='(silent)'){soundingPairs++;if(firsts.get(key(n))===firsts.get(key(r)))soundingSameFirst++;}}
 const list=[...families.entries()].map(([rel,f])=>({rel,count:f.count,share:+(f.count/ok.length).toFixed(4),examples:f.examples})).sort((a,b)=>b.count-a.count);
 const relationships=list.filter(f=>f.rel.includes(' > '));
 // Relationships a player can realistically stumble into: at least 0.25 % of the sweep.
 const findable=relationships.filter(f=>f.share>=.0025);
 const pitches=new Set(ok.flatMap(r=>r.notes.filter(n=>n.gain>=AUDIBLE).map(n=>n.note)));
 return {
  instrument:entry.id,shots:ok.length,rejected:rows.length-ok.length,
  audibleShare:+(audible/ok.length).toFixed(4),
  relationshipShare:+(multi/ok.length).toFixed(4),
  distinctPitchShare:+(distinctPitch2/ok.length).toFixed(4),
  returnShare:+(returns/ok.length).toFixed(4),
  dribbleShare:+(longRepeat/ok.length).toFixed(4),
  meanBeatsWhenSounding:audible?+(beatsTotal/audible).toFixed(3):0,
  pieceReach:Object.fromEntries(Object.entries(reach).map(([p,c])=>[p,+(c/ok.length).toFixed(4)])),
  pitchesHeard:[...pitches].sort(),
  distinctRelationships:relationships.length,
  findableRelationships:findable.length,
  findable:findable.slice(0,24).map(f=>({rel:f.rel,share:f.share})),
  gridNeighbourSameRelationship:+(sameRel/pairs).toFixed(4),
  gridNeighbourSameFirstPiece:+(soundingSameFirst/Math.max(1,soundingPairs)).toFixed(4),
  noteAccess:noteAccess(ok,pieces),
  neighbourContrast:contrast(ok,byKey,key),
  meanPitchesWhenSounding:+(ok.reduce((n,r)=>n+new Set(r.notes.filter(x=>x.gain>=AUDIBLE).map(x=>x.note)).size,0)/Math.max(1,audible)).toFixed(3),
  families:list.slice(0,40),
 };
}

export async function survey(definition,grid,{shard=[0,1],havok=null}={}){
 const native=havok??await loadHavok(),shooter=createShooter(definition,native),rows=[];
 let i=0;
 try{
  for(const originX of grid.originX)for(const yaw of grid.yaw)for(const elevation of grid.elevation)for(const charge of grid.charge){
   if(i++%shard[1]!==shard[0])continue;
   const r=shooter.fire({originX,yaw,elevation,charge});
   rows.push(r.rejected?{setup:{originX,yaw,elevation,charge},rejected:r.rejected}:r);
  }
 }finally{shooter.dispose();}
 return {entry:shooter.entry,rows};
}

async function main(){
 const args=process.argv.slice(2),path=args.shift(),opt={};
 while(args.length){const k=args.shift();opt[k]=args.shift();}
 const definition=importInstrument(await readFile(path,'utf8'));
 // --grid local: the player's neighbourhood of the instrument's starting setup, or of --anchor '{"originX":..}'.
 const anchor=opt['--anchor']?JSON.parse(opt['--anchor']):instrumentWorld(definition).opening;
 const grid=opt['--grid']==='local'?localGrid(anchor):GRIDS[opt['--grid']??'broad'];
 const shard=(opt['--shard']??'0/1').split('/').map(Number);
 const t=performance.now(),{entry,rows}=await survey(definition,grid,{shard});
 if(opt['--rows']){await writeFile(opt['--rows'],JSON.stringify({instrument:entry.id,grid,shard,rows}));}
 if(shard[1]===1){const s=summarize(rows,entry);if(opt['--grid']==='local'){s.anchor=anchor;s.nearestFirst=nearestFirst(rows.filter(r=>!r.rejected),anchor,entry.world.objects.map(o=>o.id));}s.cpuSeconds=+((performance.now()-t)/1000).toFixed(1);s.grid=Object.fromEntries(Object.entries(grid).map(([k,v])=>[k,[v[0],v.at(-1),v.length]]));
  if(opt['--output'])await writeFile(opt['--output'],JSON.stringify(s,null,1));
  const head={...s};delete head.families;console.log(JSON.stringify(head));}
 else console.log(JSON.stringify({instrument:entry.id,shard,rows:rows.length,cpuSeconds:+((performance.now()-t)/1000).toFixed(1)}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e);process.exitCode=1;});

/** A player's neighbourhood: ±6° of aim, ±0.08 power and ±1 m of origin around a setup, on whole-degree and two-percent steps. */
export function localGrid(anchor){
 const around=(c,span,step,lo,hi)=>series(c-span,c+span,step).filter(v=>v>=lo&&v<=hi);
 return {originX:around(anchor.originX,1,.5,-10,10),yaw:around(anchor.yaw,6,1,-70,70),elevation:around(anchor.elevation,6,1,5,85),charge:around(anchor.charge,.08,.02,0,1)};
}
/** Fewest detent steps (Manhattan, in grid steps) from the anchor to a setup whose first audible beat is each piece. */
export function nearestFirst(rows,anchor,pieces){
 const steps=r=>Math.abs(r.setup.originX-anchor.originX)/.5+Math.abs(r.setup.yaw-anchor.yaw)+Math.abs(r.setup.elevation-anchor.elevation)+Math.abs(r.setup.charge-anchor.charge)/.02;
 return Object.fromEntries(pieces.map(piece=>{let best=null;for(const r of rows){const b=beats(r.notes);if(!b[0]?.pieces.includes(piece))continue;const d=steps(r);if(!best||d<best.steps)best={steps:Math.round(d*100)/100,setup:r.setup};}return [piece,best];}));
}
