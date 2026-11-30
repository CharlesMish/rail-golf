import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {makeOwnerEvidence,OWNER_FILE_SHA256,OWNER_RAIN_CLIP,OWNER_REPLY_CLIP} from '../scripts/counterline-score/owner-evidence.mjs';
import {compileIntentComposition} from '../lib/musical-intent-model.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
import {intentToScore,prepareScoreEditing,previewScorePlacement,fitScoreAfterPrevious,fitScoreToGap,snapScoreTime,compileScoreComposition} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
const root=new URL('../',import.meta.url);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('original owner JSON is preserved byte-for-byte and the new capture is distinct from the demonstration',async()=>{
 const bytes=await readFile(new URL('public/counterline-score/after-the-rain-owner-original.json',root));
 assert.equal(bytes.length,259368);assert.equal(createHash('sha256').update(bytes).digest('hex'),OWNER_FILE_SHA256);
 const {original,report}=await makeOwnerEvidence();
 assert.equal(original.sources.length,5);assert.equal(original.clips.length,5);assert.equal(report.sources.filter(s=>s.originalDemoSourceUnchanged).length,4);
 const rain=report.sources.find(s=>s.line==='line-232d7ffa-327d-4222-a218-0df769c5e1f1');
 assert.equal(rain.build,'e54fc3378a');assert.equal(rain.impactCount,7);assert.equal(rain.originalDemoSourceUnchanged,false);
 assert.equal(JSON.stringify(original),JSON.stringify(JSON.parse(bytes)));
});

test('owner timing regression distinguishes last note, landing, reply approach and exact legal boundary',async()=>{
 const {original,report}=await makeOwnerEvidence(),t=report.ownerTiming;
 near(t.rainLastNote,9.3333333333333);near(t.rainLanding,10.275);near(t.replyApproach,1.075);near(t.earliestReplyImpact,11.35);
 assert.deepEqual(t.cases.map(c=>c.accepted),[false,true,true]);near(t.cases[0].physicalGap,-.1);near(t.cases[2].physicalGap,.15);
 const plan=compileIntentComposition(original),rain=plan.instances.find(i=>i.clipId===OWNER_RAIN_CLIP),reply=plan.instances.find(i=>i.clipId===OWNER_REPLY_CLIP);
 near(reply.start-rain.end,.15);
 const lastNoteFit=structuredClone(original);lastNoteFit.clips.find(c=>c.id===OWNER_REPLY_CLIP).start=t.rainLastNote+t.replyApproach;
 assert.throws(()=>compileIntentComposition(lastNoteFit),/overlapping physical flights/);
});

test('fit comparison has its own identity and changes one entrance without changing sources, mix or internal rhythms',async()=>{
 const {original,comparison,report}=await makeOwnerEvidence();assert.notEqual(comparison.id,original.id);assert.equal(report.comparison.sourcesUnchanged,true);assert.equal(report.comparison.allOtherSettingsUnchanged,true);
 const before=intentAudioPlan(original),after=intentAudioPlan(comparison);
 assert.equal(before.preRoll,after.preRoll);assert.equal(before.duration,after.duration);assert.equal(before.attacks,25);assert.equal(after.attacks,25);assert.equal(after.overlap,8);assert.equal(after.sourceNodes,117);
 assert.deepEqual(after.composition.sources,before.composition.sources);
 for(const event of before.events){const changed=after.events.find(e=>e.instanceId===event.instanceId&&e.impactIndex===event.impactIndex);const expectedShift=event.instanceId===`${OWNER_REPLY_CLIP}:0`?-.15:0;near(changed.impact.time-event.impact.time,expectedShift);assert.deepEqual({...changed,impact:{...changed.impact,time:event.impact.time}},event);}
 const rain=after.instances.find(i=>i.clipId===OWNER_RAIN_CLIP),reply=after.instances.find(i=>i.clipId===OWNER_REPLY_CLIP);near(rain.end,reply.start);
});

test('committed owner comparison and concise raw report regenerate exactly',async()=>{
 const {comparison,report}=await makeOwnerEvidence();
 assert.equal(await readFile(new URL('public/counterline-score/after-the-rain-fit-comparison.json',root),'utf8'),JSON.stringify(comparison)+'\n');
 assert.equal(await readFile(new URL('docs/experiments/counterline-score/owner-evidence.json',root),'utf8'),JSON.stringify(report)+'\n');
});

test('report-only acoustic precision preserves full source and runtime values while retaining 15 significant digits',async()=>{
 const raw=await readFile(new URL('public/counterline-score/after-the-rain-owner-original.json',root),'utf8'),input=JSON.parse(raw),before=intentAudioPlan(input);
 const {original,comparison,report}=await makeOwnerEvidence();
 assert.deepEqual(report.precision.fields,['variants[].events[].hz','variants[].events[].gain']);assert.equal(report.precision.derivedAcousticSignificantDigits,15);assert.match(report.precision.scope,/Report display only/);
 assert.equal(await readFile(new URL('public/counterline-score/after-the-rain-owner-original.json',root),'utf8'),raw);
 assert.deepEqual(original,input);assert.deepEqual(original.sources,comparison.sources);assert.deepEqual(intentAudioPlan(input),before);
 let roundedFields=0;
 for(const [index,composition] of [original,comparison].entries()){
  const plan=intentAudioPlan(composition),display=report.variants[index];
  for(const [eventIndex,event] of plan.events.entries()){
   const row=display.events[eventIndex];
   assert.equal(row.musicalTime,event.impact.time-plan.preRoll);assert.equal(row.sourceTime,event.originalTime);
   for(const field of ['hz','gain']){
    const exact=event.impact[field],shown=row[field];
    assert.equal(shown,Number(exact.toPrecision(15)));
    assert.ok(Math.abs(shown-exact)<=Math.abs(exact)*5e-15,`${field} report precision exceeded 15 significant digits`);
    if(shown!==exact)roundedFields++;
   }
  }
 }
 assert.ok(roundedFields>0,'The report applies display precision rather than mutating full-precision plans.');
});

test('Score drag preview, exact numerical placement and both fit operations reproduce the owner boundary',async()=>{
 const {original,comparison,report}=await makeOwnerEvidence();
 const score=intentToScore(original,{grid:{bpm:120,subdivision:2,snap:true,view:'beats'}}),context=prepareScoreEditing(score);
 const failed=previewScorePlacement(context,OWNER_REPLY_CLIP,{start:11.25});
 assert.equal(failed.valid,false);assert.match(failed.error,/overlapping recorded flights/);assert.equal(failed.conflicts.length,1);near(failed.conflicts[0].overlap,.1);
 const typed=previewScorePlacement(context,OWNER_REPLY_CLIP,{start:11.35}),fit=fitScoreAfterPrevious(context,OWNER_REPLY_CLIP),gap=fitScoreToGap(context,OWNER_REPLY_CLIP,11.25);
 for(const preview of [typed,fit,gap]){assert.equal(preview.valid,true);near(preview.timing.firstImpact,report.ownerTiming.earliestReplyImpact);near(preview.timing.launch,report.ownerTiming.rainLanding);assert.deepEqual(preview.score.sources,original.sources);}
 const target=fit.score.clips.find(c=>c.id===OWNER_REPLY_CLIP);assert.equal(target.start,comparison.clips.find(c=>c.id===OWNER_REPLY_CLIP).start);
 assert.equal(snapScoreTime(target.start,score.grid),11.25); // Fit remains exact rather than silently applying the grid.
 assert.equal(context.score.clips.find(c=>c.id===OWNER_REPLY_CLIP).start,11.5); // Preview never commits.
 assert.equal(original.clips.find(c=>c.id===OWNER_REPLY_CLIP).start,11.5);
 const committed=compileScoreComposition(fit.score);near(committed.timings.find(t=>t.clipId===OWNER_REPLY_CLIP).launch,10.275);
});

test('Score admission at original rate preserves the complete owner audio plan and negative launch pre-roll',async()=>{
 const {original}=await makeOwnerEvidence(),legacy=intentAudioPlan(original),score=scoreAudioPlan(intentToScore(original));
 near(score.preRoll,legacy.preRoll);near(score.duration,legacy.duration);near(score.physicalDuration,legacy.physicalDuration);
 assert.equal(score.events.length,legacy.events.length);assert.equal(score.overlap,legacy.overlap);assert.equal(score.sourceNodes,legacy.sourceNodes);
 for(let i=0;i<legacy.events.length;i++){const actual=score.events[i],expected=legacy.events[i];near(actual.impact.time,expected.impact.time);near(actual.impact.hz,expected.impact.hz);near(actual.impact.gain,expected.impact.gain);assert.equal(actual.originalTime,expected.originalTime);assert.equal(actual.originalHz,expected.originalHz);assert.equal(actual.instanceId,expected.instanceId);}
 assert.deepEqual(score.score.sources,original.sources);
 const rain=score.timings.find(t=>t.clipId===OWNER_RAIN_CLIP);near(rain.launch,-2.64166666666666);assert.equal(rain.firstImpact,0);
});
