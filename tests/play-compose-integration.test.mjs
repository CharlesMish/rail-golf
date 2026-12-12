import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {NullEngine,Scene} from '@babylonjs/core';
import {captureInstrument} from '../scripts/play-compose/capture.mjs';
import {playableInstruments} from '../lib/playable-collection.js';
import {shortlistInstruments,researchStudyInstruments} from '../lib/shortlist-audition.js';
import {musicalIntentInstruments} from '../lib/musical-intent-instruments.js';
import {instrumentWorld} from '../lib/instrument-foundry.js';
import {directDragSetup,directReleaseCharge} from '../lib/direct-aim.js';
import {playComposeRestorePath} from '../lib/play-compose-collections.js';
import {saveIntentCapture,queueIntentRestore,readIntentRestore,acknowledgeIntentRestore} from '../lib/intent-bridge.js';
import {loadChamberStore} from '../lib/chamber-model.js';
import {createSurfaceTuning} from '../lib/musical-intent-model.js';
import {compileScoreComposition,createScoreComposition,emptyScoreStore,validateScoreComposition} from '../lib/counterline-score-model.js';
import {importAcoustic,acousticPlan,acousticInterpretation} from '../lib/acoustic-foundry.js';
import {emptyAcousticStore,voiceStoreUpdate,acousticWorkspace,validateAcousticWorkspace,saveAcousticStore,loadAcousticStore} from '../lib/acoustic-studio.js';
import {buildChamberFilmWorld} from '../lib/chamber-film-scene.js';
import {chamberFilmFrames} from '../lib/chamber-film.js';
import {curvedMeshData} from '../lib/curved-receiver.js';
import {counterlineWorldMatch} from '../lib/counterline-worlds.js';
import * as legacy from './fixtures/legacy-worldcraft-model-9c3ace9.mjs';
const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const fixture=await json('../public/play-compose/bow-and-answer.json');
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};

test('all eighteen instruments and research comparisons restore inside the integrated workflow',()=>{
 const rows=[[playableInstruments(),'/lab/play-compose/discover'],[shortlistInstruments(),'/lab/play-compose/shortlist'],[musicalIntentInstruments(),'/lab/play-compose/original'],[researchStudyInstruments(),'/lab/play-compose/studies']];
 assert.equal(rows.slice(0,3).reduce((n,[a])=>n+a.length,0),18);
 const ids=new Set();
 for(const [instruments,path] of rows)for(const instrument of instruments){const entry=instrumentWorld(instrument);assert.equal(playComposeRestorePath(entry.id),path);assert.ok(!ids.has(entry.id));ids.add(entry.id);}
 // A non-catalog source still goes to a bridge capable of loading its exact snapshot.
 assert.equal(playComposeRestorePath('independently-imported'),'/lab/play-compose/original');
});

test('genuine curved capture survives collect, tune, rate, revoice, save, import, Film and silent restore',async()=>{
 const instrument=playableInstruments().find(i=>i.preset.id==='answering-bow-v1'),entry=instrumentWorld(instrument);
 const setup=directDragSetup(entry.world,entry.opening,0,0);setup.charge=directReleaseCharge(entry.world,'set',setup.charge,250);
 const capture=await captureInstrument(instrument,fixture.score.sources[0].line.worldSnapshot.build,setup);
 assert.deepEqual(capture.line.points,fixture.score.sources[0].line.points,'fresh authoritative shot matches the shipped captured path');
 assert.deepEqual(capture.line.performance.impacts.map(i=>i.note),['D4','A4']);
 const local=storage(),collected=saveIntentCapture(local,capture),phrase=loadChamberStore(local).store.phrases[0];
 assert.equal(collected.phrase.id,phrase.id);
 const physical=JSON.stringify(phrase);
 const tuning=createSurfaceTuning(phrase,{id:'integration-c-g',name:'Curved C–G',pitches:[{piece:'bow',midi:60},{piece:'east',midi:67}]});
 const score=createScoreComposition({version:2,name:'Integration workflow',sources:[phrase],parts:[{id:'bow',name:'Bow',gain:.25,pan:0,muted:false,transpose:-12}],tunings:[tuning],clips:[{id:'first',sourceId:phrase.id,partId:'bow',start:0,anchor:'impact',rate:.9,repeats:1,interval:3,tuningId:tuning.id}]});
 const baseline=acousticPlan(acousticInterpretation(score)),plan=compileScoreComposition(score);
 assert.ok(plan.preRoll>0,'complete negative launch pre-roll retained');
 const voices=['heartwood-marimba-dry-v1','heartwood-rosewood-dry-v1','heartwood-marimba-damped-v1'];
 for(const voiceId of voices){const v=acousticInterpretation(score);v.assignments[0].voiceId=voiceId;const voiced=acousticPlan(importAcoustic(JSON.parse(JSON.stringify(v))));
  assert.deepEqual(voiced.events.map(e=>[e.impact.time,e.impact.hz,e.impact.piece]),baseline.events.map(e=>[e.impact.time,e.impact.hz,e.impact.piece]));
  assert.ok(voiced.events.every(e=>e.impact.acousticNote.dynamics==='measured-face-speed'));assert.ok(voiced.duration>=voiced.physicalDuration);
  assert.equal(JSON.stringify(voiced.score.sources[0]),physical);
 }
 assert.ok(Math.abs(baseline.events[0].impact.hz-130.8127826502993)<1e-9,'bow tuned to C then transposed down one octave');
 const saved=voiceStoreUpdate(emptyAcousticStore(),{...emptyScoreStore(),draft:score,compositions:[score]},[{partId:'bow',voiceId:voices[0]}],score.id);
 const edited=voiceStoreUpdate(saved,saved.score,[{partId:'bow',voiceId:voices[2]}]);
 assert.equal(edited.savedVoices[0].assignments[0].voiceId,voices[0]);
 saveAcousticStore(local,edited,null);assert.deepEqual(loadAcousticStore(local).store,edited);
 const imported=validateAcousticWorkspace(JSON.parse(JSON.stringify(acousticWorkspace(edited,[phrase]))));
 assert.deepEqual(imported.studio,edited);assert.equal(JSON.stringify(imported.phrases[0]),physical);
 const session=storage();queueIntentRestore(session,imported.phrases[0]);const request=readIntentRestore(session);
 assert.equal(counterlineWorldMatch([entry],request.phrase.line.worldSnapshot.world).id,entry.id);assert.deepEqual(request.phrase.line.setup,setup);
 assert.ok(acknowledgeIntentRestore(session,request.raw));assert.equal(readIntentRestore(session).phrase,null,'one-shot silent handoff acknowledged');
 const again=await captureInstrument(instrument,fixture.score.sources[0].line.worldSnapshot.build,request.phrase.line.setup);
 assert.deepEqual(again.line.points,capture.line.points);assert.deepEqual(again.line.performance,capture.line.performance);
 const engine=new NullEngine(),scene=new Scene(engine),film=buildChamberFilmWorld(scene,phrase.line,0),bow=film.objectMeshes.get('bow');
 assert.equal(bow.metadata.curvedReceiver,'bow');assert.equal(bow.getTotalIndices(),curvedMeshData('bow').indices.length);assert.equal(bow.physicsBody??null,null);
 const t=plan.instances[0].start+capture.line.performance.impacts[0].time/.9;
 assert.ok(Math.abs(chamberFilmFrames(plan,t)[0].localTime-capture.line.performance.impacts[0].time)<1e-9,'Film samples immutable physical time at the musical rate');
 film.dispose();assert.equal(scene.meshes.length,0);assert.equal(scene.materials.length,0);scene.dispose();engine.dispose();
 assert.equal(JSON.stringify(phrase),physical);
});

test('unsupported curved contracts fail closed and legacy compositions retain original assignments',async()=>{
 const curved=fixture.score.sources[0].line.worldSnapshot.world;
 assert.throws(()=>legacy.validateWorld(curved),/unsupported|missing/i);
 const bad=structuredClone(fixture);bad.score.sources[0].line.worldSnapshot.world.geometry='rail-golf-curved-receiver-v2';assert.throws(()=>importAcoustic(bad));
 const old=await json('../public/counterline-score/after-the-rain-owner-original.json'),imported=importAcoustic(old);
 assert.ok(imported.assignments.every(a=>a.voiceId==='original-v1'));assert.equal(validateScoreComposition(imported.score).sources.length,imported.score.sources.length);
 const dense=acousticInterpretation(await json('../public/counterline-placement/six-part-study.json'));dense.assignments.forEach(a=>a.voiceId='heartwood-bronze-dry-v1');assert.throws(()=>acousticPlan(dense),/capacity exceeded/);
});

test('the separately named audition has genuine independent sources and bounded full-lifetime admission',()=>{
 const value=importAcoustic(fixture),plan=acousticPlan(value);
 assert.equal(new Set(value.score.sources.map(s=>s.line.worldSnapshot.world.id)).size,3);
 assert.equal(plan.attacks,8);assert.equal(plan.peakSources,81);assert.equal(plan.peakNodes,205);
 assert.ok(plan.duration>plan.physicalDuration);assert.equal(value.score.id,'play-compose-bow-and-answer-v1');
});
