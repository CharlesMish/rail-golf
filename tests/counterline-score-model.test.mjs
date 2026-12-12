import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {intentToScore,compileScoreComposition,validateScoreComposition,prepareScoreEditing,previewScorePlacement,fitScoreAfterPrevious,fitScoreToGap,snapScoreTime,scoreBeatPosition,scoreClipImpacts,createScoreComposition,originalScoreRates,originalScoreTuning,auditionScorePart,emptyScoreStore,validateScoreStore,validateScoreWorkspace,importScore,loadScoreStore,saveScoreStore,SCORE_KEY,SCORE_DEFAULT_GRID,assertScoreSourceCompatibility} from '../lib/counterline-score-model.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
const original=JSON.parse(fs.readFileSync(new URL('../public/musical-intent/after-the-rain.json',import.meta.url))),clone=structuredClone;
const score=()=>intentToScore(original),approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
function memory(initial=null){let raw=initial;return{getItem:()=>raw,setItem:(key,value)=>{assert.equal(key,SCORE_KEY);raw=value;},value:()=>raw};}

test('score conversion is additive, exact rate-one audio parity and unchanged source bytes',()=>{
 const input=clone(original),before=JSON.stringify(input),s=intentToScore(input),p=compileScoreComposition(s),old=intentAudioPlan(input),audio=scoreAudioPlan(s);
 assert.equal(JSON.stringify(input),before);assert.deepEqual(s.sources,input.sources);assert.deepEqual(p.composition.clips,[]);
 assert.deepEqual(audio.events.map(e=>[e.impact.time,e.impact.hz,e.impact.gain,e.originalTime,e.originalHz]),old.events.map(e=>[e.impact.time,e.impact.hz,e.impact.gain,e.originalTime,e.originalHz]));
 assert.equal(p.instances.length,old.instances.length);assert.ok(p.instances.every(i=>i.playbackRate===1));
});
test('rate uniformly scales launch approach, contacts and landing while preserving musical anchor',()=>{
 for(const rate of [.8,1,1.25]){const s=score();s.clips=s.clips.slice(0,1).map(c=>({...c,start:0,repeats:1,rate}));const p=compileScoreComposition(s),source=s.sources.find(v=>v.id===s.clips[0].sourceId),t=p.timings[0],audio=scoreAudioPlan(s);
  approx(t.firstImpact,0);approx(t.launch,-source.line.performance.impacts[0].time/rate);approx(t.landing-t.launch,source.line.terminal.elapsed/rate);approx(p.preRoll,-t.launch);
  for(const e of audio.events)approx(e.impact.time,p.instances[0].start+e.originalTime/rate);
  assert.deepEqual(s.sources,original.sources);
 }
});
test('same-part repeats reject slower overlapping flights and allow exact scaled boundaries',()=>{
 const s=score();s.clips=[{...s.clips[0],start:0,repeats:2,rate:.8}];const source=s.sources.find(v=>v.id===s.clips[0].sourceId);s.clips[0].interval=source.line.terminal.elapsed/.8;
 assert.doesNotThrow(()=>validateScoreComposition(s));s.clips[0].interval-=1e-5;assert.throws(()=>validateScoreComposition(s),/overlapping/);
});
test('grid changes leave all performances unchanged and snap is shared across reference views',()=>{
 const s=score(),p=compileScoreComposition(s);for(const bpm of [30,90,240])for(const subdivision of [1,2,4,8]){
  const grid={bpm,subdivision,snap:true,view:'beats'},n=compileScoreComposition({...s,grid});assert.deepEqual(n.instances,p.instances);
  const snapped=snapScoreTime(11.35,grid),step=60/bpm/subdivision;approx(snapped/step,Math.round(11.35/step));assert.equal(snapped,snapScoreTime(11.35,{...grid,view:'seconds'}));
 }
 assert.equal(snapScoreTime(11.35,SCORE_DEFAULT_GRID),11.35);assert.deepEqual(scoreBeatPosition(0,SCORE_DEFAULT_GRID),{bar:1,beat:1,fraction:0,absoluteBeat:0});assert.equal(scoreBeatPosition(-1,{...SCORE_DEFAULT_GRID,bpm:60}).bar,0);
});
test('preview and exact commit agree for anchors, rates, repeat bounds and malformed controls',()=>{
 const s=score(),context=prepareScoreEditing(s),id=s.clips[0].id;
 for(const patch of [{start:2.34},{rate:.8},{anchor:'launch'},{repeats:16,interval:0},{rate:1.251},{start:-.01},{rate:NaN},{rate:'1'},{sourceId:'fake'}]){
  const preview=previewScorePlacement(context,id,patch);let valid=true;try{validateScoreComposition({...s,clips:s.clips.map(c=>c.id===id?{...c,...patch}:c)});}catch{valid=false;}
  assert.equal(preview.valid,valid,JSON.stringify(patch));if(preview.valid)assert.deepEqual(validateScoreComposition(preview.score),preview.score);
 }
 assert.throws(()=>previewScorePlacement({score:s},id,{start:1}),/Prepare/);assert.deepEqual(context.score,s);
});
test('gap fit moves only selected bundle, preserves repeat spacing and refuses self-overlap',()=>{
 const s=score(),base=s.clips[0],source=s.sources.find(v=>v.id===base.sourceId),duration=source.line.terminal.elapsed;
 s.clips=[{...base,id:'a',start:0,anchor:'launch',repeats:1,interval:0},{...base,id:'b',start:15,anchor:'launch',repeats:2,interval:5}];
 const context=prepareScoreEditing(s),gap=fitScoreToGap(context,'b',0);assert.equal(gap.valid,true);approx(gap.score.clips[1].start,duration);assert.deepEqual(gap.score.clips[0],s.clips[0]);assert.equal(gap.score.clips[1].interval,5);
 const after=fitScoreAfterPrevious(context,'b');approx(after.score.clips[1].start,duration);
 const bad=previewScorePlacement(context,'b',{interval:1});assert.equal(bad.valid,false);
});
test('original rate comparison refuses new overlaps rather than moving neighboring material',()=>{
 const s=score(),c=s.clips[0],source=s.sources.find(v=>v.id===c.sourceId);s.clips=[{...c,start:0,anchor:'launch',rate:1.25,repeats:2,interval:source.line.terminal.elapsed/1.25}];
 assert.doesNotThrow(()=>validateScoreComposition(s));assert.throws(()=>originalScoreRates(s),/overlapping/);assert.equal(s.clips[0].rate,1.25);
});
test('pitch helper applies repeated surface tuning then transposition, without editing source',()=>{
 const s=score();s.parts=s.parts.map(p=>({...p,transpose:7}));const context=prepareScoreEditing(s),audio=scoreAudioPlan(s);
 for(const c of s.clips)for(const impact of scoreClipImpacts(context,c.id)){
  const event=audio.events.find(e=>e.instanceId===`${c.id}:0`&&e.impactIndex===impact.index);if(event)approx(impact.hz,event.impact.hz);
 }
 assert.deepEqual(s.sources,original.sources);assert.ok(originalScoreTuning(s).clips.every(c=>c.tuningId===null));const solo=auditionScorePart(s,s.parts[1].id);assert.ok(solo.parts.every(p=>p.muted===(p.id!==s.parts[1].id)));
});
test('new store and workspace round-trip preserve old exports and refuse stale/corrupt/quota writes',()=>{
 const s=score(),store={...emptyScoreStore(),draft:s,compositions:[s]},storage=memory();const raw=saveScoreStore(storage,store,null);assert.deepEqual(loadScoreStore(storage).store,store);
 assert.throws(()=>saveScoreStore(storage,store,null),/Another tab/);const corrupt=memory('{oops');assert.equal(loadScoreStore(corrupt).writable,false);assert.throws(()=>saveScoreStore(corrupt,store,'{oops'),/unreadable/);assert.equal(corrupt.value(),'{oops');
 assert.throws(()=>saveScoreStore({getItem:()=>null,setItem:()=>{throw Error('quota');}},store,null),/not saved/);
 const workspace={format:'rail-golf-counterline-score-workspace',version:1,score:store,phrases:s.sources};assert.deepEqual(validateScoreWorkspace(workspace),workspace);assert.deepEqual(importScore(workspace).composition,s);assert.deepEqual(importScore(original).composition,s);assert.deepEqual(importScore(s).composition,s);
 assert.equal(assertScoreSourceCompatibility(store,s.sources),true);assert.throws(()=>validateScoreStore({...store,compositions:Array.from({length:9},()=>s)}),/eight/);assert.equal(storage.value(),raw);
});
test('limits reject oversized data, unknown format fields, rates and grids without source mutation',()=>{
 const s=score();for(const value of [{...s,version:3},{...s,extra:true},{...s,grid:{...s.grid,bpm:0}},{...s,grid:{...s.grid,subdivision:3}},{...s,name:'x'.repeat(3600001)}])assert.throws(()=>validateScoreComposition(value));
 assert.throws(()=>createScoreComposition({parts:Array.from({length:5},(_,i)=>({...s.parts[0],id:`p${i}`}))}),/1–4/);assert.deepEqual(s.sources,original.sources);
});
test('pointer preview uses prepared metadata without revalidating captured trajectory samples',()=>{
 const context=prepareScoreEditing(score()),id=context.score.clips[0].id;
 // A full source validation would read points. Prepared pointer previews use only
 // cached timings/impacts and exact world identity, never the large path arrays.
 context.score.sources=context.score.sources.map(source=>({...source,line:new Proxy(source.line,{get(target,key){if(key==='points')throw Error('Pointer preview read historical path samples');return Reflect.get(target,key);}})}));
 for(let n=0;n<50;n++){const p=previewScorePlacement(context,id,{start:n/100});assert.ok(p.plan);}
});

test('fit operations preserve pending anchor/rate/repeat controls even when their preview conflicts',()=>{
 const s=score(),base=s.clips[0],source=s.sources.find(v=>v.id===base.sourceId);s.clips=[{...base,id:'a',start:0,anchor:'launch',repeats:1,interval:0},{...base,id:'b',start:15,anchor:'launch',repeats:1,interval:0}];
 const context=prepareScoreEditing(s),patch={start:1,anchor:'impact',rate:.8,repeats:2,interval:8};
 assert.equal(previewScorePlacement(context,'b',patch).valid,false);
 for(const fitted of [fitScoreAfterPrevious(context,'b',patch),fitScoreToGap(context,'b',0,patch)]){
  assert.equal(fitted.valid,true);const clip=fitted.score.clips.find(c=>c.id==='b');assert.equal(clip.rate,.8);assert.equal(clip.anchor,'impact');assert.equal(clip.repeats,2);assert.equal(clip.interval,8);approx(fitted.timing.launch,source.line.terminal.elapsed);
 }
 assert.equal(fitScoreAfterPrevious(context,'b',{rate:8}).valid,false);assert.deepEqual(context.score,s);
});
