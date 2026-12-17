import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  intentToScore, prepareScoreEditing, previewScorePlacement, validateScoreComposition,
  fitScoreAfterPrevious, compileScoreComposition, SCORE_DEFAULT_GRID,
} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {createChamberPhrase,chamberPart} from '../lib/chamber-model.js';
import {createIntentComposition} from '../lib/musical-intent-model.js';
import {
  musicalPositionToSeconds, musicalSecondsToPosition, musicalIntervalToSeconds,
  secondsToMusicalInterval, snapScoreRepeatInterval, previewScoreMusicalPlacement,
  nearestScoreGridPlacement, nearestScoreEditGridPlacement, duplicateScoreClip, separateScoreRepeats,
} from '../lib/counterline-placement.js';

const owner = JSON.parse(fs.readFileSync(new URL('../public/counterline-score/after-the-rain-owner-original.json', import.meta.url)));
const originalBytes = JSON.stringify(owner);
const score = () => intentToScore(owner);
const near = (a,b,epsilon=1e-10) => assert.ok(Math.abs(a-b) <= epsilon, `${a} != ${b}`);
const solo = () => {const s=score();s.clips=[{...s.clips[0],start:0,repeats:1,interval:0}];return s;};
const eventValues = input => scoreAudioPlan(input).events.map(e=>({time:e.impact.time,hz:e.impact.hz,gain:e.impact.gain,piece:e.impact.piece,originalTime:e.originalTime,rate:e.playbackRate}));

test('90 BPM 4/4 coordinates and intervals convert directly without rounded decimal seconds',()=>{
 const g={...SCORE_DEFAULT_GRID,bpm:90};
 assert.equal(musicalIntervalToSeconds(2,'bars',g),16/3);
 assert.equal(musicalIntervalToSeconds(8,'beats',g),16/3);
 assert.equal(musicalPositionToSeconds({bar:3,beat:1,fraction:0},g),16/3);
 assert.deepEqual(musicalSecondsToPosition(16/3,g),{bar:3,beat:1,fraction:0,absoluteBeat:8});
 assert.equal(secondsToMusicalInterval(16/3,'bars',g),2);
 assert.equal(musicalPositionToSeconds({bar:1,beat:1,fraction:.125},g),1/12);
 assert.equal(musicalPositionToSeconds({bar:0,beat:4,fraction:.5},g),-1/3);
 assert.equal(secondsToMusicalInterval(11.349999999999913,'seconds',g),11.349999999999913);
});

test('musical coordinate round-trip retains arbitrary off-grid values to binary64 arithmetic precision',()=>{
 for(const bpm of [30,59.94,90,123.456,240])for(const seconds of [-3.7333333333333227,0,.000001,.019,11.349999999999913,59.999,120]){
  const g={...SCORE_DEFAULT_GRID,bpm},p=musicalSecondsToPosition(seconds,g);
  near(musicalPositionToSeconds({bar:p.bar,beat:p.beat,fraction:p.fraction},g),seconds,Math.max(1e-14,Math.abs(seconds)*Number.EPSILON*8));
  for(const unit of ['seconds','beats','bars'])near(musicalIntervalToSeconds(secondsToMusicalInterval(Math.abs(seconds),unit,g),unit,g),Math.abs(seconds),Math.max(1e-14,Math.abs(seconds)*Number.EPSILON*8));
 }
 for(const p of [{bar:1.1,beat:1},{bar:1,beat:0},{bar:1,beat:5},{bar:1,beat:1,fraction:1},{bar:1,beat:1,fraction:NaN}])assert.throws(()=>musicalPositionToSeconds(p,SCORE_DEFAULT_GRID));
 for(const value of [NaN,Infinity,-1,'2'])assert.throws(()=>musicalIntervalToSeconds(value,'bars',SCORE_DEFAULT_GRID));
 assert.throws(()=>musicalIntervalToSeconds(2,'unknown',SCORE_DEFAULT_GRID));
});

test('repeat spacing snap is explicit, independent of entrance snapping and never changes individual impacts',()=>{
 const s=solo(),id=s.clips[0].id,context=prepareScoreEditing(s);
 for(const subdivision of [1,2,4,8]){
  const g={...s.grid,subdivision,snap:false};
  assert.equal(snapScoreRepeatInterval(5.41,g),snapScoreRepeatInterval(5.41,{...g,snap:true}));
  const spacing=snapScoreRepeatInterval(5.41,g);
  near(spacing*g.bpm/60*subdivision,Math.round(5.41*g.bpm/60*subdivision));
 }
 const p=previewScoreMusicalPlacement(context,id,{position:{bar:1,beat:1},repeats:2,intervalValue:2,intervalUnit:'bars'});
 assert.equal(p.valid,true);assert.equal(p.score.clips[0].interval,16/3);
 const audio=scoreAudioPlan(p.score),n=audio.events.length/2;
 for(let i=0;i<n;i++){near(audio.events[i+n].impact.time-audio.events[i].impact.time,16/3);assert.equal(audio.events[i+n].originalTime,audio.events[i].originalTime);assert.equal(audio.events[i+n].impact.hz,audio.events[i].impact.hz);}
 assert.deepEqual(p.score.sources,s.sources);assert.deepEqual(context.score,s);
});

test('impact coordinate placement aligns the impact, preserves complete negative launch pre-roll and rate',()=>{
 for(const rate of [.8,1,1.25]){
  const s=solo(),id=s.clips[0].id,p=previewScoreMusicalPlacement(prepareScoreEditing(s),id,{position:{bar:1,beat:1},rate});
  assert.equal(p.valid,true);assert.equal(p.timing.firstImpact,0);assert.ok(p.timing.launch<0);near(p.plan.preRoll,-p.timing.launch);
  const source=s.sources.find(v=>v.id===s.clips[0].sourceId);
  near(p.timing.duration,source.line.terminal.elapsed/rate);assert.equal(p.score.clips[0].anchor,'impact');assert.deepEqual(p.score.sources,s.sources);
 }
});

test('owner exact fit remains legal between beats; nearest valid grid fits the complete flight',()=>{
 const s=score(),context=prepareScoreEditing(s),id='higher-answer',before=JSON.stringify(s);
 const bad=previewScorePlacement(context,id,{start:11.25});assert.equal(bad.valid,false);
 const fit=fitScoreAfterPrevious(context,id);assert.equal(fit.valid,true);near(fit.score.clips.find(c=>c.id===id).start,11.35);
 const nearest=nearestScoreGridPlacement(context,id,{start:11.25});assert.equal(nearest.valid,true);near(nearest.score.clips.find(c=>c.id===id).start,35/3);
 assert.equal(nearest.score.clips.find(c=>c.id===id).anchor,'impact');near(nearest.timing.launch,35/3-1.075);
 assert.deepEqual(nearest.score.clips.filter(c=>c.id!==id),s.clips.filter(c=>c.id!==id));assert.equal(JSON.stringify(s),before);
});

test('nearest grid uses deterministic later ties and the complete pending repeat/rate settings',()=>{
 const s=solo(),id=s.clips[0].id,context=prepareScoreEditing(s);
 let p=nearestScoreGridPlacement(context,id,{start:1/6});assert.equal(p.valid,true);near(p.score.clips[0].start,1/3);
 p=nearestScoreGridPlacement(context,id,{start:.5,rate:.8,repeats:2,interval:8});assert.equal(p.valid,true);near(p.score.clips[0].start,2/3);assert.equal(p.score.clips[0].rate,.8);assert.equal(p.score.clips[0].repeats,2);assert.equal(p.score.clips[0].interval,8);
 const invalid=nearestScoreGridPlacement(context,id,{rate:.8,repeats:2,interval:1});assert.equal(invalid.valid,false);assert.match(invalid.error,/own complete flights/);
 assert.equal(nearestScoreGridPlacement(context,id,{start:.4},'forward').score.clips[0].start,2/3);
 assert.equal(nearestScoreGridPlacement(context,id,{rate:0}).valid,false);
});

test('nearest grid matches exhaustive authoritative previews across ordinary owner control variations',()=>{
 const s=score(),context=prepareScoreEditing(s),id='higher-answer';
 for(const rate of [.8,1,1.25])for(const start of [0,8.1,10.9,11.25,11.5,16.1]){
  const patch={start,rate},p=nearestScoreGridPlacement(context,id,patch);
  const candidates=[];
  // Owner score uses half-beat grid: 361 bounded candidate ticks.
  for(let tick=0;tick<=360;tick++){
   const value=tick/2*60/90,result=previewScorePlacement(context,id,{...patch,start:value});
   if(result.valid)candidates.push(value);
  }
  candidates.sort((a,b)=>{const d=Math.abs(a-start)-Math.abs(b-start);return Math.abs(d)<=1e-9?b-a:d;});
  assert.equal(p.valid,candidates.length>0);if(p.valid)near(p.score.clips.find(c=>c.id===id).start,candidates[0]);
 }
});

test('grid fitting refuses exhausted duration without truncating material',()=>{
 const s=solo(),base=s.clips[0],source=s.sources.find(v=>v.id===base.sourceId);
 s.clips=[{...base,id:'a',start:0,anchor:'launch',repeats:16,interval:7.5},{...base,id:'b',start:116.2,anchor:'launch',repeats:1,interval:0}];
 const context=prepareScoreEditing(s),p=nearestScoreGridPlacement(context,'b',{repeats:2,interval:source.line.terminal.elapsed});
 assert.equal(p.valid,false);assert.match(p.error,/No complete placement/);assert.equal(context.score.clips[1].repeats,1);
});

test('duplicate uses the selected anchor and last grouped entrance with source/rate/tuning unchanged',()=>{
 const s=solo(),id=s.clips[0].id;s.clips[0].start=1;s.clips[0].repeats=2;s.clips[0].interval=6;s.clips[0].rate=1.25;
 const context=prepareScoreEditing(s),before=JSON.stringify(s),p=duplicateScoreClip(context,id,{unit:'interval',value:2,intervalUnit:'bars'});
 assert.equal(p.valid,true);assert.equal(p.addedClipIds.length,1);const copy=p.score.clips.at(-1);
 near(copy.start,7+16/3);assert.equal(copy.repeats,1);assert.equal(copy.interval,0);assert.equal(copy.rate,1.25);assert.equal(copy.anchor,'impact');assert.equal(copy.sourceId,s.clips[0].sourceId);assert.equal(copy.tuningId,s.clips[0].tuningId);
 assert.deepEqual(p.score.sources,s.sources);assert.equal(JSON.stringify(s),before);assert.deepEqual(p.score.clips[0],s.clips[0]);
 const pending=duplicateScoreClip(context,id,{unit:'interval',value:10,intervalUnit:'seconds',patch:{start:2,rate:.8,anchor:'launch'}});
 assert.equal(pending.valid,true);assert.deepEqual(pending.score.clips[0],s.clips[0]);assert.equal(pending.score.clips.at(-1).rate,.8);assert.equal(pending.score.clips.at(-1).anchor,'launch');assert.equal(pending.score.clips.at(-1).start,18);
});

test('duplicate to an occupied next beat/bar reports conflict rather than shifting or removing material',()=>{
 const s=solo(),id=s.clips[0].id,context=prepareScoreEditing(s);
 for(const unit of ['beat','bar']){
  const p=duplicateScoreClip(context,id,{unit});assert.equal(p.valid,false);assert.match(p.error,/overlapping/);assert.equal(p.score.clips.length,2);
  assert.throws(()=>validateScoreComposition(p.score),/overlapping/);
  assert.ok(p.plan);assert.ok(p.timing);assert.ok(p.conflicts.length>0);
  near(p.score.clips[1].start,unit==='beat'?2/3:8/3);assert.deepEqual(p.score.clips[0],s.clips[0]);
  const repaired=nearestScoreEditGridPlacement(p);assert.equal(repaired.valid,true);assert.deepEqual(repaired.score.clips[0],s.clips[0]);assert.equal(repaired.score.clips[1].id,p.selectedClipId);assert.deepEqual(repaired.addedClipIds,p.addedClipIds);
  assert.ok(repaired.timing.launch>=context.plan.timings[0].landing-1e-9);assert.deepEqual(repaired.score.sources,s.sources);
 }
 const collision=duplicateScoreClip(context,id,{unit:'interval',value:10,intervalUnit:'seconds',newId:id});assert.equal(collision.valid,false);assert.match(collision.error,/Duplicate/);
 const malformed=duplicateScoreClip(context,id,{unit:'interval',value:0});assert.equal(malformed.valid,false);
});

test('separating repetitions preserves all physical/audio placements and creates independently movable clips',()=>{
 for(const rate of [.8,1,1.25]){
  const s=solo(),id=s.clips[0].id;s.clips[0].rate=rate;s.clips[0].repeats=3;s.clips[0].interval=16/3;
  const before=JSON.stringify(s),p=separateScoreRepeats(prepareScoreEditing(s),id);
  assert.equal(p.valid,true);assert.equal(p.score.clips[0].id,id);assert.equal(p.addedClipIds.length,2);assert.equal(new Set(p.score.clips.map(c=>c.id)).size,3);
  assert.deepEqual(p.score.clips.map(c=>c.start),[0,16/3,32/3]);assert.ok(p.score.clips.every(c=>c.repeats===1&&c.interval===0));assert.deepEqual(p.score.sources,s.sources);
  assert.deepEqual(eventValues(p.score),eventValues(s));assert.equal(JSON.stringify(s),before);
  const moved=previewScorePlacement(prepareScoreEditing(p.score),p.addedClipIds[1],{start:15});assert.equal(moved.valid,true);assert.deepEqual(moved.score.clips.slice(0,2),p.score.clips.slice(0,2));
 }
});

test('separation handles existing generated IDs and rejects clip-count overflow without losing originals',()=>{
 const s=solo(),base=s.clips[0];s.clips=[{...base,repeats:2,interval:5},{...base,id:`${base.id}-repeat-1`,start:20,repeats:1,interval:0}];
 const p=separateScoreRepeats(prepareScoreEditing(s),base.id);assert.equal(p.valid,true);assert.equal(p.addedClipIds[0],`${base.id}-repeat-2`);
 const crowded=solo(),c=crowded.clips[0];crowded.clips=[{...c,id:'group',repeats:2,interval:5}];
 // Sixty-three further clips occupy separate parts only at disjoint times.
 // Use a high performance rate so the full 64-block score fits within 120 s.
 for(let i=0;i<63;i++)crowded.clips.push({...c,id:`c-${i}`,partId:crowded.parts[1+i%3].id,anchor:'launch',rate:1.25,start:Math.floor(i/3)*4,repeats:1,interval:0});
 assert.doesNotThrow(()=>validateScoreComposition(crowded));const failed=separateScoreRepeats(prepareScoreEditing(crowded),'group');
 assert.equal(failed.valid,false);assert.match(failed.error,/bounded clip collection/);assert.equal(crowded.clips.length,64);assert.equal(crowded.clips[0].repeats,2);
});

test('reference BPM changes do not alter an already converted composition or source bytes',()=>{
 const s=solo(),p=previewScoreMusicalPlacement(prepareScoreEditing(s),s.clips[0].id,{repeats:2,intervalValue:2,intervalUnit:'bars'});assert.equal(p.valid,true);
 const a=compileScoreComposition(p.score),b=compileScoreComposition({...p.score,grid:{...p.score.grid,bpm:120}});
 assert.deepEqual(a.instances,b.instances);assert.deepEqual(scoreAudioPlan(p.score).events,scoreAudioPlan({...p.score,grid:{...p.score.grid,bpm:120}}).events);
 assert.equal(JSON.stringify(owner),originalBytes);
});

test('six-part score helpers preserve independent parts and retain original capture bytes',()=>{
 const s=solo();s.version=2;s.parts.push(chamberPart('fifth','Fifth'),chamberPart('sixth','Sixth'));
 const source=s.clips[0];s.clips.push({...source,id:'fifth-phrase',partId:'fifth',start:0},{...source,id:'sixth-phrase',partId:'sixth',start:0});
 const context=prepareScoreEditing(s),p=duplicateScoreClip(context,'sixth-phrase',{unit:'interval',value:2,intervalUnit:'bars'});
 assert.equal(p.valid,true);assert.equal(p.score.version,2);assert.equal(p.score.parts.length,6);assert.deepEqual(p.score.clips.slice(0,-1),s.clips);assert.deepEqual(p.score.sources,s.sources);
 const positioned=previewScoreMusicalPlacement(context,'fifth-phrase',{position:{bar:2,beat:3,fraction:.5}});assert.equal(positioned.valid,true);near(positioned.timing.firstImpact,13/3);
});

test('grid validity remains distinct from unchanged acoustic attack admission',()=>{
 const fixture=JSON.parse(fs.readFileSync(new URL('../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url))).cases.find(f=>f.id==='dense-hairpin').record;
 const source=createChamberPhrase(fixture.sources[0],fixture.acoustics[0]);
 const s=intentToScore(createIntentComposition({sources:[source],parts:Array.from({length:4},(_,i)=>chamberPart(`p${i}`)),clips:Array.from({length:4},(_,i)=>({id:`c${i}`,sourceId:source.id,partId:`p${i}`,start:0,repeats:1,interval:0,anchor:'impact',tuningId:null}))}));
 s.clips.forEach(c=>c.rate=1.25);
 const result=nearestScoreGridPlacement(prepareScoreEditing(s),'c0');assert.equal(result.valid,true);assert.equal(result.audioAdmissible,false);assert.equal(result.attackOverlap,40);assert.match(result.audioError,/36/);assert.throws(()=>scoreAudioPlan(result.score),/40 overlapping attacks/);
});
