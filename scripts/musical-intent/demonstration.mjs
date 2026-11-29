// Compose genuine existing captures; this script never runs physics or edits a
// contact. Rebuild from the final source packets, then measure the audio plan.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createChamberPhrase,chamberPart} from '../../lib/chamber-model.js';
import {createIntentComposition,createSurfaceTuning,compileIntentComposition,originalIntentInterpretation,intentPhraseAnchor} from '../../lib/musical-intent-model.js';
import {intentAudioPlan} from '../../lib/musical-intent-audio.js';

const root=new URL('../../',import.meta.url);
const read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const sourceData=source=>({line:source.line,acoustics:source.acoustics});
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export async function makeDemonstration(){
 const owner=(await read('public/chamber-studio/room-for-answers.json')).sources.find(source=>source.line.worldSnapshot.world.id==='exchange');
 const western=await read('docs/experiments/musical-intent/short-contributions/recordings/west-three.json');
 const eastern=await read('docs/experiments/musical-intent/short-contributions/recordings/east-three.json');
 const rain=await read('docs/experiments/musical-intent/rain-court-west-foundation.json');
 const sources=[owner,createChamberPhrase(western.line,western.acoustics,'Reply Benches · western answer'),createChamberPhrase(eastern.line,eastern.acoustics,'Reply Benches · eastern answer'),createChamberPhrase(rain.line,rain.acoustics,'Rain Court · western foundation')];
 const tunings=[
  createSurfaceTuning(owner,{id:'after-rain-exchange-cda-v1',name:'Open C–D–A motif',pitches:[{piece:'far-w',midi:60},{piece:'near-e',midi:62},{piece:'far-e',midi:69}]}),
  createSurfaceTuning(sources[3],{id:'after-rain-foundation-c3-v1',name:'Low C foundation',pitches:[{piece:'rain-west',midi:48}]})
 ];
 const parts=[{...chamberPart('motif','Exchange · motif'),gain:.23,pan:-.2},{...chamberPart('west-answer','Reply · western answer'),gain:.31,pan:.2},{...chamberPart('east-answer','Reply · higher answer'),gain:.29,pan:.2},{...chamberPart('foundation','Rain Court · foundation'),gain:.23,pan:0}];
 const clip=(id,index,start,repeats=1,interval=0,tuningId=null)=>({id,sourceId:sources[index].id,partId:parts[index].id,start,repeats,interval,anchor:'impact',tuningId});
 const composition=createIntentComposition({id:'after-the-rain-v1',name:'After the rain',sources,parts,tunings,clips:[clip('returning-motif',0,0,2,8,tunings[0].id),clip('first-answer',1,4),clip('higher-answer',2,12),clip('opening-and-close',3,0,2,16,tunings[1].id)]});
 const original={...originalIntentInterpretation(composition),id:'after-the-rain-original-v1',name:'After the rain · original surface pitches'};
 const launch={...composition,id:'after-the-rain-launch-control-v1',name:'After the rain · launch placement control',clips:composition.clips.map(value=>({...value,anchor:'launch'}))};
 const variants=[['after-the-rain.json',composition],['after-the-rain-original.json',original],['after-the-rain-launch-control.json',launch]];
 const report={
  format:'rail-golf-musical-intent-demo-evidence',version:1,
  authority:'Derived arrangement plans over genuine immutable captured physical performances; no resimulation or audio-listening claim.',
  sources:sources.map(source=>({id:source.id,line:source.line.id,build:source.line.worldSnapshot.build,physicalAndAcousticSHA256:hash(sourceData(source)),anchor:intentPhraseAnchor(source)})),
  variants:variants.map(([file,value])=>{const plan=intentAudioPlan(value),compiled=compileIntentComposition(value);return {file,preRoll:plan.preRoll,physicalDuration:plan.physicalDuration,fullAudioDuration:plan.duration,attacks:plan.attacks,overlappingAttacks:plan.overlap,sourceNodes:plan.sourceNodes,placements:compiled.placements,events:plan.events.map(event=>({part:event.partId,instance:event.instanceId,physicalTime:event.impact.time,musicalTime:event.impact.time-plan.preRoll,note:event.impact.note,hz:event.impact.hz,gain:event.impact.gain,piece:event.impact.piece,originalContactTime:event.originalTime}))};})
 };
 return {composition,original,launch,variants,report};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {variants,report}=await makeDemonstration();
 await mkdir(new URL('public/musical-intent/',root),{recursive:true});
 for(const [file,value]of variants)await writeFile(new URL('public/musical-intent/'+file,root),JSON.stringify(value)+'\n');
 await writeFile(new URL('docs/experiments/musical-intent/demonstration-evidence.json',root),JSON.stringify(report)+'\n');
 console.log(JSON.stringify({sources:report.sources.map(s=>({id:s.id,build:s.build})),variants:report.variants.map(value=>({file:value.file,preRoll:value.preRoll,physicalDuration:value.physicalDuration,fullAudioDuration:value.fullAudioDuration,attacks:value.attacks,overlappingAttacks:value.overlappingAttacks,sourceNodes:value.sourceNodes}))},null,2));
}
