import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chamberPart,createChamberPhrase,validateChamberComposition} from '../lib/chamber-model.js';
import {intentToScore,createScoreComposition,validateScoreComposition,compileScoreComposition,prepareScoreEditing,previewScorePlacement,importScore,emptyScoreStore,validateScoreWorkspace,originalScoreRates,SCORE_KEY,SCORE_PLACEMENT_KEY,loadScoreStore,saveScoreStore} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {boundScoreHistory} from '../lib/counterline-score-history.js';
import * as placement from '../lib/counterline-placement.js';

const owner=JSON.parse(await readFile(new URL('../public/counterline-score/after-the-rain-owner-original.json',import.meta.url),'utf8'));
const dense=JSON.parse(await readFile(new URL('../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url),'utf8')).cases.find(f=>f.id==='dense-hairpin').record;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} differs from ${b}`);
const grid=(bpm=90,subdivision=2)=>({bpm,subdivision,snap:false,view:'beats'});
const events=score=>scoreAudioPlan(score).events.map(e=>({time:e.impact.time,source:e.sourceId,part:e.partId,index:e.impactIndex,pitch:e.impact.hz,gain:e.impact.gain,originalTime:e.originalTime,rate:e.playbackRate}));
function single(){const score=intentToScore(owner),clip=score.clips.find(c=>c.id==='higher-answer');return createScoreComposition({...score,sources:score.sources.filter(s=>s.id===clip.sourceId),parts:score.parts.filter(p=>p.id===clip.partId),clips:[{...clip,start:0,repeats:1,interval:0}]});}

test('independent musical arithmetic: bar/beat placement and interval units share one reference without rounding captures',()=>{
 const score=intentToScore(owner),before=JSON.stringify(score);
 assert.equal(placement.musicalIntervalToSeconds(2,'bars',grid()),16/3);
 assert.equal(placement.musicalIntervalToSeconds(8,'beats',grid()),16/3);
 for(const bpm of [30,73,90,137,240])for(const subdivision of [1,2,4,8])for(const bar of [1,2,5,9])for(const beat of [1,2,4])for(const fraction of [0,1/subdivision].filter(f=>f<1)){
  const g=grid(bpm,subdivision),position={bar,beat,fraction},time=placement.musicalPositionToSeconds(position,g);
  close(time,((bar-1)*4+(beat-1)+fraction)*60/bpm);
  const inverse=placement.musicalSecondsToPosition(time,g);
  close((inverse.bar-1)*4+(inverse.beat-1)+inverse.fraction,(bar-1)*4+(beat-1)+fraction);
 }
 for(const value of [0,.123456789012345,Math.PI,11.349999999999913])for(const unit of ['beats','bars']){
  close(placement.musicalIntervalToSeconds(placement.secondsToMusicalInterval(value,unit,grid()),unit,grid()),value);
 }
 assert.equal(JSON.stringify(score),before);
});

test('independent entrance review: metric coordinates anchor actual impact while preserving complete rate-adjusted approach',()=>{
 const score=single(),source=JSON.stringify(score.sources);
 for(const rate of [.8,1,1.25])for(const bar of [1,2,4]){
  const context=prepareScoreEditing(score),result=placement.previewScoreMusicalPlacement(context,'higher-answer',{position:{bar,beat:1,fraction:0},rate});
  assert.equal(result.valid,true);
  const plan=compileScoreComposition(result.score),first=plan.timings[0],anchor=plan.placements[0].anchor.time;
  close(first.firstImpact,(bar-1)*4*60/90);close(first.launch,first.firstImpact-anchor/rate);
  close(first.landing-first.launch,score.sources[0].line.terminal.elapsed/rate);
  if(bar===1){close(plan.preRoll,anchor/rate);close(plan.instances[0].start,0);}
  assert.equal(JSON.stringify(result.score.sources),source);
 }
});

test('independent nearest-grid oracle: the full repeated bundle fits and fixed contributions never move',()=>{
 const seed=single(),clip=seed.clips[0],score=createScoreComposition({...seed,grid:grid(90,4),clips:[{...clip,id:'moving',start:25,repeats:2,interval:5},{...clip,id:'fixed',start:5,repeats:2,interval:9}]}),context=prepareScoreEditing(score),before=JSON.stringify(score);
 const result=placement.nearestScoreGridPlacement(context,'moving',{start:0},'nearest');
 assert.equal(result.valid,true);
 const candidates=[];for(let n=0;n<=180;n++){const start=n/6;if(previewScorePlacement(context,'moving',{start}).valid)candidates.push(start);}
 assert.ok(candidates.length);close(result.score.clips.find(c=>c.id==='moving').start,candidates[0]);
 assert.deepEqual(result.score.clips.find(c=>c.id==='fixed'),score.clips[1]);assert.deepEqual(result.score.sources,score.sources);assert.equal(JSON.stringify(score),before);
 assert.equal(previewScorePlacement(context,'moving',{start:candidates[0]-1/6}).valid,false);
});

test('independent grid search agrees with exhaustive previews across tempo, rate, near/far targets and search direction',()=>{
 for(const bpm of [73,90,240])for(const rate of [.8,1.25])for(const start of [0,11.25,118])for(const direction of ['nearest','forward']){
  const score=intentToScore(owner);score.grid=grid(bpm,2);const context=prepareScoreEditing(score),patch={start,rate,repeats:2,interval:5};
  const actual=placement.nearestScoreGridPlacement(context,'higher-answer',patch,direction),expected=[];
  for(let tick=0;tick<=Math.ceil(120*bpm/60*2);tick++){const candidate=tick/2*60/bpm;if(direction==='forward'&&candidate<start-1e-9)continue;if(previewScorePlacement(context,'higher-answer',{...patch,start:candidate}).valid)expected.push(candidate);}
  expected.sort((a,b)=>Math.abs(Math.abs(a-start)-Math.abs(b-start))<=1e-9?b-a:Math.abs(a-start)-Math.abs(b-start));
  assert.equal(actual.valid,!!expected.length,JSON.stringify({bpm,rate,start,direction}));if(actual.valid)close(actual.score.clips.find(c=>c.id==='higher-answer').start,expected[0]);
 }
});

test('independent repetitions: separating actual captures preserves every audio event and allows an isolated answer to move',()=>{
 const seed=single(),clip=seed.clips[0],interval=placement.musicalIntervalToSeconds(2,'bars',grid()),score=createScoreComposition({...seed,clips:[{...clip,repeats:3,interval}]}),original=JSON.stringify(score),result=placement.separateScoreRepeats(prepareScoreEditing(score),clip.id);
 assert.equal(result.valid,true);assert.equal(result.score.clips.length,3);assert.equal(new Set(result.score.clips.map(c=>c.id)).size,3);
 assert.deepEqual(events(result.score),events(score));assert.deepEqual(result.score.sources,score.sources);assert.ok(result.score.clips.every(c=>c.repeats===1));
 const last=result.score.clips.at(-1),moved=previewScorePlacement(prepareScoreEditing(result.score),last.id,{start:last.start+1});assert.equal(moved.valid,true);
 assert.deepEqual(moved.score.clips.slice(0,-1),result.score.clips.slice(0,-1));assert.equal(JSON.stringify(score),original);
 const history=boundScoreHistory([{score,label:'Before separating'}]);assert.deepEqual(history[0].score,score);assert.equal(JSON.stringify(history[0].score),original);
});

test('independent duplication: an obstructed next beat is disclosed, while a complete later copy retains source and tuning identity',()=>{
 const score=single(),context=prepareScoreEditing(score),before=JSON.stringify(score);
 const blocked=placement.duplicateScoreClip(context,'higher-answer',{unit:'beat'});assert.equal(blocked.valid,false);assert.match(blocked.error,/overlap/i);
 assert.ok(blocked.plan,'a conflicting copy retains its complete preview');const repaired=placement.nearestScoreEditGridPlacement(blocked);assert.equal(repaired.valid,true);assert.deepEqual(repaired.score.clips[0],score.clips[0]);assert.equal(repaired.score.clips[1].id,blocked.selectedClipId);assert.deepEqual(repaired.score.sources,score.sources);
 const result=placement.duplicateScoreClip(context,'higher-answer',{unit:'interval',value:2,intervalUnit:'bars'});assert.equal(result.valid,true);assert.equal(result.score.clips.length,2);
 const copy=result.score.clips.find(c=>c.id!=='higher-answer');close(copy.start,16/3);assert.equal(copy.sourceId,score.clips[0].sourceId);assert.equal(copy.tuningId,score.clips[0].tuningId);
 assert.deepEqual(result.score.sources,score.sources);assert.equal(JSON.stringify(score),before);
 const interpreted=placement.duplicateScoreClip(context,'higher-answer',{unit:'interval',value:2,intervalUnit:'bars',patch:{rate:.8}});assert.equal(interpreted.valid,true);assert.deepEqual(interpreted.score.clips[0],score.clips[0]);assert.equal(interpreted.score.clips[1].rate,.8,'pending interpretation applies to copy, not original');
});

test('independent sextet admission: v2 is explicit; legacy schemas, malformed extra parts and duplicate identity remain rejected',()=>{
 const old=intentToScore(owner),six={...old,version:2,parts:[...old.parts,chamberPart('fifth','Fifth'),chamberPart('sixth','Sixth')]};
 assert.equal(validateScoreComposition(six).parts.length,6);assert.equal(importScore(old).composition.version,1);assert.throws(()=>importScore(six),/version|sextet|placement/i);assert.deepEqual(importScore(six,{maxVersion:2}).composition.sources,owner.sources);
 assert.throws(()=>validateScoreComposition({...six,version:1}));
 assert.throws(()=>validateChamberComposition({format:'rail-golf-chamber-composition',version:1,id:six.id,name:six.name,sources:six.sources,parts:six.parts,clips:[]}));
 assert.throws(()=>validateScoreComposition({...six,parts:[...six.parts,chamberPart('seventh')]}));
 assert.throws(()=>validateScoreComposition({...six,parts:six.parts.map((p,i)=>i===5?{...p,unknown:1}:p)}));
 assert.throws(()=>validateScoreComposition({...six,parts:six.parts.map((p,i)=>i===5?{...p,id:six.parts[0].id}:p)}));
 const workspace={format:'rail-golf-counterline-score-workspace',version:1,score:{...emptyScoreStore(),draft:six},phrases:[]};assert.deepEqual(validateScoreWorkspace(workspace).score.draft.sources,owner.sources);
});

test('independent sextet timing: grid edits leave attacks exact and six sparse parts remain cheaper than dense four-part captures',()=>{
 const seed=single(),clip=seed.clips[0],parts=Array.from({length:6},(_,i)=>chamberPart(`voice-${i}`,`Voice ${i+1}`)),six=validateScoreComposition({...seed,version:2,parts,clips:parts.map((p,i)=>({...clip,id:`voice-clip-${i}`,partId:p.id,start:i*4,rate:[.8,1,1.25][i%3]}))});
 const plan=scoreAudioPlan(six),before=JSON.stringify(six.sources);
 for(const bpm of [30,90,137,240])assert.deepEqual(scoreAudioPlan({...six,grid:grid(bpm,8)}).events,plan.events);
 assert.equal(plan.composition.parts.length,6);assert.equal(new Set(plan.events.map(e=>e.partId)).size,6);assert.ok(plan.overlap<36);
 const source=createChamberPhrase(dense.sources[0],dense.acoustics[0]),four=validateScoreComposition({...seed,sources:[source],parts:parts.slice(0,4),clips:parts.slice(0,4).map((p,i)=>({...clip,id:`dense-${i}`,sourceId:source.id,partId:p.id,start:i*.45,anchor:'launch'}))});
 assert.equal(scoreAudioPlan(four).overlap,36);assert.ok(plan.overlap<scoreAudioPlan(four).overlap);
 const overloaded={...six,sources:[source],clips:parts.map((p,i)=>({...clip,id:`dense-six-${i}`,sourceId:source.id,partId:p.id,start:0,anchor:'launch',rate:1.25}))};assert.throws(()=>scoreAudioPlan(overloaded),/overlapping attacks/);
 assert.equal(JSON.stringify(six.sources),before);assert.deepEqual(originalScoreRates(six).sources,six.sources);
});

test('independent storage boundary: historical entry points refuse v2 envelopes and new memory preserves old bytes, CAS and corruption',()=>{
 const score={...single(),version:2},store={...emptyScoreStore(),draft:score},workspace={format:'rail-golf-counterline-score-workspace',version:1,score:store,phrases:[]};
 for(const input of [score,store,workspace]){assert.throws(()=>importScore(input),/version 2/i);assert.equal(importScore(input,{maxVersion:2}).composition.version,2);}
 const prior=JSON.stringify({...emptyScoreStore(),draft:single()}),data=new Map([[SCORE_KEY,prior]]),memory={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 assert.throws(()=>saveScoreStore(memory,store,prior),/historical Score memory/i);assert.equal(data.get(SCORE_KEY),prior);
 const raw=saveScoreStore(memory,store,null,{key:SCORE_PLACEMENT_KEY});assert.equal(data.get(SCORE_KEY),prior);assert.equal(loadScoreStore(memory).store.draft.version,1);assert.equal(loadScoreStore(memory,{key:SCORE_PLACEMENT_KEY}).store.draft.version,2);
 assert.throws(()=>saveScoreStore(memory,store,null,{key:SCORE_PLACEMENT_KEY}),/Another tab/);assert.equal(data.get(SCORE_PLACEMENT_KEY),raw);
 data.set(SCORE_PLACEMENT_KEY,'corrupt original');const broken=loadScoreStore(memory,{key:SCORE_PLACEMENT_KEY});assert.equal(broken.writable,false);assert.equal(broken.raw,'corrupt original');assert.throws(()=>saveScoreStore(memory,store,'corrupt original',{key:SCORE_PLACEMENT_KEY}),/unreadable/);assert.equal(data.get(SCORE_PLACEMENT_KEY),'corrupt original');
});

test('independent edit admission: separating or duplicating at the clip bound fails without dropping physical material',()=>{
 const seed=single(),clip=seed.clips[0],parts=Array.from({length:6},(_,i)=>chamberPart(`bound-${i}`));
 const score=validateScoreComposition({...seed,version:2,parts,clips:Array.from({length:64},(_,i)=>({...clip,id:`bound-clip-${i}`,partId:parts[i%6].id,start:i===0?0:Math.floor(i/6)*8+8,repeats:i===0?2:1,interval:i===0?4:0}))}),context=prepareScoreEditing(score),before=JSON.stringify(score);
 const split=placement.separateScoreRepeats(context,'bound-clip-0');assert.equal(split.valid,false);assert.equal(split.score.clips.length,65,'invalid candidate is disclosed, never trimmed');
 const duplicate=placement.duplicateScoreClip(context,'bound-clip-1',{unit:'interval',value:2,intervalUnit:'bars'});assert.equal(duplicate.valid,false);
 assert.equal(JSON.stringify(score),before);assert.equal(compileScoreComposition(score).instances.length,65);
 const identity=placement.duplicateScoreClip(prepareScoreEditing(seed),'higher-answer',{unit:'interval',value:2,intervalUnit:'bars',newId:'higher-answer'});assert.equal(identity.valid,false);assert.match(identity.error,/duplicate/i);
});
