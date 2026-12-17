import {acousticRenderJob} from './acoustic-render-lock.js';
import {scoreAudioPlan} from './counterline-score-audio.js';
import {importScore,validateScoreComposition} from './counterline-score-model.js';
import {createChamberAudio,renderChamberAudio,chamberBufferToWav} from './chamber-audio.js';
import {ACOUSTIC_VOICES,PREFERRED_ACOUSTIC_IDS,acousticNote,scheduleAcousticImpact} from './acoustic-voices.js';
export {ACOUSTIC_VOICES,PREFERRED_ACOUSTIC_IDS};
export const ACOUSTIC_KEY='rail-golf:acoustic-foundry:v1';
export const ACOUSTIC_LIMITS=Object.freeze({bytes:3600000,runningSources:256,runningNodes:800,totalSources:4096,duration:180});
const clone=structuredClone;
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys;
export function acousticInterpretation(score){return {format:'rail-golf-acoustic-interpretation',version:1,score:validateScoreComposition(score),assignments:score.parts.map(p=>({partId:p.id,voiceId:'original-v1'}))};}
export function validateAcoustic(input){
 if(new TextEncoder().encode(JSON.stringify(input)).length>ACOUSTIC_LIMITS.bytes)throw Error('Acoustic file exceeds 3.6 MB.');
 if(!exact(input,'assignments,format,score,version')||input.format!=='rail-golf-acoustic-interpretation'||input.version!==1)throw Error('Expected acoustic interpretation v1.');
 const score=validateScoreComposition(input.score);
 if(!Array.isArray(input.assignments)||input.assignments.length!==score.parts.length)throw Error('Provide exactly one acoustic assignment per part.');
 const ids=new Set();
 for(const a of input.assignments){if(!exact(a,'partId,voiceId')||!score.parts.some(p=>p.id===a.partId)||ids.has(a.partId)||!ACOUSTIC_VOICES.some(v=>v.id===a.voiceId))throw Error('Unknown, duplicate or invalid acoustic assignment.');ids.add(a.partId);}
 return {format:input.format,version:1,score,assignments:clone(input.assignments)};
}
export function importAcoustic(input){
 if(input?.format==='rail-golf-acoustic-interpretation')return validateAcoustic(input);
 const imported=importScore(input,{maxVersion:2});
 if(!imported.composition)throw Error('Import an exported composition, or an acoustic interpretation.');
 return acousticInterpretation(imported.composition);
}
export function acousticPlan(input){
 const interpretation=validateAcoustic(input),base=scoreAudioPlan(interpretation.score);
 const assignments=new Map(interpretation.assignments.map(a=>[a.partId,a.voiceId]));
 const parts=new Map(base.score.parts.map(p=>[p.id,p]));
 const sources=new Map(base.score.sources.map(s=>[s.id,s]));
 const events=base.events.map(event=>{
  const voiceId=assignments.get(event.partId);
  if(voiceId==='original-v1')return {...event,voiceId,lifetime:2.4,graphNodes:event.nodes*3+2};
  const source=sources.get(event.sourceId),part=parts.get(event.partId);
  const speed=source.acoustics?.normalSpeeds?.[event.impactIndex]??null;
  const note=acousticNote(voiceId,event.impact.hz,speed,event.impact.gain/part.gain,part.gain);
  let hash=2166136261;for(const c of `${source.id}:${event.impactIndex}`)hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
  return {...event,voiceId,nodes:note.sources,lifetime:note.duration,graphNodes:note.graphNodes,impact:{...event.impact,acousticNote:note,noiseOffset:hash/4294967296}};
 });
 let running=0,nodes=0,peakSources=0,peakNodes=0;
 const edges=events.flatMap(e=>[{t:e.impact.time,s:e.nodes,n:e.graphNodes},{t:e.impact.time+e.lifetime,s:-e.nodes,n:-e.graphNodes}]).sort((a,b)=>a.t-b.t||a.s-b.s);
 for(const edge of edges){running+=edge.s;nodes+=edge.n;peakSources=Math.max(peakSources,running);peakNodes=Math.max(peakNodes,nodes);}
 const duration=Math.max(base.duration,...events.map(e=>e.impact.time+e.lifetime)),sourceNodes=events.reduce((n,e)=>n+e.nodes,0);
 if(peakSources>ACOUSTIC_LIMITS.runningSources||peakNodes>ACOUSTIC_LIMITS.runningNodes||sourceNodes>ACOUSTIC_LIMITS.totalSources||duration>ACOUSTIC_LIMITS.duration)throw Error(`Acoustic capacity exceeded (${peakSources} simultaneous sources, ${peakNodes} graph nodes, ${duration.toFixed(1)} s). Use fewer ringing parts or wider spacing. No notes were shortened or discarded.`);
 return {...base,interpretation,events,duration,sourceNodes,peakSources,peakNodes,fullTail:duration-base.physicalDuration};
}
export function createAcousticAudio(options={}){return createChamberAudio({...options,planCompiler:acousticPlan,schedule:scheduleAcousticImpact});}
export async function renderAcoustic(input,options={}){
 const plan=acousticPlan(input);
 const result=await acousticRenderJob(()=>renderChamberAudio(input,{...options,planCompiler:()=>plan,schedule:scheduleAcousticImpact}));
 return {...result,report:{...result.report,renderer:'Shared acoustic adapter in actual OfflineAudioContext',tail:plan.fullTail,peakSources:plan.peakSources,peakNodes:plan.peakNodes,voices:plan.interpretation.assignments}};
}
export async function acousticWav(input,options={}){const {buffer,report}=await renderAcoustic(input,options);return {bytes:chamberBufferToWav(buffer),report};}
// One scalar per complete rendition, never one per impact. Common full-tail
// window, stereo energy match, no boost. This is RMS matching, not perceived LUFS.
export function matchAcousticBuffers(a,b){
 const stats=buffer=>{let energy=0,peak=0;for(let ch=0;ch<buffer.numberOfChannels;ch++)for(const x of buffer.getChannelData(ch)){energy+=x*x;peak=Math.max(peak,Math.abs(x));}return {energy,peak};};
 const sa=stats(a),sb=stats(b),target=Math.min(sa.energy,sb.energy);
 const ga=sa.energy>0?Math.sqrt(target/sa.energy):0,gb=sb.energy>0?Math.sqrt(target/sb.energy):0;
 const headroom=Math.min(1,.8/Math.max(sa.peak*ga,sb.peak*gb,1e-9));
 return {original:ga*headroom,voiced:gb*headroom,method:'Whole-rendition energy over a common full-tail window; attenuation only; peak at most 0.8. Not perceptual loudness.'};
}
// Matched A/B uses complete rendered audio and the existing 100 ms transport origin.
export function createMatchedAcousticAudio(buffer,plan,gain,options={}){
 return createChamberAudio({...options,
  planCompiler:()=>({...plan,duration:buffer.duration,events:[{...plan.events[0],partId:plan.composition.parts[0].id,impact:{time:0},nodes:1}],attacks:1,overlap:1,sourceNodes:1}),
  makeRoutes(ctx){const out=ctx.createGain();out.gain.value=gain;out.connect(ctx.destination);return {get:()=>out,dispose:()=>out.disconnect()};},
  schedule(ctx,time,_impact,out){const source=ctx.createBufferSource();source.buffer=buffer;source.connect(out);source.addEventListener('ended',()=>source.disconnect(),{once:true});source.start(time);return [source];},
 });
}
export function matchedAcousticWav(buffer,gain){
 return chamberBufferToWav({sampleRate:buffer.sampleRate,numberOfChannels:buffer.numberOfChannels,getChannelData:channel=>Float32Array.from(buffer.getChannelData(channel),value=>value*gain)});
}
