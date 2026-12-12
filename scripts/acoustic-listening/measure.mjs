// Nominal source occupancy; not rendered CPU/frame-rate evidence.
// Run: node scripts/acoustic-listening/measure.mjs
import fs from 'node:fs';
import {acousticInterpretation,acousticPlan} from '../../lib/acoustic-foundry.js';
import {acousticNote} from '../../lib/acoustic-voices.js';
const score=JSON.parse(fs.readFileSync(new URL('../../public/counterline-placement/six-part-study.json',import.meta.url)));
function occupancy(note,fallbackCount,fallbackLifetime){
 if(!note)return fallbackCount*fallbackLifetime;
 if(note.sourceLifetimes)return note.sourceLifetimes.reduce((a,b)=>a+b,0);
 if(note.kind==='heartwood')return note.plan.partials.length*note.duration+(note.plan.strike?.duration??0);
 return note.sources*note.duration;
}
const ids=['original-v1','heartwood-marimba-dry-v1','heartwood-rosewood-dry-v1','heartwood-marimba-damped-v1','heartwood-bronze-dry-v1'];
const results=ids.map(voice=>{
 const interpretation=acousticInterpretation(score);
 interpretation.assignments.forEach(a=>a.voiceId=voice);
 try{
  const p=acousticPlan(interpretation);
  return {voice,attacks:p.attacks,attackOverlap:p.overlap,totalSources:p.sourceNodes,conservativePeakSources:p.peakSources,conservativePeakVoiceGraphNodes:p.peakNodes,physicalSeconds:p.physicalDuration,fullSeconds:p.duration,sourceSeconds:p.events.reduce((n,e)=>n+occupancy(e.impact.acousticNote,e.nodes,e.lifetime),0)};
 }catch(error){return {voice,rejected:error.message};}
});
const registers=ids.slice(1,4).flatMap(voice=>[36,48,60,72,84].flatMap(midi=>[4,16,28].map(syntheticFaceSpeed=>{
 const n=acousticNote(voice,440*2**((midi-69)/12),syntheticFaceSpeed,.5);
 return {voice,midi,syntheticFaceSpeed,sources:n.sources,nodes:n.graphNodes,duration:n.duration,sourceSeconds:occupancy(n),...(n.plan.damper?{damper:n.plan.damper}:{})};
})));
console.log(JSON.stringify({kind:'Nominal plan metrics; not rendered audio or CPU measurements',results,registers},null,2));
