import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createChamberPhrase,createChamberComposition,chamberPart,validateChamberComposition,CHAMBER_KEY} from '../lib/chamber-model.js';
import {createCounterlineEnsemble} from '../lib/counterline-ensemble.js';
import {chamberAudioPlan} from '../lib/chamber-audio.js';
import {INTENT_KEY,INTENT_LIMITS,createSurfaceTuning,validateSurfaceTuning,intentPhraseAnchor,intentSourceSurfaces,intentMidiHz,createIntentComposition,chamberToIntent,compileIntentComposition,validateIntentComposition,originalIntentInterpretation,auditionIntentPart,importIntent,emptyIntentStore,validateIntentStore,validateIntentWorkspace,assertIntentSourceCompatibility,loadIntentStore,saveIntentStore} from '../lib/musical-intent-model.js';
import {impactGain,WORLDCRAFT_RESONANCE_NORMAL_FULL} from '../lib/worldcraft-resonance.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
const original=JSON.parse(await readFile(new URL('../public/chamber-studio/room-for-answers.json',import.meta.url)));
const copy=structuredClone;
const phrase=original.sources[0];
const single=(source=phrase)=>createIntentComposition({id:'test-intent',name:'Intent validator fixture',sources:[source],parts:[chamberPart('one')],clips:[{id:'a',sourceId:source.id,partId:'one',start:0,repeats:1,interval:0,anchor:'launch',tuningId:null}]});
const tuning=()=>createSurfaceTuning(phrase,{id:'c-d-a',name:'A returning answer',pitches:[{piece:'far-w',midi:60},{piece:'near-e',midi:62},{piece:'far-e',midi:69}]});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('converting Chamber v1 is additive and audio/path equivalent with byte-identical original sources',()=>{
 const bytes=JSON.stringify(original),intent=chamberToIntent(original),plan=intentAudioPlan(intent),control=chamberAudioPlan(original);
 assert.equal(JSON.stringify(intent.sources),JSON.stringify(original.sources));assert.deepEqual(plan.events,control.events);assert.deepEqual(plan.instances,control.instances);assert.equal(plan.duration,control.duration);assert.equal(plan.preRoll,0);assert.equal(JSON.stringify(original),bytes);
 assert.deepEqual(validateChamberComposition(original),original);assert.throws(()=>validateChamberComposition(intent),/Unsupported/);
 const roundtrip=importIntent(JSON.parse(JSON.stringify(intent)));assert.deepEqual(roundtrip.composition,intent);
});

test('one surface assignment retunes every return, then whole-part transpose; no source or acoustic sidecar is rewritten',()=>{
 const v=single(),t=tuning();v.tunings=[t];v.clips[0].tuningId=t.id;const bytes=JSON.stringify(v.sources),control=intentAudioPlan(originalIntentInterpretation(v)),plan=intentAudioPlan(v);
 assert.deepEqual(plan.events.map(e=>e.impact.note),['C4','D4','A4','D4','A4']);assert.deepEqual(plan.events.map(e=>e.originalHz),control.events.map(e=>e.originalHz));
 for(let i=0;i<plan.events.length;i++){const a=plan.events[i],b=control.events[i];assert.equal(a.impact.time,b.impact.time);assert.equal(a.impact.gain,b.impact.gain);assert.equal(a.impact.sound,b.impact.sound);assert.equal(a.impact.strike,b.impact.strike);assert.equal(a.nodes,b.nodes);}
 assert.equal(JSON.stringify(plan.composition.sources),bytes);assert.equal(JSON.stringify(v.sources),bytes);assert.deepEqual(plan.instances,control.instances);
 v.parts[0].transpose=-12;assert.equal(intentAudioPlan(v).events[0].impact.hz,intentMidiHz(60)/2);assert.equal(plan.events[1].impact.hz,plan.events[3].impact.hz);assert.equal(plan.events[2].impact.hz,plan.events[4].impact.hz);
 assert.deepEqual(intentSourceSurfaces(phrase).map(s=>[s.piece,s.impacts]),[['far-w',1],['near-e',2],['far-e',2]]);
});

test('tuning compatibility uses exact canonical world identity, survives rename/build change, and refuses unsupported maps',()=>{
 const t=tuning();assert.deepEqual(validateSurfaceTuning(t,phrase),t);assert.throws(()=>validateSurfaceTuning(t,original.sources[1]),/different physical world/);
 const renamed=copy(phrase.line);renamed.id='renamed-build-validator';renamed.worldSnapshot.world.name='Renamed place';renamed.worldSnapshot.build='1234567';const p=createChamberPhrase(renamed,phrase.acoustics);assert.deepEqual(validateSurfaceTuning(t,p),t);
 const v=single(p);v.tunings=[t];v.clips[0].tuningId=t.id;assert.equal(intentAudioPlan(v).events[0].impact.note,'C4');
 for(const mutate of [x=>x.version=2,x=>x.remote='https://example.test',x=>x.pitches.push({...x.pitches[0]}),x=>x.pitches[0].piece='missing',x=>x.pitches[0].midi=47,x=>x.pitches[0].midi=73,x=>x.pitches[0].midi=60.5,x=>x.pitches[0].midi=NaN,x=>x.worldIdentity=JSON.stringify({objects:[{id:'far-w'}]})]){const bad=copy(t);mutate(bad);assert.throws(()=>validateSurfaceTuning(bad));}
 const mismatch=single(original.sources[1]);mismatch.tunings=[t];mismatch.clips[0].tuningId=t.id;assert.throws(()=>validateIntentComposition(mismatch),/different physical world/);
});

test('first qualifying impact uses captured acoustic gain before part settings; quiet earlier contacts remain',()=>{
 // Deliberately changed gains are a validator fixture, NOT new Havok evidence.
 const line=copy(phrase.line);line.id='quiet-anchor-validator';line.performance.impacts.forEach((i,n)=>i.gain=[0,.019,.02,.5,.01][n]);const p=createChamberPhrase(line,null),a=intentPhraseAnchor(p);assert.equal(a.impactIndex,2);assert.equal(a.time,line.performance.impacts[2].time);assert.equal(a.earlierQuiet,1);assert.equal(a.qualifying,2);
 const v=single(p);v.clips[0].anchor='impact';const plan=intentAudioPlan(v);assert.equal(plan.preRoll,a.time);assert.equal(plan.events.length,4);assert.equal(plan.events[0].impact.time,line.performance.impacts[1].time);assert.ok(plan.events[0].impact.time<plan.preRoll);assert.equal(plan.placements[0].musicalImpact,0);
 v.parts[0].muted=true;v.parts[0].gain=0;const silent=intentAudioPlan(v);assert.equal(silent.preRoll,plan.preRoll);assert.equal(silent.events.length,0);assert.equal(silent.placements[0].anchor.time,a.time);
 line.performance.impacts.forEach(i=>i.gain=.019);const allQuiet=createChamberPhrase(line,null),q=single(allQuiet);assert.equal(intentPhraseAnchor(allQuiet).time,null);assert.equal(intentAudioPlan(q).events.length,5);q.clips[0].anchor='impact';assert.throws(()=>compileIntentComposition(q),/no impact meeting/);
 assert.match(a.description,/not a guarantee/);
});

test('first-impact placement at musical zero retains every launch and path sample with one shared pre-roll',()=>{
 const sources=original.sources.slice(0,3),v=createIntentComposition({sources,parts:sources.map((s,i)=>chamberPart(`p${i}`)),clips:sources.map((s,i)=>({id:`c${i}`,sourceId:s.id,partId:`p${i}`,start:0,repeats:2,interval:10,anchor:'impact',tuningId:null}))});const plan=intentAudioPlan(v),expected=Math.max(...sources.map(s=>intentPhraseAnchor(s).time));assert.equal(plan.preRoll,expected);
 for(const placement of plan.placements){near(placement.physicalLaunch+placement.anchor.time,expected);near(placement.musicalLaunch+placement.anchor.time,0);}
 for(const instance of plan.instances){const a=intentPhraseAnchor(instance.source);near(instance.start+a.time,expected+instance.repeat*10);assert.equal(instance.source.line.points[0].t,0);near(instance.end-instance.start,instance.source.line.terminal.elapsed);const events=plan.events.filter(e=>e.instanceId===instance.id);for(const e of events)near(e.impact.time-instance.start,e.originalTime);}
 assert.equal(JSON.stringify(plan.composition.sources),JSON.stringify(sources));assert.ok(plan.instances.every(i=>i.start>=0));
});

test('same-part flight overlap and 120-second bound are checked AFTER musical placement conversion',()=>{
 const a=intentPhraseAnchor(phrase).time,d=phrase.line.terminal.elapsed,v=single();v.clips.push({...v.clips[0],id:'b',start:d+.1,anchor:'impact'});assert.throws(()=>compileIntentComposition(v),/overlapping physical flights/);
 v.clips[0].anchor='impact';v.clips[1].anchor='launch';v.clips[1].start=d-a+.001;const good=compileIntentComposition(v);near(good.instances[1].start,d+.001);
 v.clips[1].start=120-d;assert.throws(()=>compileIntentComposition(v),/120 seconds/);
 const repeated=single();repeated.clips[0]={...repeated.clips[0],anchor:'impact',repeats:2,interval:d-.01};assert.throws(()=>compileIntentComposition(repeated),/overlapping/);
});

test('original tuning comparison and isolated part audition preserve timing and complete source snapshots',()=>{
 const v=chamberToIntent(original),t=tuning();v.tunings=[t];v.clips[0].tuningId=t.id;v.clips[0].anchor='impact';const changed=intentAudioPlan(v),plain=intentAudioPlan(originalIntentInterpretation(v)),solo=intentAudioPlan(auditionIntentPart(v,v.parts[0].id));assert.equal(changed.preRoll,plain.preRoll);assert.equal(solo.preRoll,changed.preRoll);assert.equal(solo.duration,changed.duration);assert.ok(solo.events.every(e=>e.partId===v.parts[0].id));assert.deepEqual(changed.events.map(e=>e.impact.time),plain.events.map(e=>e.impact.time));assert.equal(JSON.stringify(changed.composition.sources),JSON.stringify(plain.composition.sources));assert.throws(()=>auditionIntentPart(v,'missing'),/existing part/);
});

test('historical ensemble and Chamber library imports preserve original settings, sources and old-format authority',()=>{
 const sources=original.sources.slice(0,3),ensemble=createCounterlineEnsemble(sources.map(s=>s.line),sources.map(s=>s.acoustics),{layers:[{gain:.2,muted:false},{gain:.3,muted:true},{gain:.25,muted:false}]}),bytes=JSON.stringify(ensemble),v=importIntent(ensemble);assert.equal(JSON.stringify(ensemble),bytes);assert.ok(v.composition.clips.every(c=>c.anchor==='launch'&&c.tuningId===null));assert.deepEqual(v.composition.parts.map(p=>p.gain),[.2,.3,.25]);assert.deepEqual(v.phrases.map(p=>p.line),sources.map(s=>s.line));
 const oldStore={format:'rail-golf-chamber-library',version:1,phrases:[phrase],compositions:[original],draft:original};const imported=importIntent(oldStore);assert.equal(imported.phrases[0].id,phrase.id);assert.deepEqual(imported.composition.sources,original.sources);assert.equal(imported.compositions.length,1);
});

test('strict workspace export preserves unplaced phrases, reusable tunings and independent saved snapshots',()=>{
 const v=single(),t=tuning();v.tunings=[t];v.clips[0].tuningId=t.id;const workspace={format:'rail-golf-musical-intent-workspace',version:1,intent:{...emptyIntentStore(),tunings:[t],draft:v,compositions:[v]},phrases:original.sources};const bytes=JSON.stringify(workspace),restored=validateIntentWorkspace(JSON.parse(bytes));assert.equal(JSON.stringify(restored),bytes);const imported=importIntent(restored);assert.deepEqual(imported.phrases,original.sources);assert.deepEqual(imported.composition,v);assert.deepEqual(imported.tunings,[t]);
 workspace.intent.tunings=[];workspace.phrases=[];assert.deepEqual(validateIntentWorkspace(workspace).intent.compositions[0].sources,v.sources);
 for(const mutate of [x=>x.version=2,x=>x.script='run',x=>x.phrases.push(x.phrases[0]),x=>x.intent.compositions=Array(9).fill(v)]){const bad=copy(restored);mutate(bad);assert.throws(()=>validateIntentWorkspace(bad));}
 assert.deepEqual(importIntent(t).tunings,[t]);assert.equal(importIntent(t).composition,null);
});

test('intent storage has independent bounded/CAS writes and never replaces corrupt or historical bytes',()=>{
 const bytes=new Map([[CHAMBER_KEY,'original Chamber bytes']]);const storage={getItem:k=>bytes.get(k)??null,setItem:(k,v)=>bytes.set(k,v)},v={...emptyIntentStore(),tunings:[tuning()],draft:single()};const raw=saveIntentStore(storage,v,null);assert.equal(bytes.get(CHAMBER_KEY),'original Chamber bytes');assert.deepEqual(loadIntentStore(storage).store,v);assert.throws(()=>saveIntentStore(storage,v,null),/Another tab/);assert.equal(bytes.get(INTENT_KEY),raw);
 assert.throws(()=>saveIntentStore({...storage,setItem(){throw Error('QuotaExceededError');}},v,raw),/not saved/);assert.equal(bytes.get(INTENT_KEY),raw);
 bytes.set(INTENT_KEY,'{bad');assert.equal(loadIntentStore(storage).writable,false);assert.throws(()=>saveIntentStore(storage,v,'{bad'),/unreadable/);assert.equal(bytes.get(INTENT_KEY),'{bad');bytes.set(INTENT_KEY,'x'.repeat(INTENT_LIMITS.bytes+1));assert.equal(loadIntentStore(storage).writable,false);assert.equal(loadIntentStore(null).writable,false);
 const oversized={...v,padding:'x'.repeat(INTENT_LIMITS.bytes)};assert.throws(()=>validateIntentStore(oversized),/storage bound/);
});

test('intent validation rejects future versions, arbitrary fields, invalid assignments and unbounded placement',()=>{
 const changes=[v=>v.version=2,v=>v.script='remote',v=>v.clips[0].anchor='beat',v=>v.clips[0].tuningId='missing',v=>v.clips[0].start=-1,v=>v.clips[0].start=NaN,v=>v.clips[0].repeats=17,v=>v.clips[0].interval=Infinity,v=>v.clips[0].partId='missing',v=>v.parts[0].transpose=13,v=>v.tunings=Array(25).fill(tuning())];for(const mutate of changes){const v=single();mutate(v);assert.throws(()=>validateIntentComposition(v));}
 // New intents are a separate format; there is no implicit v1 mutation.
 const c=createChamberComposition({sources:[phrase],parts:[chamberPart('one')],clips:[]});assert.equal(chamberToIntent(c).clips.length,0);
});

test('acoustic sidecar interpretation, not raw stored gain, determines the stable musical anchor',()=>{
 // Face speeds/gains are synthetic validator inputs, not a new physical result.
 const line=copy(phrase.line);line.id='sidecar-anchor-validator';const speeds=[.5,1.2,10,10,10];line.performance.impacts.forEach((impact,i)=>impact.gain=impactGain(speeds[i],WORLDCRAFT_RESONANCE_NORMAL_FULL));const acoustics={profile:{version:1,dynamics:'normal-speed',bankVoice:'tuned-even'},normalSpeeds:speeds};const p=createChamberPhrase(line,acoustics);
 assert.ok(line.performance.impacts[1].gain<.02);const a=intentPhraseAnchor(p);assert.equal(a.impactIndex,1);const v=single(p);v.clips[0].anchor='impact';const plan=intentAudioPlan(v);assert.ok(plan.events[0].impact.gain/v.parts[0].gain>=.02);assert.equal(plan.events[0].originalTime,line.performance.impacts[1].time);assert.equal(plan.preRoll,line.performance.impacts[1].time);
});

test('cross-store compatibility rejects conflicting physical histories even when phrase IDs differ',()=>{
 const intent={...emptyIntentStore(),draft:single()};assert.equal(assertIntentSourceCompatibility(intent,[phrase]),true);
 const line=copy(phrase.line);line.createdAt='2026-11-29T12:34:56.000Z';const conflict=createChamberPhrase(line,phrase.acoustics);assert.notEqual(conflict.id,phrase.id);assert.equal(validateIntentStore(intent).draft.sources[0].id,phrase.id);assert.throws(()=>assertIntentSourceCompatibility(intent,[conflict]),/conflicting recorded history/);
 const workspace={format:'rail-golf-musical-intent-workspace',version:1,intent,phrases:[conflict]};assert.throws(()=>validateIntentWorkspace(workspace),/conflicting recorded history/);
});
