import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chamberPart,CHAMBER_LIMITS,validateChamberComposition} from '../lib/chamber-model.js';
import {validateIntentComposition} from '../lib/musical-intent-model.js';
import {SCORE_KEY,SCORE_PLACEMENT_KEY,createScoreComposition,intentToScore,upgradeScoreComposition,addScorePart,removeScorePart,validateScoreComposition,compileScoreComposition,importScore,emptyScoreStore,validateScoreStore,validateScoreWorkspace,loadScoreStore,saveScoreStore,originalScoreRates,originalScoreTuning,auditionScorePart,prepareScoreEditing,previewScorePlacement} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
const owner=JSON.parse(await readFile(new URL('../public/counterline-score/after-the-rain-owner-original.json',import.meta.url)));
const before=JSON.stringify(owner);
const sourceScore=()=>intentToScore(owner);
const six=()=>{let s=upgradeScoreComposition(sourceScore());s=addScorePart(s,{name:'Fifth'});s=addScorePart(s,{name:'Sixth'});return s;};
const storeOf=score=>({...emptyScoreStore(),draft:score,compositions:[{...score,id:`saved-${score.id}`}],tunings:score.tunings});
const memory=()=>{const data=new Map(),writes=[];return {data,writes,getItem:key=>data.get(key)??null,setItem(key,value){writes.push({key,value});data.set(key,value);}};};

test('explicit Score v2 upgrade preserves original timing, pitches, source/acoustic data and default v1',()=>{
 const old=sourceScore(),v2=upgradeScoreComposition(old),a=scoreAudioPlan(old),b=scoreAudioPlan(v2);
 assert.equal(createScoreComposition().version,1);assert.equal(old.version,1);assert.equal(v2.version,2);
 assert.deepEqual({...v2,version:1},old);assert.deepEqual(a.events,b.events);assert.deepEqual(a.instances,b.instances);assert.deepEqual(a.timings,b.timings);
 assert.equal(b.composition.format,'rail-golf-counterline-score-routing');assert.equal(b.composition.version,2);assert.deepEqual(b.composition.clips,[]);
 assert.equal(JSON.stringify(owner),before);assert.deepEqual(v2.sources,owner.sources);
 assert.throws(()=>validateChamberComposition(b.composition),/Unsupported Chamber/);
});

test('six-part admission is explicit; Score v1, Intent v1 and Chamber v1 remain four-part formats',()=>{
 const s=six();assert.equal(s.parts.length,6);assert.equal(validateScoreComposition(s).parts.length,6);assert.equal(CHAMBER_LIMITS.parts,4);
 assert.throws(()=>validateScoreComposition({...s,version:1}),/v1 supports 1–4/);
 assert.throws(()=>validateScoreComposition({...s,parts:[...s.parts,chamberPart('seventh')]}),/v2 supports 1–6/);
 assert.throws(()=>validateIntentComposition({...owner,parts:s.parts}),/1–4 parts/);
 assert.throws(()=>validateChamberComposition({format:'rail-golf-chamber-composition',version:1,id:'legacy-six',name:'Legacy six',parts:s.parts,sources:s.sources,clips:[]}),/1–4 parts/);
 for(const version of [0,3,'2'])assert.throws(()=>validateScoreComposition({...s,version}),/Unsupported/);
});

test('additional parts retain exact mixing validation and cross-boundary identifier uniqueness',()=>{
 const s=six();
 for(const patch of [{gain:.46},{pan:2},{transpose:13},{transpose:.5},{muted:0},{extra:true},{name:''},{id:'bad id'}]){
  const bad=structuredClone(s);Object.assign(bad.parts[5],patch);assert.throws(()=>validateScoreComposition(bad));
 }
 const duplicate=structuredClone(s);duplicate.parts[5].id=duplicate.parts[0].id;assert.throws(()=>validateScoreComposition(duplicate),/Duplicate part/);
 const badSource=structuredClone(s);badSource.sources[0].line.terminal.elapsed+=.1;assert.throws(()=>validateScoreComposition(badSource));
 const tuned=structuredClone(s);tuned.tunings[0].pitches[0].midi=100;assert.throws(()=>validateScoreComposition(tuned),/MIDI note/);
});

test('part addition chooses unused bounded identities and removal never discards a performance',()=>{
 let s=createScoreComposition({version:2,parts:[chamberPart('part-1'),chamberPart('part-3')]});s=addScorePart(s);assert.equal(s.parts.at(-1).id,'part-2');
 assert.throws(()=>addScorePart(s,{id:'part-1'}),/already exists/);assert.throws(()=>addScorePart(sourceScore()),/Upgrade/);
 assert.throws(()=>addScorePart(six()),/six parts/);
 s=removeScorePart(s,'part-2');assert.equal(s.parts.length,2);assert.throws(()=>removeScorePart(s,'missing'),/existing/);
 assert.throws(()=>removeScorePart(createScoreComposition({version:2,parts:[chamberPart('one')]}),'one'),/at least one/);
 const populated=six();assert.throws(()=>removeScorePart(populated,populated.clips[0].partId),/no physical material was discarded/);
 const reduced=removeScorePart(populated,populated.parts[5].id);assert.deepEqual(reduced.clips,populated.clips);assert.deepEqual(reduced.sources,populated.sources);
});

test('v2 part five and six use the same complete-flight overlap rules, impact pre-roll and rate transformations',()=>{
 let s=six();const template=s.clips[0];s.clips=[{...template,id:'five',partId:s.parts[4].id,start:0,repeats:1,rate:.8},{...template,id:'six',partId:s.parts[5].id,start:0,repeats:1,rate:1.25}];
 const plan=compileScoreComposition(s);assert.ok(plan.preRoll>0);assert.equal(plan.instances.length,2);
 for(const instance of plan.instances)assert.ok(Math.abs((instance.end-instance.start)*instance.playbackRate-instance.source.line.terminal.elapsed)<1e-9);
 const conflict=structuredClone(s);conflict.clips[1].partId=conflict.parts[4].id;assert.throws(()=>compileScoreComposition(conflict),/overlapping/);
 const preview=previewScorePlacement(prepareScoreEditing(s),'six',{partId:s.parts[4].id});assert.equal(preview.valid,false);assert.ok(preview.conflicts.length);
 assert.equal(auditionScorePart(s,s.parts[5].id).parts.filter(p=>!p.muted).length,1);
 assert.equal(originalScoreRates(s).clips.every(c=>c.rate===1),true);assert.equal(originalScoreTuning(s).clips.every(c=>c.tuningId===null),true);
});

test('historical import refuses v2 explicitly while new import preserves v1 and v2 exports',()=>{
 const s=six(),store=storeOf(s),workspace={format:'rail-golf-counterline-score-workspace',version:1,score:store,phrases:s.sources};
 for(const input of [s,store,workspace]){assert.throws(()=>importScore(input),/version 2 needs/);const result=importScore(input,{maxVersion:2});assert.equal(result.composition.version,2);assert.deepEqual(result.composition.sources,s.sources);}
 assert.equal(importScore(owner).composition.version,1);assert.equal(importScore(sourceScore(),{maxVersion:2}).composition.version,1);
 assert.deepEqual(validateScoreWorkspace(workspace).score,validateScoreStore(store));
});

test('new memory isolates v2 from old key; all reads, writes and optimistic checks use the selected key',()=>{
 const storage=memory(),old=storeOf(sourceScore()),oldRaw=saveScoreStore(storage,old,null),v2=storeOf(six());
 assert.throws(()=>saveScoreStore(storage,v2,oldRaw),/historical Score memory is unchanged/);assert.equal(storage.data.get(SCORE_KEY),oldRaw);assert.equal(storage.writes.length,1);
 const options={key:SCORE_PLACEMENT_KEY},raw=saveScoreStore(storage,v2,null,options);assert.equal(storage.writes.at(-1).key,SCORE_PLACEMENT_KEY);assert.equal(storage.data.get(SCORE_KEY),oldRaw);
 assert.equal(loadScoreStore(storage).store.draft.version,1);assert.equal(loadScoreStore(storage,options).store.draft.parts.length,6);
 assert.throws(()=>saveScoreStore(storage,v2,null,options),/Another tab/);assert.equal(storage.data.get(SCORE_PLACEMENT_KEY),raw);
 storage.data.set(SCORE_KEY,raw);assert.equal(loadScoreStore(storage).writable,false);assert.equal(storage.data.get(SCORE_KEY),raw);
 assert.throws(()=>saveScoreStore(storage,old,raw),/unreadable/);assert.equal(storage.data.get(SCORE_KEY),raw);
});

test('new memory retains corruption, source conflict, quota and bounded resource protections',()=>{
 const s=six(),options={key:SCORE_PLACEMENT_KEY},storage=memory();storage.data.set(SCORE_PLACEMENT_KEY,'corrupt');
 const loaded=loadScoreStore(storage,options);assert.equal(loaded.writable,false);assert.equal(loaded.raw,'corrupt');assert.throws(()=>saveScoreStore(storage,storeOf(s),'corrupt',options),/unreadable/);assert.equal(storage.writes.length,0);
 assert.throws(()=>loadScoreStore(storage,{key:'unapproved'}),/namespace/);
 const valid=memory(),store=storeOf(s),raw=saveScoreStore(valid,store,null,options);valid.setItem=()=>{throw Error('quota');};assert.throws(()=>saveScoreStore(valid,store,raw,options),/not saved/);assert.equal(valid.data.get(SCORE_PLACEMENT_KEY),raw);
 const tooMany=structuredClone(s);tooMany.clips=Array.from({length:65},(_,i)=>({...s.clips[0],id:`clip-${i}`}));assert.throws(()=>validateScoreComposition(tooMany),/bounded clip/);
 const tooLong=structuredClone(s);tooLong.clips[0].start=120;assert.throws(()=>validateScoreComposition(tooLong),/120 seconds/);
});
