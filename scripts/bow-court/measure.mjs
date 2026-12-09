// Bow Court measurement. Real Havok at 120 Hz through the unchanged SpatialLab
// session (architectureHarness), the same path /lab/receiving-arc measured.
// node scripts/bow-court/measure.mjs [--output docs/experiments/bow-court/evidence.json]
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../playgrounds/architecture-harness.mjs';
import {BOW_COURT_CONFIGS,BOW_COURT_LAYOUTS,BOW_COURT_FORMAT,BOW_COURT_VERSION} from '../../lib/bow-court.js';
import {beats,relationship,AUDIBLE} from '../playable-instruments/survey.mjs';

const layouts=Object.keys(BOW_COURT_LAYOUTS);
const series=(a,b,s)=>{const out=[];for(let i=0;i<=Math.round((b-a)/s);i++)out.push(Math.round((a+i*s)*1000)/1000);return out;};
export const BOW_GRID=Object.freeze({railIndex:[0,1,2],yaw:series(-30,30,2),elevation:series(6,42,3),charge:series(.35,.85,.05)});
// Ordinary SpatialLab detents: half a degree of aim and one percent of power.
// A rail is four metres and is not treated as a neighbour (see the receiving-arc report).
export const BOW_PROBES=Object.freeze([
 {id:'bow-answer',kind:'family',family:'The receiving-bow opening: bow, then the near east plate.',setup:{railIndex:1,yaw:4,elevation:16,charge:.55}},
 {id:'bow-answer-west',kind:'family',family:'Its mirror on the west plate.',setup:{railIndex:1,yaw:-4,elevation:16,charge:.55}},
 {id:'wider-east',kind:'family',family:'Four degrees wider: an outer facet sends the answer past the plate to the east wall.',setup:{railIndex:1,yaw:8,elevation:16,charge:.6}},
 {id:'wider-west',kind:'family',family:'Its mirror on the west wall.',setup:{railIndex:1,yaw:-8,elevation:16,charge:.6}},
 {id:'wall-then-plate',kind:'family',family:'Between the two: the east wall answers and hands the ball on to the east plate.',setup:{railIndex:1,yaw:6.5,elevation:16.5,charge:.62}},
 {id:'crown',kind:'family',family:'Straight at the crown: the curve adds nothing there.',setup:{railIndex:1,yaw:0,elevation:18,charge:.55}},
 {id:'high',kind:'negative',family:'Too high over the bow: silence.',setup:{railIndex:1,yaw:0,elevation:40,charge:.8}},
 {id:'low',kind:'negative',family:'Too low and soft: dark ground before the bow.',setup:{railIndex:1,yaw:0,elevation:8,charge:.3}},
]);

export function bowShot(harness,setup){
 const result=harness.shoot(setup,{fullPath:false});
 const impacts=structuredClone(harness.world.resonance().impacts);
 const notes=impacts.map(n=>({piece:n.piece,note:n.note,time:+n.time.toFixed(3),gain:+n.gain.toFixed(3)}));
 const bow=result.impacts.find(c=>c.body==='worldcraft-object-bend');
 return {setup,notes,rel:relationship(beats(notes)),reason:result.record.reason,elapsed:+result.record.elapsed.toFixed(3),
  bowNormalX:bow?+bow.normal[0].toFixed(3):null};
}
export function neighbours(setup){
 const rows=[];
 for(const [control,delta] of [['yaw',.5],['elevation',.5],['charge',.01]])for(const sign of [-1,1])rows.push({control,delta:sign*delta,setup:{...setup,[control]:+(setup[control]+sign*delta).toFixed(3)}});
 return rows;
}
function summarize(rows){
 const n=rows.length,fam=new Map(),reach={};
 let audible=0,rel=0,ret=0;
 for(const r of rows){
  const seq=r.rel==='(silent)'?[]:r.rel.split(' > ');
  if(seq.length)audible++;if(seq.length>=2)rel++;if(seq.some((p,i)=>seq.indexOf(p)<i))ret++;
  for(const p of new Set(seq.flatMap(s=>s.split('+'))))reach[p]=(reach[p]??0)+1;
  fam.set(r.rel,(fam.get(r.rel)??0)+1);
 }
 const families=[...fam.entries()].sort((a,b)=>b[1]-a[1]).map(([rel,count])=>({rel,count,share:+(count/n).toFixed(4)}));
 return {shots:n,audibleShare:+(audible/n).toFixed(4),relationshipShare:+(rel/n).toFixed(4),returnShare:+(ret/n).toFixed(4),
  findableRelationships:families.filter(f=>f.rel.includes(' > ')&&f.share>=.0025).length,
  pieceReach:Object.fromEntries(Object.entries(reach).map(([k,v])=>[k,+(v/n).toFixed(4)])),families:families.slice(0,30)};
}
// Which receiver follows the first bow strike, by the struck facet's sideways normal.
function facetMap(rows){
 const bins=new Map();
 for(const r of rows){
  if(r.bowNormalX===null)continue;const seq=r.rel.split(' > ');if(seq[0]!=='bend')continue;
  const bin=Math.round(r.bowNormalX*10)/10,next=seq[1]??'(nothing)',row=bins.get(bin)??{};
  row[next]=(row[next]??0)+1;bins.set(bin,row);
 }
 return [...bins.entries()].sort((a,b)=>a[0]-b[0]).map(([normalX,next])=>({normalX,next}));
}
export async function measure({grid=BOW_GRID,probes=BOW_PROBES}={}){
 const out={format:'rail-golf-bow-court-evidence',version:1,contract:`${BOW_COURT_FORMAT}-v${BOW_COURT_VERSION}`,layouts:{}};
 for(const layout of layouts){
  const harness=architectureHarness(BOW_COURT_CONFIGS[layout]);
  try{
   const bow=harness.world.meshes.find(m=>m.name==='worldcraft-object-bend').physicsBody;
   const identity={shape:bow.shape.type===PhysicsShapeType.CONVEX_HULL?'convex-hull':'other',restitution:bow.shape.material.restitution,friction:bow.shape.material.friction};
   const rows=[];
   for(const railIndex of grid.railIndex)for(const yaw of grid.yaw)for(const elevation of grid.elevation)for(const charge of grid.charge)rows.push(bowShot(harness,{railIndex,yaw,elevation,charge}));
   const cases=probes.map(p=>{const central=bowShot(harness,p.setup);const ns=neighbours(p.setup).map(n=>({control:n.control,delta:n.delta,...bowShot(harness,n.setup)}));return {...p,central,neighbours:ns,keep:ns.filter(n=>n.rel===central.rel).length};});
   const before=harness.resources();
   out.layouts[layout]={pieces:BOW_COURT_LAYOUTS[layout].map(p=>({...p})),bow:identity,survey:summarize(rows),facets:facetMap(rows),cases,resources:before};
  }finally{harness.dispose();}
 }
 return out;
}
async function main(){
 const args=process.argv.slice(2),output=args[0]==='--output'?args[1]:null;
 const started=performance.now(),report=await measure();
 let sha='unknown';try{sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{}
 const hash=async f=>createHash('sha256').update(await readFile(new URL('../../'+f,import.meta.url),'utf8')).digest('hex');
 report.sourceSha=sha;report.sourceFiles={};for(const f of ['lib/bow-court.js','lib/receiving-arc.js','lib/spatial-lab-session.js','lib/worldcraft-resonance.js','scripts/bow-court/measure.mjs'])report.sourceFiles[f]=await hash(f);
 report.authority={physics:'Actual Havok, Babylon NullEngine, 120 Hz, unchanged SpatialLab session',audible:`voiced gain >= ${AUDIBLE}`,listening:'none; no audio device'};
 report.cpuSeconds=+((performance.now()-started)/1000).toFixed(1);
 const text=JSON.stringify(report)+'\n';
 if(output)await writeFile(output,text);
 for(const [k,v] of Object.entries(report.layouts)){const {families,...s}=v.survey;console.log(k,JSON.stringify(s));console.log('  top',families.filter(f=>f.rel!=='(silent)').slice(0,12).map(f=>`${f.rel}:${f.count}`).join(' | '));for(const c of v.cases)console.log('  ',c.id,c.central.rel,`${c.keep}/6`,c.central.notes.filter(n=>n.gain>=AUDIBLE).map(n=>`${n.note}@${n.time}(${n.gain})`).join(' '));console.log('  facets',JSON.stringify(v.facets));}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e);process.exitCode=1;});
