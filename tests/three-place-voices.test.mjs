import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {verifyYardRecording,exampleYardRecording} from '../lib/yard-recording.js';
import {comparisonExcerpt,createYardAudio,yardAudition,YARD_VOICES} from '../lib/yard-music-audio.js';
import {journeyPlan} from '../lib/journey-audio.js';

const prior=JSON.parse(readFileSync(new URL('../docs/places-in-harmony/evidence/exchange-journey.json',import.meta.url)));
const take=await verifyYardRecording(prior,havok);

test('the public listening room plays an exact window of the verified #120 shot',()=>{
  const first=comparisonExcerpt(take,'opening');
  assert.deepEqual(first.strikes,[{...prior.strikes[0],time:0}]);
  const group=comparisonExcerpt(take,'cluster');
  assert.deepEqual(group.strikes,prior.strikes.slice(2,6).map(s=>({...s,time:s.time-prior.strikes[2].time})));
  assert.equal(comparisonExcerpt(take,'whole'),take);
  assert.deepEqual(comparisonExcerpt(first,'cluster'),first);
  assert.throws(()=>comparisonExcerpt(take,'anything'));
  assert.throws(()=>comparisonExcerpt({strikes:[]},'opening'));
  assert.throws(()=>comparisonExcerpt({strikes:Array(97).fill(first.strikes[0])},'cluster'));
  assert.deepEqual(prior,take);
});

test('three leads and four interpretations have the same plans in solo and the Film/WAV renderer',async()=>{
  for(const lead of [take,await exampleYardRecording('timber',havok),await exampleYardRecording('autumn',havok)]){
    for(const voice of Object.keys(YARD_VOICES).filter(id=>id!=='original')){
      const played=yardAudition(voice,lead);
      const mix=journeyPlan({take:lead,voice,companions:[]});
      assert.deepEqual(mix.events.map(e=>e.impact),played.notes);
      assert.equal(mix.sourceNodes,played.sources);
      assert.equal(mix.graphNodes,played.nodes);
      assert.equal(mix.duration,Math.max(lead.elapsed,played.duration));
      assert.ok(played.notes.every(e=>e.acousticNote.dynamics==='measured-face-speed'));
    }
  }
});

test('a borrowed Timber clock is read on impact and requested only on replay, never closed or resurrected',()=>{
  const calls=[],messages=[];
  const audio=createYardAudio(s=>messages.push(s),unlock=>{calls.push(unlock);return null;});
  const voice='heartwood-marimba-dry-v1';
  assert.equal(audio.strike(voice,take.strikes[0]),false);
  audio.replay(voice,take,null,0,'opening');
  assert.match(messages.at(-1).notice,/unavailable/);
  audio.setEnabled(false);
  audio.strike(voice,take.strikes[0]);
  audio.dispose();
  audio.replay(voice,take,null,0);
  assert.deepEqual(calls,[false,true]);
});
