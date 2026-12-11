// Exchange Yard as a place to play: the canopy yard (v3) against the loading-ramp
// candidate (v4). Actual Havok at 120 Hz through the unchanged SpatialLab session.
// Nothing here predicts a flight or writes a coefficient.
//
//   node scripts/exchange-yard/play-measure.mjs [--output docs/experiments/exchange-yard/evidence.json] [--quick]
//
// Sampled setups are diagnostics. They are not how often a person finds a line,
// and the layout was not tuned to maximise any count below.
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {architectureHarness} from '../playgrounds/architecture-harness.mjs';
import {EXCHANGE_CASES} from '../places/architecture-measure.mjs';
import {FREIGHT_CASES} from '../refinement/spatial-cases.mjs';
import {FORM_CASES} from '../forms/architecture-measure.mjs';
import * as yard from '../../lib/places-architecture.js';
import {EXCHANGE_RAMP_INTENTIONS,matchIntentions,intentionContacts} from '../../lib/exchange-yard-intentions.js';

const series=(a,b,s)=>{const out=[];for(let i=0;i<=Math.round((b-a)/s);i++)out.push(Math.round((a+i*s)*1000)/1000);return out;};
export const REGION={'viaduct-deck':'crossing','west-abutment':'crossing','east-abutment':'crossing','west-pier':'crossing','east-pier':'crossing','west-parapet':'crossing','east-parapet':'crossing',
 'west-loading-gallery':'gallery','west-store':'gallery','west-store-roof':'gallery','station-hall':'hall','station-roof':'hall roof','station-platform':'platform',
 'freight-dock':'dock','loading-crate':'dock','loading-ramp':'ramp','far-retaining-wall':'far wall','west-retaining-wall':'side walls','east-retaining-wall':'side walls',
 'signal-house':'signal house','signal-roof':'signal house','maintenance-canopy':'canopy'};
export const region=name=>REGION[name]??(name.startsWith('maintenance-pier')?'canopy piers':name);
export const LAYOUTS=Object.freeze({canopy:yard.PLACES_ARCHITECTURE_FORMS,ramp:yard.PLACES_ARCHITECTURE_RAMP});
// The same broad sweep for every layout and station: centre rail, every 5 degrees of aim, 5 % power steps.
export const BROAD=Object.freeze({railIndex:[1],yaw:series(-70,70,5),elevation:series(5,85,5),charge:series(.15,1,.05)});
// Low drives from Forecourt, the band that passes under the crossing.
export const UNDER=Object.freeze({railIndex:[0,1,2],yaw:series(-12,12,3),elevation:series(6,28,2),charge:series(.4,1,.03)});

/** One committed shot reduced to what the player would describe. */
export function yardShot(harness,setup){
 const result=harness.shoot(setup),names=intentionContacts(result.record),solids=names.filter((n,i)=>names[i-1]!==n);
 const regions=solids.map(region).filter((r,i,a)=>a[i-1]!==r);
 return {setup,solids,regions,reason:result.record.reason,elapsed:+result.record.elapsed.toFixed(3),position:result.record.position.map(v=>+v.toFixed(2)),
  intentions:matchIntentions(EXCHANGE_RAMP_INTENTIONS,result.record)};
}
export function sweep(config,station,grid){
 const h=architectureHarness(config),rows=[];
 try{for(const railIndex of grid.railIndex)for(const yaw of grid.yaw)for(const elevation of grid.elevation)for(const charge of grid.charge)rows.push(yardShot(h,{railIndex,yaw,elevation,charge,carriageMode:station}));}
 finally{h.dispose();}
 return rows;
}
export function summarize(rows){
 const n=rows.length,count=f=>rows.filter(f).length,share=f=>+(count(f)/n).toFixed(4);
 const touched=rows.filter(r=>r.regions.length),durations=touched.map(r=>r.elapsed).sort((a,b)=>a-b);
 // After the first region a line meets: does another region take it on, and which?
 const first={};
 for(const r of touched){const f=first[r.regions[0]]??={shots:0,handsOn:0,leavesYard:0,next:{}};f.shots++;if(r.regions.length>1){f.handsOn++;f.next[r.regions[1]]=(f.next[r.regions[1]]??0)+1;}if(r.reason==='out-of-bounds')f.leavesYard++;}
 const handOff=Object.fromEntries(Object.entries(first).sort((a,b)=>b[1].shots-a[1].shots).map(([k,v])=>[k,{shots:v.shots,handsOn:+(v.handsOn/v.shots).toFixed(3),leavesYard:+(v.leavesYard/v.shots).toFixed(3),next:Object.fromEntries(Object.entries(v.next).sort((a,b)=>b[1]-a[1]).slice(0,5))}]));
 const journeys={};for(const r of rows)if(r.regions.length>1){const k=r.regions.join(' > ');journeys[k]=(journeys[k]??0)+1;}
 const list=Object.entries(journeys).sort((a,b)=>b[1]-a[1]);
 return {shots:n,touchesArchitecture:share(r=>r.regions.length>0),twoOrMoreRegions:share(r=>new Set(r.regions).size>=2),threeOrMoreRegions:share(r=>new Set(r.regions).size>=3),
  handsOnAfterFirstContact:+(touched.filter(r=>r.regions.length>1).length/Math.max(1,touched.length)).toFixed(4),
  leavesYard:share(r=>r.reason==='out-of-bounds'),settled:count(r=>r.reason==='settled'),over15Seconds:count(r=>r.elapsed>15),
  medianSecondsWhenTouching:durations[durations.length>>1]??0,p95Seconds:durations[Math.floor(durations.length*.95)]??0,longestSeconds:durations.at(-1)??0,
  intentions:Object.fromEntries(EXCHANGE_RAMP_INTENTIONS.map(i=>[i.id,count(r=>r.intentions.includes(i.id))])),
  distinctRegionJourneys:list.length,journeysAtQuarterPercent:list.filter(([,v])=>v/n>=.0025).length,topJourneys:list.slice(0,16).map(([journey,shots])=>({journey,shots})),handOff};
}
// Ordinary neighbours: half a degree of aim, one percent of power. A rail is four metres and is reported separately.
export function neighbours(setup){
 const out=[];for(const [k,d] of [['yaw',.5],['elevation',.5],['charge',.01]])for(const sign of [-1,1]){const s={...setup,[k]:Math.round((setup[k]+sign*d)*1000)/1000};if(s.charge<=1&&s.charge>=0&&s.elevation>=5&&s.elevation<=85&&Math.abs(s.yaw)<=70)out.push({control:k,delta:sign*d,setup:s});}
 return out;
}
const shot=(carriageMode,railIndex,yaw,elevation,charge)=>({carriageMode,railIndex,yaw,elevation,charge});
// One measured example per intention, plus unsuccessful cases. Recipes live in the
// numerical appendix, not in the owner guide.
export const RAMP_CASES=Object.freeze({
 'opening':{intention:'ring-the-wall',setup:shot('forecourt',1,0,12,.8)},
 'ramp-first':{intention:'ramp-first',setup:shot('forecourt',1,0,20,.6)},
 'bring-one-home':{intention:'bring-one-home',setup:shot('forecourt',1,-.5,15,.74)},
 'canopy-send':{intention:'canopy-send',setup:shot('forecourt',1,45,20,.55)},
 'roof-to-roof':{intention:'roof-to-roof',setup:shot('forecourt',1,47,15,.7)},
 'roof-to-roof-freight':{intention:'roof-to-roof',setup:shot('freight',1,-40,35,.4)},
 'grand-tour':{intention:'grand-tour',setup:shot('forecourt',0,6,12.5,.74)},
 'freight-ramp':{intention:'ramp-first',setup:shot('freight',1,-20,75,.27)},
 'miss-short':{intention:null,setup:shot('forecourt',1,0,10,.5)},
 'miss-wide-low':{intention:null,setup:shot('forecourt',1,12,6,.82)},
 'miss-over-everything':{intention:null,setup:shot('forecourt',1,0,45,.95)},
});
// How wide is an intention near its example? Every half-degree of aim within 3 degrees
// and every percent of power within 5 % (1,859 setups when unclipped), same rail.
export function localWindow(harness,setup,intention){
 let total=0,keeps=0;
 for(const dy of series(-3,3,.5))for(const de of series(-3,3,.5))for(const dc of series(-.05,.05,.01)){
  const s={...setup,yaw:Math.round((setup.yaw+dy)*1000)/1000,elevation:Math.round((setup.elevation+de)*1000)/1000,charge:Math.round((setup.charge+dc)*1000)/1000};
  if(s.elevation<5||s.elevation>85||s.charge>1||s.charge<0||Math.abs(s.yaw)>70)continue;
  total++;if(yardShot(harness,s).intentions.includes(intention))keeps++;
 }
 return {setups:total,share:+(keeps/total).toFixed(4)};
}
export function cases(config,{local=false}={}){
 const h=architectureHarness(config),out={};
 try{for(const [id,{intention,setup}] of Object.entries(RAMP_CASES)){
  const central=yardShot(h,setup),ok=r=>intention?r.intentions.includes(intention):r.intentions.length===0;
  const near=neighbours(setup).map(n=>{const r=yardShot(h,n.setup);return {control:n.control,delta:n.delta,solids:r.solids,intentions:r.intentions,keeps:ok(r)};});
  const rails=[0,1,2].filter(i=>i!==setup.railIndex).map(railIndex=>{const r=yardShot(h,{...setup,railIndex});return {railIndex,solids:r.solids,intentions:r.intentions,keeps:ok(r)};});
  out[id]={intention,central,holds:ok(central),neighboursKeeping:near.filter(n=>n.keeps).length,neighbours:near,otherRails:rails,...(intention&&local?{localWindow:localWindow(h,setup,intention)}:{})};
 }}finally{h.dispose();}
 return out;
}
// Earlier named lines: are they physically identical in the candidate?
export function history(){
 const named={...Object.fromEntries(Object.entries(EXCHANGE_CASES).filter(([,s])=>s.carriageMode==='forecourt').map(([k,s])=>['v1 '+k,s])),
  ...Object.fromEntries(Object.entries(FREIGHT_CASES).map(([k,s])=>['v2 freight '+k,s])),...Object.fromEntries(Object.entries(FORM_CASES).map(([k,s])=>['v3 '+k,s]))};
 const before=architectureHarness(LAYOUTS.canopy),after=architectureHarness(LAYOUTS.ramp),rows=[];
 const physical=r=>JSON.stringify([r.record.reason,r.record.elapsed,r.record.position,r.record.contacts,r.path,r.impacts]);
 try{for(const [id,setup] of Object.entries(named)){const a=before.shoot(setup),b=after.shoot(setup),na=intentionContacts(a.record),nb=intentionContacts(b.record);
  rows.push({id,setup,identical:physical(a)===physical(b),canopy:{solids:na,seconds:+a.record.elapsed.toFixed(3),reason:a.record.reason},ramp:{solids:nb,seconds:+b.record.elapsed.toFixed(3),reason:b.record.reason}});}}
 finally{before.dispose();after.dispose();}
 return rows;
}
export function resources(config,cycles=5){
 const out=[];for(let i=0;i<cycles;i++){const h=architectureHarness(config),ready=h.resources();h.shoot(RAMP_CASES.opening.setup);h.session.action('retry');h.shoot(RAMP_CASES['grand-tour'].setup);const after=h.resources();const left=h.disposeWorld();h.scene.dispose();h.engine.dispose();out.push({ready,afterTwoShots:after,afterDispose:left});}
 const stable=out.every(c=>JSON.stringify(c.ready)===JSON.stringify(out[0].ready));
 return {cycles,stable,ready:out[0].ready,afterDispose:out[0].afterDispose,diagnostics:(()=>{const h=architectureHarness(config),d=h.world.diagnostics();h.dispose();return d;})()};
}
// Alternatives that were measured and not chosen. Built from the same code-owned
// forms for comparison only; none is registered as a playable layout.
const wedge=(id,x,z,w,h,d)=>Object.freeze({id,region:'freight',x,y:0,z,w,h,d,shape:'wedge',rise:'+z'});
const alternative=(name,addition)=>{const solids=Object.freeze([...yard.EXCHANGE_FORMS_SOLIDS,...addition]),layout='exchange-yard-alternative-'+name;
 return {...yard.PLACES_ARCHITECTURE_FORMS,id:layout,playground:{layout,validateEnvironment:()=>true},buildWorld:(...args)=>yard.buildExchangeYard(...args,{solids,stations:yard.EXCHANGE_REFINED_STATIONS,layout,details:false})};};
export const ALTERNATIVES=Object.freeze({
 'ramp 10 m (19 degrees)':alternative('ramp-10',[wedge('loading-ramp',-2,58.5,15,3.5,10)]),
 'ramp 18 m (11 degrees)':alternative('ramp-18',[wedge('loading-ramp',-2,54.5,15,3.5,18)]),
 'ramp 22 m, to the viaduct':alternative('ramp-22',[wedge('loading-ramp',-2,52.5,15,3.5,22)]),
 'lean-to at the far wall foot':alternative('lean-to',[Object.freeze({...wedge('lean-to',-4,83.25,66,8,5.5),region:'wall'})]),
});
export function alternatives(){
 const out={};
 for(const [name,config] of Object.entries(ALTERNATIVES)){
  const pick=s=>({touchesArchitecture:s.touchesArchitecture,handsOnAfterFirstContact:s.handsOnAfterFirstContact,threeOrMoreRegions:s.threeOrMoreRegions,over15Seconds:s.over15Seconds,settled:s.settled,medianSecondsWhenTouching:s.medianSecondsWhenTouching,ringTheWall:s.intentions['ring-the-wall'],bringOneHome:s.intentions['bring-one-home']});
  out[name]={forecourtBroad:pick(summarize(sweep(config,'forecourt',BROAD))),under:pick(summarize(sweep(config,'forecourt',UNDER)))};
 }
 return out;
}
export async function measure({quick=false}={}){
 const broad=quick?{...BROAD,yaw:series(-70,70,10),elevation:series(5,85,10),charge:series(.2,1,.1)}:BROAD,under=quick?{...UNDER,railIndex:[1],charge:series(.4,1,.06)}:UNDER;
 const report={format:'rail-golf-exchange-yard-play-evidence',version:1,layouts:{canopy:yard.EXCHANGE_FORMS_LAYOUT,ramp:yard.EXCHANGE_RAMP_LAYOUT},
  addition:yard.EXCHANGE_RAMP_ADDITION.map(s=>({...s})),grids:{broad,under},broad:{},under:{}};
 for(const [name,config] of Object.entries(LAYOUTS)){
  report.broad[name]={};for(const station of ['forecourt','freight'])report.broad[name][station]=summarize(sweep(config,station,broad));
  report.under[name]=summarize(sweep(config,'forecourt',under));
 }
 report.cases=cases(LAYOUTS.ramp,{local:!quick});report.history=history();
 if(!quick)report.alternatives=alternatives();
 report.resources={canopy:resources(LAYOUTS.canopy),ramp:resources(LAYOUTS.ramp)};
 return report;
}
async function main(){
 const args=process.argv.slice(2),output=args.includes('--output')?args[args.indexOf('--output')+1]:null,started=performance.now();
 const report=await measure({quick:args.includes('--quick')});
 let sha='unknown';try{sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{}
 report.sourceSha=sha;report.sourceFiles={};
 for(const f of ['lib/places-architecture.js','lib/architectural-forms.js','lib/exchange-yard-intentions.js','lib/spatial-lab-session.js','scripts/exchange-yard/play-measure.mjs'])report.sourceFiles[f]=createHash('sha256').update(await readFile(new URL('../../'+f,import.meta.url))).digest('hex');
 report.authority='Actual Havok, Babylon NullEngine, 120 Hz, unchanged SpatialLab session and first-ground rule. No rendering, audio or listening.';
 report.cpuSeconds=+((performance.now()-started)/1000).toFixed(1);
 if(output)await writeFile(output,JSON.stringify(report)+'\n');
 for(const name of Object.keys(LAYOUTS)){for(const station of ['forecourt','freight']){const s=report.broad[name][station];console.log(`${name} ${station}: touches ${s.touchesArchitecture} hands on ${s.handsOnAfterFirstContact} 2+ regions ${s.twoOrMoreRegions} 3+ ${s.threeOrMoreRegions} leaves ${s.leavesYard} >15s ${s.over15Seconds} settled ${s.settled} journeys>=.25% ${s.journeysAtQuarterPercent} intentions ${JSON.stringify(s.intentions)}`);}
  const u=report.under[name];console.log(`${name} under band: touches ${u.touchesArchitecture} hands on ${u.handsOnAfterFirstContact} 3+ ${u.threeOrMoreRegions} >15s ${u.over15Seconds}`);}
 for(const [id,c] of Object.entries(report.cases))console.log(`case ${id}: ${c.holds?'holds':'FAILS'} ${c.neighboursKeeping}/${c.neighbours.length} window ${c.localWindow?.share??'-'} | ${c.central.solids.join(' > ')||'(street)'} | ${c.central.elapsed}s | rails ${c.otherRails.map(r=>r.keeps?'keeps':'changes').join('/')}`);
 for(const [name,a] of Object.entries(report.alternatives??{}))console.log('alternative',name,JSON.stringify(a));
 console.log('history identical',report.history.filter(r=>r.identical).length,'of',report.history.length,'| changed:',report.history.filter(r=>!r.identical).map(r=>r.id).join(', '));
 console.log('resources',JSON.stringify(report.resources.ramp.ready),'stable',report.resources.ramp.stable,'after dispose',JSON.stringify(report.resources.ramp.afterDispose));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e);process.exitCode=1;});
