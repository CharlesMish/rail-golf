import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {makePlacementDemonstrations,DEMO_OWNER_SHA256} from '../scripts/counterline-placement/demo-evidence.mjs';
import {compileScoreComposition,prepareScoreEditing,previewScorePlacement} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {musicalPositionToSeconds,musicalIntervalToSeconds} from '../lib/counterline-placement.js';

const evidence=await makePlacementDemonstrations();
const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} differs from ${b}`);

test('committed musical demonstrations and concise evidence regenerate exactly',async()=>{
 for(const [file,value]of evidence.variants)assert.deepEqual(await read('public/counterline-placement/'+file),value);
 assert.deepEqual(await read('docs/experiments/musical-placement/demo-evidence.json'),evidence.report);
});

test('four-bar study preserves owner captures, timbres, tuning and part mix under a new arrangement identity',async()=>{
 const bytes=await readFile(new URL('../public/counterline-score/after-the-rain-owner-original.json',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),DEMO_OWNER_SHA256);
 const {owner,quartet}=evidence;
 assert.notEqual(quartet.id,owner.id);assert.deepEqual(quartet.sources,owner.sources);assert.deepEqual(quartet.tunings,owner.tunings);assert.deepEqual(quartet.parts,owner.parts);
 assert.equal(quartet.clips.length,owner.clips.length);assert.ok(quartet.clips.every(c=>c.rate===1&&c.anchor==='impact'));
 const plan=scoreAudioPlan(quartet);assert.equal(plan.attacks,25);assert.equal(plan.overlap,8);
 // All musical contacts occur during the four-bar phrase; physical approach
 // and natural decays remain outside that musical region where necessary.
 assert.ok(plan.events.every(e=>e.impact.time-plan.preRoll>=-1e-10&&e.impact.time-plan.preRoll<16));
 assert.ok(plan.preRoll>0);assert.ok(plan.duration-plan.preRoll>16);
 const timings=compileScoreComposition(quartet).timings;
 const rain=timings.find(t=>t.clipId==='clip-c8fb5f90-3ad3-4c1d-83ff-d902cb7426ba'),reply=timings.find(t=>t.clipId==='higher-answer');
 assert.ok(reply.launch>=rain.landing);close(reply.firstImpact,musicalPositionToSeconds({bar:4,beat:1},quartet.grid));
});

test('two-bar repetition uses the same coordinate conversion as the editor without quantizing physical impacts',()=>{
 for(const composition of [evidence.quartet,evidence.sextet]){
  const motif=composition.clips.find(c=>c.id==='returning-motif');
  assert.equal(motif.interval,musicalIntervalToSeconds(2,'bars',composition.grid));
  const plan=scoreAudioPlan(composition),first=plan.events.filter(e=>e.instanceId==='returning-motif:0'),second=plan.events.filter(e=>e.instanceId==='returning-motif:1');
  assert.equal(first.length,5);assert.equal(second.length,first.length);
  first.forEach((e,i)=>{close(second[i].impact.time-e.impact.time,motif.interval);assert.equal(e.originalTime,second[i].originalTime);assert.equal(e.impact.hz,second[i].impact.hz);});
  // This physical interval is deliberately not an integer half beat.
  const interval=first[1].impact.time-first[0].impact.time,halfBeat=30/composition.grid.bpm;
  assert.ok(Math.abs(interval/halfBeat-Math.round(interval/halfBeat))>.05);
 }
 close(evidence.sextet.clips[0].interval,16/3);
});

test('six-part study contains six independent actual captures with idle periods and remains within the original attack budget',()=>{
 const {sextet}=evidence,plan=scoreAudioPlan(sextet);
 assert.equal(sextet.parts.length,6);assert.equal(new Set(sextet.sources.map(s=>s.line.id)).size,6);assert.equal(new Set(sextet.sources.map(s=>s.line.worldSnapshot.world.id)).size,6);
 assert.equal(plan.instances.length,9);assert.equal(plan.attacks,28);assert.equal(plan.overlap,7);assert.equal(plan.sourceNodes,134);
 for(const part of sextet.parts){const flights=plan.instances.filter(i=>i.part.id===part.id);assert.ok(flights.length>0);assert.ok(plan.events.some(e=>e.partId===part.id));assert.ok(flights.reduce((n,i)=>n+i.end-i.start,0)<plan.physicalDuration*.65);}
 assert.ok(plan.overlap<scoreAudioPlan(evidence.quartet).overlap);
 const changedGrid={...sextet,grid:{...sextet.grid,bpm:117}};
 assert.deepEqual(scoreAudioPlan(changedGrid).events,plan.events);
});

test('dense quartet and sextet negatives are rejected; modest sparse rates keep every independent event and pitch',()=>{
 const controls=evidence.report.controls;
 assert.equal(controls.fourDenseAtOriginalRate.maximumOverlappingAttacks,36);
 assert.equal(controls.fourDenseAt125Percent.admitted,false);assert.match(controls.fourDenseAt125Percent.error,/38 overlapping attacks/);
 assert.equal(controls.sixDenseAtOriginalRate.admitted,false);assert.match(controls.sixDenseAtOriginalRate.error,/49 overlapping attacks/);
 const original=scoreAudioPlan(evidence.sextet),key=e=>`${e.instanceId}:${e.impactIndex}`,originals=new Map(original.events.map(e=>[key(e),e]));
 for(const rate of [.8,1.25]){
  const adjusted={...evidence.sextet,clips:evidence.sextet.clips.map(c=>({...c,rate}))},p=scoreAudioPlan(adjusted);
  assert.equal(p.attacks,28);assert.equal(p.overlap,7);assert.deepEqual(p.score.sources,evidence.sextet.sources);close(p.duration-p.physicalDuration,2.4);
  for(const e of p.events){const b=originals.get(key(e));assert.ok(b);assert.equal(e.originalTime,b.originalTime);assert.equal(e.originalHz,b.originalHz);assert.equal(e.impact.hz,b.impact.hz);const instance=p.instances.find(i=>i.id===e.instanceId);close(e.impact.time,instance.start+e.originalTime/rate);}
 }
 // A musically convenient one-bar repeat at 90 BPM is physically too short
 // for Exchange; the preview must reject instead of shortening the capture.
 const ctx=prepareScoreEditing(evidence.sextet),bad=previewScorePlacement(ctx,'returning-motif',{interval:musicalIntervalToSeconds(1,'bars',evidence.sextet.grid)});
 assert.equal(bad.valid,false);assert.match(bad.error,/overlapping recorded flights/);
 assert.equal(ctx.score.clips[0].interval,16/3);
});
