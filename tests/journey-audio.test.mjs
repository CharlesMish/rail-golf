import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {exampleYardRecording} from '../lib/yard-recording.js';
import {journeyPlan,renderJourney} from '../lib/journey-audio.js';
import {validateAcoustic} from '../lib/acoustic-foundry.js';
import {YARD_VOICES} from '../lib/yard-music-audio.js';
import {createChamberPhrase} from '../lib/chamber-model.js';

const fixture=path=>JSON.parse(readFileSync(new URL('../public/'+path,import.meta.url)));
const take=await exampleYardRecording(havok);
const {score}=validateAcoustic(fixture('play-compose/bow-and-answer.json'));
const voice='heartwood-marimba-dry-v1';
const first={phrase:score.sources[1],voice:'heartwood-muted-bronze-dry-v1',lower:true,offset:2};
const second={phrase:score.sources[0],voice:'heartwood-rosewood-dry-v1',lower:false,offset:6.4};
const mix={take,voice,companions:[first,second]};

test('the Exchange lead and two independent Counterline replies retain every measured timing and full tail',()=>{
  const before=JSON.stringify(mix);
  const result=journeyPlan(mix);
  const times=part=>result.events.filter(e=>e.partId===part).map(e=>e.impact.time);
  assert.deepEqual(times('lead'),take.strikes.map(s=>s.time));
  for(const [i,reply] of mix.companions.entries()){
    const expected=reply.phrase.line.performance.impacts.map(e=>e.time+reply.offset);
    assert.deepEqual(times('reply-'+i),expected);
  }
  assert.equal(result.sourceNodes,194);
  assert.equal(result.graphNodes,464);
  assert.equal(result.overlap,5);
  assert.equal(result.physicalDuration,take.elapsed);
  assert.equal(result.duration,Math.max(...result.events.map(e=>e.lifetime+e.impact.time)));
  assert.ok(result.duration>result.physicalDuration);
  for(const id of Object.keys(YARD_VOICES).filter(id=>id!=='original')){
    assert.equal(journeyPlan({...mix,voice:id}).attacks,17);
  }
  assert.equal(JSON.stringify(mix),before);
});

test('no synthetic architecture, fake face speeds, extra parts or invalid offsets',()=>{
  assert.throws(()=>journeyPlan({...mix,take:{...take}}),/Verify/);
  assert.throws(()=>journeyPlan({...mix,voice:'original'}));
  assert.throws(()=>journeyPlan({...mix,companions:[first,second,first]}),/two/);
  for(const offset of [-1,NaN,Infinity,61]){
    assert.throws(()=>journeyPlan({...mix,companions:[{...first,offset}]}),/entrance/);
  }
  const phrase=createChamberPhrase(first.phrase.line,null,first.phrase.name);
  assert.throws(()=>journeyPlan({...mix,companions:[{...first,phrase}]}),/measured/);
  assert.equal(journeyPlan({...mix,companions:[{...first,phrase,voice:'original-v1'}]}).attacks,15);
});

test('the full mix is admitted before any audio work, even for widely separated parts',async ()=>{
  const phrase=fixture('counterline-score/after-the-rain-owner-original.json').sources.find(p=>p.line.performance.impacts.length===7);
  const dense={...mix,companions:[{...first,phrase},{...first,phrase,offset:50}]};
  assert.throws(()=>journeyPlan(dense),/Too many ringing notes/);
  let opened=0;
  await assert.rejects(renderJourney(dense,{OfflineAudioContext:class{constructor(){opened++;}}}),/Too many ringing notes/);
  assert.equal(opened,0);
  const lighter=dense.companions.map(c=>({...c,voice:'original-v1'}));
  assert.equal(journeyPlan({...mix,companions:lighter}).attacks,26);
});
