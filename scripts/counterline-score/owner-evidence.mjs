// Owner-submitted captures are evidence, not generated trajectories. This
// script derives an arrangement comparison without changing a physical source.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validateIntentComposition,intentPhraseAnchor,compileIntentComposition} from '../../lib/musical-intent-model.js';
import {intentAudioPlan} from '../../lib/musical-intent-audio.js';

const root=new URL('../../',import.meta.url);
const originalPath='public/counterline-score/after-the-rain-owner-original.json';
export const OWNER_FILE_SHA256='05b6df5809ab7599cc68fdd09d80381d5b949b178ca9bc1e48dcfd85ec3a0463';
export const OWNER_RAIN_CLIP='clip-c8fb5f90-3ad3-4c1d-83ff-d902cb7426ba';
export const OWNER_REPLY_CLIP='higher-answer';
const hash=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
const captured=source=>({line:source.line,acoustics:source.acoustics});
// Different supported JavaScript engines can differ in the last binary64 bit
// of derived acoustic math. Round report display fields only, never the runtime
// plan, original source, hashes, event times or editable comparison document.
const reportPrecision=Object.freeze({derivedAcousticSignificantDigits:15,fields:['variants[].events[].hz','variants[].events[].gain'],scope:'Report display only; source records, hashes, event times, runtime plans and arrangement documents remain unrounded.'});
const acousticDisplay=value=>Number(value.toPrecision(reportPrecision.derivedAcousticSignificantDigits));
function summary(value){
 const p=intentAudioPlan(value);
 return {id:value.id,preRoll:p.preRoll,physicalDuration:p.physicalDuration,fullAudioDuration:p.duration,instances:p.instances.length,attacks:p.attacks,overlappingAttacks:p.overlap,sourceNodes:p.sourceNodes,flights:p.instances.map(i=>({instance:i.id,clip:i.clipId,part:i.part.id,launch:i.start-p.preRoll,landing:i.end-p.preRoll})),events:p.events.map(e=>({instance:e.instanceId,part:e.partId,musicalTime:e.impact.time-p.preRoll,sourceTime:e.originalTime,piece:e.impact.piece,note:e.impact.note,hz:acousticDisplay(e.impact.hz),gain:acousticDisplay(e.impact.gain)}))};
}

export async function makeOwnerEvidence(){
 const bytes=await readFile(new URL(originalPath,root));
 if(hash(bytes)!==OWNER_FILE_SHA256)throw Error('The original owner file changed. Preserve it byte-for-byte; make revisions separately.');
 const original=validateIntentComposition(JSON.parse(bytes));
 const legacy=JSON.parse(await readFile(new URL('public/musical-intent/after-the-rain.json',root),'utf8'));
 const sources=new Map(original.sources.map(s=>[s.id,s]));
 const rainClip=original.clips.find(c=>c.id===OWNER_RAIN_CLIP),replyClip=original.clips.find(c=>c.id===OWNER_REPLY_CLIP);
 const rain=sources.get(rainClip.sourceId),reply=sources.get(replyClip.sourceId);
 const rainAnchor=intentPhraseAnchor(rain),replyAnchor=intentPhraseAnchor(reply);
 const rainLaunch=rainClip.start-rainAnchor.time;
 const rainLanding=rainLaunch+rain.line.terminal.elapsed;
 const rainLastNote=rainLaunch+rain.line.performance.impacts.at(-1).time;
 const exactFit=rainLanding+replyAnchor.time;
 const comparison=validateIntentComposition({...original,id:'after-the-rain-owner-fit-v1',name:'After the rain · exact fit comparison',clips:original.clips.map(c=>c.id===OWNER_REPLY_CLIP?{...c,start:exactFit}:c)});
 const cases=[11.25,11.35,11.5].map(start=>{
  const candidate={...original,clips:original.clips.map(c=>c.id===OWNER_REPLY_CLIP?{...c,start}:c)};
  try{compileIntentComposition(candidate);return {start,accepted:true,physicalGap:start-replyAnchor.time-rainLanding};}
  catch(error){return {start,accepted:false,physicalGap:start-replyAnchor.time-rainLanding,error:error.message};}
 });
 const report={format:'rail-golf-owner-score-evidence',version:1,authority:{foundation:'e722e9950d86e0943daaff033e20366db6d959c1',ownerPlayedRuntime:'e54fc3378a9d54e7e3e93706b372e25a5e400097',sourceFile:originalPath,sourceBytes:bytes.length,sourceSHA256:hash(bytes),evidence:'Owner-provided actual capture records; independently validated and compiled. No fresh physics simulation, rendered inspection or listening is claimed by this report.'},sources:original.sources.map(s=>({id:s.id,name:s.name,line:s.line.id,world:s.line.worldSnapshot.world.id,build:s.line.worldSnapshot.build,createdAt:s.line.createdAt,physicalAndAcousticSHA256:hash(captured(s)),originalDemoSourceUnchanged:legacy.sources.some(old=>old.id===s.id&&JSON.stringify(captured(old))===JSON.stringify(captured(s))),sourceElapsed:s.line.terminal.elapsed,impactCount:s.line.performance.impacts.length,anchor:intentPhraseAnchor(s).time,acousticProfile:s.acoustics?.profile??null})),ownerTiming:{partId:rainClip.partId,rainClip:rainClip.id,rainLaunch,rainFirstImpact:rainClip.start,rainLastNote,rainLanding,replyClip:replyClip.id,replyApproach:replyAnchor.time,earliestReplyImpact:exactFit,ownerReplyImpact:replyClip.start,ownerGap:replyClip.start-replyAnchor.time-rainLanding,cases},comparison:{id:comparison.id,changes:[{clipId:replyClip.id,field:'start',before:replyClip.start,after:exactFit}],sourcesUnchanged:JSON.stringify(comparison.sources)===JSON.stringify(original.sources),allOtherSettingsUnchanged:JSON.stringify({...comparison,id:original.id,name:original.name,clips:comparison.clips.map(c=>c.id===replyClip.id?{...c,start:replyClip.start}:c)})===JSON.stringify(original)},variants:[summary(original),summary(comparison)]};
 report.precision=reportPrecision;
 return {original,comparison,report};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {comparison,report}=await makeOwnerEvidence();
 await mkdir(new URL('docs/experiments/counterline-score/',root),{recursive:true});
 await writeFile(new URL('public/counterline-score/after-the-rain-fit-comparison.json',root),JSON.stringify(comparison)+'\n');
 await writeFile(new URL('docs/experiments/counterline-score/owner-evidence.json',root),JSON.stringify(report)+'\n');
 console.log(JSON.stringify({owner:report.authority,timing:report.ownerTiming,comparison:report.comparison,plans:report.variants.map(({id,preRoll,physicalDuration,fullAudioDuration,instances,attacks,overlappingAttacks,sourceNodes})=>({id,preRoll,physicalDuration,fullAudioDuration,instances,attacks,overlappingAttacks,sourceNodes}))},null,2));
}
