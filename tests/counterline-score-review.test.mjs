import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chamberPart,createChamberPhrase} from '../lib/chamber-model.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
import {counterlineRecordedImpacts} from '../lib/counterline-recording.js';
import {intentToScore,createScoreComposition,validateScoreComposition,compileScoreComposition,prepareScoreEditing,previewScorePlacement,fitScoreToGap,fitScoreAfterPrevious,scoreClipImpacts,snapScoreTime,originalScoreRates,emptyScoreStore,validateScoreStore,assertScoreSourceCompatibility,importScore,SCORE_KEY,saveScoreStore,loadScoreStore} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';

const owner=JSON.parse(await readFile(new URL('../public/counterline-score/after-the-rain-owner-original.json',import.meta.url),'utf8'));
const dense=JSON.parse(await readFile(new URL('../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url),'utf8')).cases.find(f=>f.id==='dense-hairpin').record;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} differs from ${b}`);
const changed=(score,id,patch)=>({...score,clips:score.clips.map(clip=>clip.id===id?{...clip,...patch}:clip)});

test('independent review: neighboring placement preview agrees with strict validation across rates, anchors and repeat bundles',()=>{
 const score=intentToScore(owner),context=prepareScoreEditing(score),before=JSON.stringify(score);
 let valid=0,invalid=0;
 for(const rate of [.8,1,1.25])for(const anchor of ['impact','launch'])for(const start of [0,9,10.274999,10.275,11.25,11.35,11.5,18])for(const repeats of [1,2]){
  const patch={rate,anchor,start,repeats,interval:5},preview=previewScorePlacement(context,'higher-answer',patch);
  let committed;try{committed=compileScoreComposition(changed(score,'higher-answer',patch));}catch{}
  assert.equal(preview.valid,!!committed,JSON.stringify(patch));
  if(committed){valid++;assert.deepEqual(preview.plan.instances,committed.instances);assert.equal(preview.plan.preRoll,committed.preRoll);assert.equal(preview.plan.duration,committed.duration);}else invalid++;
 }
 assert.ok(valid>10&&invalid>10);assert.equal(JSON.stringify(score),before);
});

test('independent review: fitting checks every repeated flight and leaves fixed sources and entrances unchanged',()=>{
 const converted=intentToScore(owner),clip=converted.clips.find(c=>c.id==='higher-answer'),source=converted.sources.find(s=>s.id===clip.sourceId),part=converted.parts.find(p=>p.id===clip.partId);
 const score=createScoreComposition({...converted,sources:[source],parts:[part],clips:[{...clip,id:'moving',start:25,repeats:2,interval:5},{...clip,id:'fixed',start:5,repeats:2,interval:9}]}),context=prepareScoreEditing(score),fit=fitScoreToGap(context,'moving',0);
 assert.equal(fit.valid,true);close(fit.score.clips[0].start,17.483333333333324);
 assert.deepEqual(fit.score.clips[1],score.clips[1]);assert.deepEqual(fit.score.sources,score.sources);validateScoreComposition(fit.score);
 const before=previewScorePlacement(context,'moving',{start:fit.score.clips[0].start-1e-5});assert.equal(before.valid,false);
 // Every candidate before this boundary is obstructed, including gaps that
 // accommodate the first performance but conflict with its repeated flight.
 for(const start of [0,2,5,8.5,10,12,14,16])assert.equal(previewScorePlacement(context,'moving',{start}).valid,false);
});

test('independent review: owner rate-one plans preserve every derived event and unchanged complete sources',()=>{
 const before=JSON.stringify(owner),score=intentToScore(owner),newPlan=scoreAudioPlan(score),oldPlan=intentAudioPlan(owner);
 assert.deepEqual(newPlan.events.map(({playbackRate,...event})=>{assert.equal(playbackRate,1);return event;}),oldPlan.events);
 close(newPlan.preRoll,oldPlan.preRoll);close(newPlan.physicalDuration,oldPlan.physicalDuration);assert.equal(newPlan.overlap,8);assert.equal(newPlan.attacks,25);
 assert.deepEqual(newPlan.score.sources,owner.sources);assert.equal(JSON.stringify(owner),before);
});

test('independent review: uniform rate rescales every actual owner impact interval while independent repeat spacing stays in seconds',()=>{
 const score=intentToScore(owner),clip=score.clips.find(c=>c.id.startsWith('clip-')),source=score.sources.find(s=>s.id===clip.sourceId),part=score.parts.find(p=>p.id===clip.partId),sourceBytes=JSON.stringify(source),impacts=counterlineRecordedImpacts(source.line,source.acoustics);
 for(const rate of [.8,.95,1,1.1,1.25]){
  const value=createScoreComposition({...score,sources:[source],parts:[part],clips:[{...clip,rate,repeats:2,interval:17}]}),plan=scoreAudioPlan(value);
  assert.equal(plan.events.length,14);close(plan.instances[1].start-plan.instances[0].start,17);
  for(const instance of plan.instances){const events=plan.events.filter(e=>e.instanceId===instance.id);for(const [index,event] of events.entries()){close(event.impact.time,instance.start+impacts[index].time/rate);assert.equal(event.originalTime,impacts[index].time);assert.equal(event.impact.hz,impacts[index].hz*2**(part.transpose/12));if(index)close(event.impact.time-events[index-1].impact.time,(impacts[index].time-impacts[index-1].time)/rate);}close(instance.end-instance.start,source.line.terminal.elapsed/rate);}
  close(plan.duration-plan.physicalDuration,2.4);assert.equal(JSON.stringify(value.sources[0]),sourceBytes);
 }
});

test('independent review: a slowed dense capture can pass the unchanged budget even when its original-rate arrangement fails',()=>{
 const source=createChamberPhrase(dense.sources[0],dense.acoustics[0]);
 const score=createScoreComposition({sources:[source],parts:Array.from({length:4},(_,i)=>chamberPart(`part${i}`)),clips:Array.from({length:4},(_,i)=>({id:`clip${i}`,sourceId:source.id,partId:`part${i}`,start:i*.1,repeats:1,interval:0,anchor:'launch',tuningId:null,rate:.8}))});
 assert.equal(scoreAudioPlan(score).overlap,36);assert.equal(scoreAudioPlan(score).attacks,40);
 assert.throws(()=>scoreAudioPlan(originalScoreRates(score)),/overlapping attacks/);
 const preview=previewScorePlacement(prepareScoreEditing(originalScoreRates(score)),'clip0',{});assert.equal(preview.valid,true,'physical editing remains possible');assert.equal(preview.audioAdmissible,false);assert.ok(preview.attackOverlap>36);assert.match(preview.audioError,/without discarding notes/);
});

test('independent review: pitch display agrees with tuned/transposed audio and remains inspectable when a part is muted',()=>{
 const score=intentToScore(owner);score.parts[0].transpose=7;const context=prepareScoreEditing(score),plan=scoreAudioPlan(score),clip=score.clips.find(c=>c.partId===score.parts[0].id),notes=scoreClipImpacts(context,clip.id);
 for(const event of plan.events.filter(e=>e.instanceId===`${clip.id}:0`)){const display=notes[event.impactIndex];assert.equal(display.hz,event.impact.hz);close(display.time+plan.preRoll,event.impact.time);close(display.midi,69+12*Math.log2(event.impact.hz/440));}
 score.parts[0].muted=true;const muted=scoreClipImpacts(prepareScoreEditing(score),clip.id);assert.deepEqual(muted.map(n=>n.hz),notes.map(n=>n.hz));assert.ok(muted.every(n=>n.muted));assert.equal(scoreAudioPlan(score).events.filter(e=>e.partId===score.parts[0].id).length,0);
});

test('independent review: grid edits and snapping change only explicit reference or entrance data',()=>{
 const score=intentToScore(owner),baseline=scoreAudioPlan(score),sourceBytes=JSON.stringify(score.sources);
 for(const bpm of [30,73,90,137,240])for(const subdivision of [1,2,4,8]){
  const edited={...score,grid:{bpm,subdivision,snap:true,view:'beats'}};assert.deepEqual(scoreAudioPlan(edited).events,baseline.events);
  const start=snapScoreTime(11.35,edited.grid),step=60/bpm/subdivision;close(start/step,Math.round(11.35/step));
  assert.equal(snapScoreTime(11.35,{...edited.grid,snap:false}),11.35);
 }
 assert.equal(JSON.stringify(score.sources),sourceBytes);
});

test('independent review: legacy conversion, independent storage and cross-store history guards remain source exact',()=>{
 const incoming=importScore(owner);assert.deepEqual(incoming.composition.sources,owner.sources);assert.ok(incoming.composition.clips.every(c=>c.rate===1));
 const score=incoming.composition,store={...emptyScoreStore(),draft:score},data=new Map([['rail-golf:musical-intent:library-v1','historical bytes']]),memory={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const raw=saveScoreStore(memory,store,null);assert.equal(data.get('rail-golf:musical-intent:library-v1'),'historical bytes');assert.deepEqual(loadScoreStore(memory).store.draft.sources,owner.sources);
 assert.throws(()=>saveScoreStore(memory,store,null),/Another tab/);assert.equal(data.get(SCORE_KEY),raw);
 const changedLine=structuredClone(score.sources[0].line);changedLine.worldSnapshot.build='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';const conflicting=createChamberPhrase(changedLine,score.sources[0].acoustics);
 assert.throws(()=>assertScoreSourceCompatibility(store,[conflicting]),/conflicting recorded history/);
 const corrupt={...score,clips:score.clips.map((c,i)=>i?c:{...c,rate:NaN})};assert.throws(()=>validateScoreStore({...store,draft:corrupt}),/rate/);assert.equal(data.get(SCORE_KEY),raw);
});


test('independent review: exact fit uses all pending rate, repetition and entrance edits',()=>{
 const score=intentToScore(owner),context=prepareScoreEditing(score);
 for(const rate of [.8,1.25]){
  const fitted=fitScoreAfterPrevious(context,'higher-answer',{rate,repeats:2,interval:5});assert.equal(fitted.valid,true);
  const clip=fitted.score.clips.find(c=>c.id==='higher-answer');assert.equal(clip.rate,rate);assert.equal(clip.repeats,2);assert.equal(clip.interval,5);close(fitted.timing.launch,10.275);close(clip.start,10.275+1.075/rate);validateScoreComposition(fitted.score);
  const gap=fitScoreToGap(context,'higher-answer',11.25,{rate,repeats:2,interval:5});assert.equal(gap.valid,true);assert.equal(gap.score.clips.find(c=>c.id==='higher-answer').rate,rate);validateScoreComposition(gap.score);
 }
 const invalid=fitScoreAfterPrevious(context,'higher-answer',{rate:0});assert.equal(invalid.valid,false);assert.equal(invalid.plan,null);
});
