// Arrangement-only demonstrations over immutable existing physical captures.
// No physics simulation, contact editing or synthetic trajectory is involved.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createChamberPhrase,chamberPart} from '../../lib/chamber-model.js';
import {intentPhraseAnchor,validateIntentComposition} from '../../lib/musical-intent-model.js';
import {createScoreComposition,compileScoreComposition} from '../../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../../lib/counterline-score-audio.js';
import {CHAMBER_AUDIO_LIMIT,CHAMBER_AUDIO_TAIL} from '../../lib/chamber-audio.js';
import {musicalPositionToSeconds,musicalIntervalToSeconds} from '../../lib/counterline-placement.js';

const root=new URL('../../',import.meta.url);
const read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const hash=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
const captured=source=>({line:source.line,acoustics:source.acoustics});
const display=value=>Number(value.toPrecision(15));
export const DEMO_OWNER_SHA256='05b6df5809ab7599cc68fdd09d80381d5b949b178ca9bc1e48dcfd85ec3a0463';
const grid=bpm=>({bpm,subdivision:2,snap:true,view:'beats'});
const at=(bar,beat,bpm)=>musicalPositionToSeconds({bar,beat,fraction:0},grid(bpm));
const bars=(value,bpm)=>musicalIntervalToSeconds(value,'bars',grid(bpm));
const clip=(id,sourceId,partId,start,{repeats=1,interval=0,tuningId=null,rate=1}={})=>({id,sourceId,partId,start,repeats,interval,anchor:'impact',tuningId,rate});
function summarize(score){
 const p=scoreAudioPlan(score),compiled=compileScoreComposition(score),bpm=score.grid.bpm;
 return {id:score.id,parts:score.parts.length,sources:score.sources.length,bytes:Buffer.byteLength(JSON.stringify(score)+'\n'),bpm,preRoll:p.preRoll,physicalDuration:p.physicalDuration,fullAudioDuration:p.duration,instances:p.instances.length,attacks:p.attacks,maximumOverlappingAttacks:p.overlap,sourceNodes:p.sourceNodes,
  activeParts:score.parts.map(part=>({id:part.id,name:part.name,gain:part.gain,pan:part.pan,transpose:part.transpose,flights:p.instances.filter(i=>i.part.id===part.id).map(i=>({launch:i.start-p.preRoll,landing:i.end-p.preRoll,source:i.source.id})),attacks:p.events.filter(e=>e.partId===part.id).length})),
  placements:compiled.timings.map(t=>{const c=score.clips.find(c=>c.id===t.clipId);return {clip:t.clipId,anchor:c.anchor,entranceSeconds:c.start,entranceBeats:c.start*bpm/60,repeatIntervalSeconds:c.interval,repeatIntervalBeats:c.interval*bpm/60,repeats:c.repeats,rate:c.rate,launch:t.launch,firstImpact:t.firstImpact,lastImpact:t.lastImpact,landing:t.landing,instances:t.instances};}),
  events:p.events.map(e=>({part:e.partId,instance:e.instanceId,source:e.sourceId,musicalTime:e.impact.time-p.preRoll,originalTime:e.originalTime,piece:e.impact.piece,hz:display(e.impact.hz),gain:display(e.impact.gain),rate:e.playbackRate}))};
}
function result(score){try{const p=scoreAudioPlan(score);return {admitted:true,attacks:p.attacks,maximumOverlappingAttacks:p.overlap,sourceNodes:p.sourceNodes};}catch(error){return {admitted:false,error:error.message};}}

export async function makePlacementDemonstrations(){
 const ownerPath='public/counterline-score/after-the-rain-owner-original.json',ownerBytes=await readFile(new URL(ownerPath,root));
 if(hash(ownerBytes)!==DEMO_OWNER_SHA256)throw Error('Owner original changed; demonstrations must remain separate.');
 const owner=validateIntentComposition(JSON.parse(ownerBytes)),chamber=await read('public/chamber-studio/room-for-answers.json'),repertoire=await read('public/refinement/counterline-examples.json');
 const quartet=createScoreComposition({...owner,version:2,id:'after-the-rain-four-bars-v1',name:'After the rain · four-bar placement study',grid:grid(60),clips:owner.clips.map(c=>({...c,rate:1,...({
  'returning-motif':{start:at(1,1,60),repeats:2,interval:bars(2,60)},
  'first-answer':{start:at(2,1,60)},
  'higher-answer':{start:at(4,1,60)},
  'opening-and-close':{start:at(1,1,60),repeats:2,interval:bars(3,60)},
 }[c.id]??{})}))});
 const choose=(sources,world)=>sources.find(s=>s.line.worldSnapshot.world.id===world);
 const chimeRecording=repertoire.recordings.find(r=>r.line.id==='repertoire-chime-terraces-manifest-centre-climb');
 if(!chimeRecording)throw Error('Missing preserved Chime capture.');
 const sextetSources=[choose(owner.sources,'exchange'),choose(chamber.sources,'hairpin-fable-v1'),choose(chamber.sources,'antiphonal-arc-v1'),createChamberPhrase(chimeRecording.line,chimeRecording.acoustics,'Chime Terraces · recorded centre climb'),choose(chamber.sources,'descending-resonance'),owner.sources.find(s=>s.id==='phrase-ffe89135da94bba6')];
 const partSpecs=[['motif','Exchange · returning motif',.21,-.35,0],['gesture','Hairpin · suspended answer',.23,.35,0],['arch','Antiphonal Arc · crossing',.22,-.1,0],['chord','Chime Terraces · brief opening',.24,.15,0],['low-answer','Descending · low answer',.19,-.05,-12],['foundation','Rain Court · foundation',.2,0,0]];
 const parts=partSpecs.map(([id,name,gain,pan,transpose])=>({...chamberPart(id,name),gain,pan,transpose}));
 const tuningIds=['after-rain-exchange-cda-v1','after-rain-foundation-c3-v1'];
 const sextet=createScoreComposition({version:2,id:'six-worlds-room-to-answer-v1',name:'Six worlds · room to answer',grid:grid(90),sources:sextetSources,parts,tunings:owner.tunings.filter(t=>tuningIds.includes(t.id)),clips:[
  clip('returning-motif',sextetSources[0].id,parts[0].id,at(1,1,90),{repeats:2,interval:bars(2,90),tuningId:tuningIds[0]}),
  clip('hairpin-answer',sextetSources[1].id,parts[1].id,at(2,1,90)),
  clip('arc-crossing',sextetSources[2].id,parts[2].id,at(4,1,90)),
  clip('terraces-opening',sextetSources[3].id,parts[3].id,at(6,1,90)),
  clip('descending-answer',sextetSources[4].id,parts[4].id,at(7,1,90),{repeats:2,interval:bars(1.5,90)}),
  clip('rain-foundation',sextetSources[5].id,parts[5].id,at(1,1,90),{repeats:2,interval:bars(6,90),tuningId:tuningIds[1]})
 ]});
 const sources=[...new Map([...quartet.sources,...sextet.sources].map(s=>[s.id,s])).values()];
 const candidates=[...owner.sources.map(s=>({source:s,path:ownerPath})),...chamber.sources.map(s=>({source:s,path:'public/chamber-studio/room-for-answers.json'})),{source:sextetSources[3],path:'public/refinement/counterline-examples.json'}];
 const denseRecord=(await read('docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json')).cases.find(c=>c.id==='dense-hairpin').record;
 const denseSource=createChamberPhrase(denseRecord.sources[0],denseRecord.acoustics[0]);
 const dense=count=>createScoreComposition({version:2,id:`placement-dense-${count}`,name:'Dense admission control',sources:[denseSource],parts:Array.from({length:count},(_,i)=>chamberPart(`dense-${i}`)),clips:Array.from({length:count},(_,i)=>({...clip(`dense-clip-${i}`,denseSource.id,`dense-${i}`,i*.45),anchor:'launch'})),grid:grid(90)});
 const dense4=dense(4),dense6=dense(6),compressed4={...dense4,clips:dense4.clips.map(c=>({...c,rate:1.25}))};
 const quartet90={...quartet,grid:grid(90)};
 const variants=[['after-the-rain-four-bars.json',quartet],['six-part-study.json',sextet]];
 const report={format:'rail-golf-placement-demo-evidence',version:1,foundation:'b49daa25a6b3723f19a45b36a4dad8298e3812d8',evidence:'Arrangement plans over existing validated actual-Havok captures. This script does not simulate, render WebGL, render audio or listen. Headroom and Film rendering require separate browser measurements.',precision:{derivedAcousticDisplaySignificantDigits:15,fields:['plans[].events[].hz','plans[].events[].gain'],sourceRecordsUnrounded:true},owner:{path:ownerPath,bytes:ownerBytes.length,SHA256:hash(ownerBytes),unchangedSources:JSON.stringify(quartet.sources)===JSON.stringify(owner.sources),unchangedParts:JSON.stringify(quartet.parts)===JSON.stringify(owner.parts),unchangedTunings:JSON.stringify(quartet.tunings)===JSON.stringify(owner.tunings)},
  sources:sources.map(s=>{const original=candidates.find(c=>c.source.id===s.id&&JSON.stringify(captured(c.source))===JSON.stringify(captured(s)));if(!original)throw Error('A demo source differs from its capture authority.');return {id:s.id,name:s.name,line:s.line.id,world:s.line.worldSnapshot.world.id,build:s.line.worldSnapshot.build,sourceFile:original.path,physicalAndAcousticSHA256:hash(captured(s)),anchor:intentPhraseAnchor(s).time,elapsed:s.line.terminal.elapsed,contacts:s.line.performance.impacts.length};}),
  limits:{maximumOverlappingAttacks:CHAMBER_AUDIO_LIMIT,tailSeconds:CHAMBER_AUDIO_TAIL},plans:variants.map(([,s])=>summarize(s)),controls:{fourDenseAtOriginalRate:result(dense4),fourDenseAt125Percent:result(compressed4),sixDenseAtOriginalRate:result(dense6),sixSparseAtOriginalRate:result(sextet),sixSparseAt80Percent:result({...sextet,clips:sextet.clips.map(c=>({...c,rate:.8}))}),sixSparseAt125Percent:result({...sextet,clips:sextet.clips.map(c=>({...c,rate:1.25}))}),referenceBPMOnlyLeavesEventsUnchanged:JSON.stringify(scoreAudioPlan(quartet90).events)===JSON.stringify(scoreAudioPlan(quartet).events)}};
 return {owner,quartet,sextet,variants,report};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {variants,report}=await makePlacementDemonstrations();
 await mkdir(new URL('public/counterline-placement/',root),{recursive:true});await mkdir(new URL('docs/experiments/musical-placement/',root),{recursive:true});
 for(const [file,score]of variants)await writeFile(new URL(`public/counterline-placement/${file}`,root),JSON.stringify(score)+'\n');
 await writeFile(new URL('docs/experiments/musical-placement/demo-evidence.json',root),JSON.stringify(report)+'\n');
 console.log(JSON.stringify({plans:report.plans.map(({id,parts,sources,bytes,bpm,preRoll,physicalDuration,fullAudioDuration,instances,attacks,maximumOverlappingAttacks,sourceNodes})=>({id,parts,sources,bytes,bpm,preRoll,physicalDuration,fullAudioDuration,instances,attacks,maximumOverlappingAttacks,sourceNodes})),controls:report.controls},null,2));
}
