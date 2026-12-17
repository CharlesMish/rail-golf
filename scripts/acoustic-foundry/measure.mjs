import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {acousticInterpretation,acousticPlan} from '../../lib/acoustic-foundry.js';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const score=JSON.parse(await readFile(new URL('../../public/counterline-placement/six-part-study.json',import.meta.url)));
const mixed=['heartwood-marimba-dry-v1','hatchery-husk-clap-struck-v1','original-v1','original-v1','heartwood-marimba-dry-v1','heartwood-bronze-dry-v1'];
const cases=[];
for(const [name,voices] of [['original',score.parts.map(()=>'original-v1')],['mixed',mixed],['all-marimba',score.parts.map(()=>mixed[0])],['all-bronze',score.parts.map(()=>mixed[5])],['all-husk',score.parts.map(()=>mixed[1])]]){
 const input=acousticInterpretation(score);input.assignments.forEach((a,i)=>a.voiceId=voices[i]);
 const started=performance.now();
 try{const plan=acousticPlan(input);cases.push({name,admitted:true,attacks:plan.attacks,overlap:plan.overlap,sourceNodes:plan.sourceNodes,peakSources:plan.peakSources,peakNodes:plan.peakNodes,duration:plan.duration,physicalDuration:plan.physicalDuration,compileMs:performance.now()-started,parts:score.parts.map(part=>{const events=plan.events.filter(e=>e.partId===part.id);return {part:part.id,voice:voices[score.parts.indexOf(part)],attacks:events.length,hz:events.map(e=>e.impact.hz),measuredFaceSpeeds:events.map(e=>score.sources.find(s=>s.id===e.sourceId).acoustics?.normalSpeeds[e.impactIndex]??null),lifetimes:events.map(e=>e.lifetime),dynamics:events.map(e=>e.impact.acousticNote?.dynamics??'original')};})});}
 catch(error){cases.push({name,admitted:false,error:error.message});}
}
const report={kind:'Plan and immutable-source evidence, not rendered audio or fresh Havok',parent:'922b371675461f2a048432953431dfd54ee48e5b',sourceHashes:score.sources.map(source=>({id:source.id,line:hash(source.line),acoustics:hash(source.acoustics)})),cases};
await writeFile(new URL('../../docs/experiments/acoustic-foundry/plan-evidence.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(cases.map(row=>{const result={...row};delete result.parts;return result;}),null,2));
