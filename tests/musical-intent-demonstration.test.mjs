import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeDemonstration} from '../scripts/musical-intent/demonstration.mjs';
import {compileIntentComposition,originalIntentInterpretation,validateIntentComposition} from '../lib/musical-intent-model.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const demo=await read('../public/musical-intent/after-the-rain.json');
const original=await read('../public/musical-intent/after-the-rain-original.json');
const launch=await read('../public/musical-intent/after-the-rain-launch-control.json');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} differs from ${b}`);

test('the editable demo reproduces exactly from final genuine source captures',async()=>{
 const generated=await makeDemonstration();assert.deepEqual(generated.composition,demo);assert.deepEqual(generated.original,original);assert.deepEqual(generated.launch,launch);
 const owner=(await read('../public/chamber-studio/room-for-answers.json')).sources[0];assert.deepEqual(demo.sources[0],owner);
 const files=['../docs/experiments/musical-intent/short-contributions/recordings/west-three.json','../docs/experiments/musical-intent/short-contributions/recordings/east-three.json','../docs/experiments/musical-intent/rain-court-west-foundation.json'];
 for(let index=0;index<files.length;index++){const recording=await read(files[index]),source=demo.sources[index+1];assert.deepEqual(source.line,recording.line);assert.deepEqual(source.acoustics,recording.acoustics);}
 assert.equal(demo.sources[1].line.worldSnapshot.build,'8543c34ef6d3698a32fe38cc8d4a9e6b4bd6a7f5');assert.equal(demo.sources[3].line.worldSnapshot.build,'4397c810ba645f9d7428c0c0527debfcc9c6b3e4');
});

test('musical placements retain every source interval, complete launch pre-roll and separate four film parts',()=>{
 const plan=intentAudioPlan(demo);close(plan.preRoll,3.7333333333333227);assert.equal(plan.instances.length,6);assert.equal(plan.composition.parts.length,4);close(plan.physicalDuration,23.108333333333476);close(plan.duration,25.508333333333475);
 assert.equal(Math.min(...plan.instances.map(i=>i.start)),0);
 for(const instance of plan.instances){const clip=demo.clips.find(value=>value.id===instance.clipId),events=plan.events.filter(event=>event.instanceId===instance.id);close(events[0].impact.time-plan.preRoll,clip.start+instance.repeat*clip.interval);assert.deepEqual(events.map(e=>e.originalTime),instance.source.line.performance.impacts.map(e=>e.time));for(const event of events)close(event.impact.time-instance.start,event.originalTime);close(instance.end-instance.start,instance.source.line.terminal.elapsed);}
 assert.equal(plan.attacks,18);assert.equal(plan.overlap,6);assert.ok(plan.overlap<36);assert.equal(plan.sourceNodes,86);
});

test('surface tuning repeats one pitch per physical surface and A/B changes no physical/audio timing or gain',()=>{
 const tuned=intentAudioPlan(demo),plain=intentAudioPlan(original),snapshot=JSON.stringify(demo.sources);
 const motif=tuned.events.filter(e=>e.instanceId==='returning-motif:0');assert.deepEqual(motif.map(e=>e.impact.note),['C4','D4','A4','D4','A4']);assert.deepEqual(plain.events.filter(e=>e.instanceId==='returning-motif:0').map(e=>e.impact.note),['D4','E4','G4','E4','G4']);
 assert.deepEqual(tuned.events.filter(e=>e.partId==='foundation').map(e=>e.impact.note),['C3','C3']);
 assert.deepEqual(tuned.events.map(e=>[e.instanceId,e.impactIndex,e.impact.time,e.impact.gain,e.pan,e.originalTime]),plain.events.map(e=>[e.instanceId,e.impactIndex,e.impact.time,e.impact.gain,e.pan,e.originalTime]));
 assert.deepEqual(original.sources,demo.sources);assert.deepEqual(original.parts,demo.parts);assert.deepEqual(original.clips,originalIntentInterpretation(demo).clips);assert.equal(JSON.stringify(demo.sources),snapshot);
});

test('launch control keeps chosen entrance values and full histories while exposing delayed first notes',()=>{
 validateIntentComposition(launch);assert.deepEqual(launch.sources,demo.sources);assert.deepEqual(launch.parts,demo.parts);assert.deepEqual(launch.tunings,demo.tunings);
 assert.deepEqual(launch.clips,demo.clips.map(clip=>({...clip,anchor:'launch'})));
 const impactPlan=compileIntentComposition(demo),launchPlan=compileIntentComposition(launch);assert.equal(launchPlan.preRoll,0);
 for(let index=0;index<launchPlan.placements.length;index++){const a=impactPlan.placements[index],b=launchPlan.placements[index];close(b.musicalImpact-a.musicalImpact,a.anchor.time);}
 close(launchPlan.placements[3].musicalImpact-launchPlan.placements[0].musicalImpact,2.9749999999999894);
});
