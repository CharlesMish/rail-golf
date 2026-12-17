import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {RAMP_CASES} from '../scripts/exchange-yard/play-measure.mjs';
import {OPEN_YARD as ordinary} from '../lib/open-yard.js';
import {EXCHANGE_RAMP_SOLIDS} from '../lib/places-architecture.js';
import {createYardRecorder,createYardStudy,LONG_OPENING,PITCHES} from '../lib/yard-music.js';
import {yardAudition,yardCompanions,YARD_VOICES,createYardAudio} from '../lib/yard-music-audio.js';
import {validateCounterlineRecording} from '../lib/counterline-recording.js';
const score=JSON.parse(readFileSync(new URL('../public/play-compose/bow-and-answer.json',import.meta.url)));
const concert='heartwood-marimba-dry-v1';

test('each architectural solid has a pentatonic pitch and the ground has none',()=>{
  assert.deepEqual(new Set(EXCHANGE_RAMP_SOLIDS.map(s=>s.id)),new Set(Object.keys(PITCHES)));
  for(const midi of Object.values(PITCHES))assert.ok([0,2,4,7,9].includes(midi%12));
  assert.equal(PITCHES.street,undefined);
});

test('full Havok paths, contacts, evidence and timings match the ordinary yard at both stations',()=>{
  const study=createYardStudy(),base=architectureHarness(ordinary),music=architectureHarness(study.config);
  try{
    for(const setup of [LONG_OPENING,ordinary.defaultSetup,RAMP_CASES['grand-tour'].setup,
      RAMP_CASES['roof-to-roof-freight'].setup,RAMP_CASES['canopy-send'].setup,
      RAMP_CASES['miss-over-everything'].setup,RAMP_CASES['miss-short'].setup]){
      const actual=music.shoot(setup,{fullPath:true}),reference=base.shoot(setup,{fullPath:true});
      assert.deepEqual(actual,reference);
      const take=study.getSnapshot().capture;
      assert.equal(take.elapsed,reference.record.elapsed);
      for(const strike of take.strikes){
        const contact=reference.impacts.find(e=>e.time===strike.time&&e.body==='exchange-'+strike.piece);
        assert.ok(contact, 'each note needs a real physical callback');
        const {incoming,normal,point}=contact;
        assert.deepEqual(Object.values(strike.point),point);
        const measured=Math.abs(incoming.reduce((n,v,i)=>n+v*normal[i],0))/Math.hypot(...normal);
        assert.ok(Math.abs(strike.normalSpeed-measured)<1e-9);
      }
      if(setup===LONG_OPENING){
        assert.equal(take.strikes.length,12);
        assert.equal(new Set(take.strikes.map(n=>n.piece)).size,9);
        assert.equal(take.strikes.filter(n=>n.piece==='freight-dock').length,4);
        assert.equal(reference.record.elapsed.toFixed(3),'13.650');
        assert.deepEqual(take.strikes.map(n=>n.note),['G3','E4','E5','C4','A4','D4','C3','G4','E3','C3','C3','C3']);
        assert.throws(()=>validateCounterlineRecording(take));
      }
      if(setup===RAMP_CASES['miss-short'].setup||setup===RAMP_CASES['miss-over-everything'].setup)
        assert.equal(take.strikes.length,0);
    }
    music.session.action('retry');music.session.fire(LONG_OPENING);
    for(let i=0;i<135;i++)music.step();
    assert.ok(study.getSnapshot().strikes.length);
    music.session.action('stop');
    assert.equal(study.getSnapshot().capture,null);
  }finally{base.dispose();music.dispose();}
});

test('missing, weak or malformed face evidence and rolling callbacks cannot become notes',()=>{
  const r=createYardRecorder(LONG_OPENING);
  const e={normal:{x:0,y:0,z:2},point:{x:0,y:4,z:57}},id='exchange-loading-ramp';
  assert.equal(r.contact(id,0,e),null);
  r.beforeStep({x:13,y:12,z:0});
  assert.equal(r.contact(id,1,e),null);
  r.beforeStep({x:13,y:12,z:8});
  assert.equal(r.contact(id,2,{...e,normal:{x:NaN,y:0,z:2}}),null);
  assert.equal(r.contact(id,3,{...e,normal:null}),null);
  assert.equal(r.contact('exchange-street',4,e),null);
  assert.equal(r.contact('loading-ramp',4,e),null);
  assert.equal(r.contact(id,4,e).normalSpeed,8);
  for(let i=1;i<90;i++)assert.equal(r.contact(id,4+5*i/120,e),null);
  assert.equal(r.contact(id,9,e).normalSpeed,8);
  e.point.x=23;
  const take=r.finish(9.1,'first-ground-contact');
  assert.equal(take.strikes[0].point.x,0);
  assert.equal(take.strikes.length,2);
  assert.throws(()=>{take.strikes[0].point.x=25;});
  assert.equal(r.finish(9.1,'interrupted'),null);
  assert.equal(r.finish(60,'safety-timeout'),null);
  for(let i=0;i<95;i++)r.contact(id,10+i/10,e);
  assert.equal(r.excess,true);
  assert.equal(r.finish(20,'first-ground-contact'),null,'never offer a partial take');
});

test('companion replay preserves validated source timing, uses complete source lifetimes and refuses excessive takes',()=>{
  const study=createYardStudy(),h=architectureHarness(study.config);
  try{
    h.shoot(LONG_OPENING);
    const take=study.getSnapshot().capture,original=JSON.stringify(take);
    const companions=yardCompanions(score);
    assert.equal(companions.length,3);
    for(const [i,companion] of companions.entries()){
      const source=score.score.sources[i];
      assert.deepEqual(companion.strikes.map(s=>s.normalSpeed),source.acoustics.normalSpeeds);
      assert.deepEqual(companion.strikes.map(s=>s.time),source.line.performance.impacts.map(e=>e.time));
      const plan=yardAudition(concert,take,companion,1.5);
      assert.deepEqual(plan.notes.map(n=>n.time),[...take.strikes.map(n=>n.time),...companion.strikes.map(n=>n.time+1.5)].sort((a,b)=>a-b));
      assert.equal(plan.duration,Math.max(...plan.notes.map(n=>n.time+n.acousticNote.duration)));
      if(i===1)assert.equal(plan.sources,174);
    }
    for(const voice of Object.keys(YARD_VOICES).filter(v=>v!=='original')){
      const plan=yardAudition(voice,take);
      assert.equal(plan.notes.length,12);
      assert.ok(plan.duration>take.strikes.at(-1).time);
      if(voice===concert)assert.equal(plan.sources,135);
    }
    const wrong=structuredClone(score);wrong.score.sources[0].acoustics.normalSpeeds[0]=null;
    assert.throws(()=>yardCompanions(wrong));
    assert.throws(()=>yardAudition('original',take));
    assert.throws(()=>yardAudition(concert,{strikes:Array(60).fill(take.strikes[0])}),/budget/);
    assert.throws(()=>yardAudition(concert,take,null,NaN));
    assert.equal(JSON.stringify(take),original);
  }finally{h.dispose();}
});

test('future impacts never displace active tails, mute and disposal remove all scheduled branches',t=>{
  const started=new Set(),contexts=[],pendingStops=new Set();
  let defer=false;
  class Param {setTargetAtTime(){}setValueAtTime(){}linearRampToValueAtTime(){}}
  class Node extends EventTarget {
    gain=new Param();frequency=new Param();
    connect(out){return out;}
    disconnect(){}
    start(){started.add(this);}
    stop(time){
      if(time)return;
      if(defer){pendingStops.add(this);return;}
      started.delete(this);this.dispatchEvent(new Event('ended'));
    }
  }
  class Context {
    currentTime=0;sampleRate=44100;state='running';destination=new Node();
    constructor(){contexts.push(this);}
    createGain(){return new Node();}createOscillator(){return new Node();}
    createBufferSource(){return new Node();}createWaveShaper(){return new Node();}
    createBuffer(){return {copyToChannel(){}};}
    close(){this.state='closed';}
  }
  const prior=globalThis.AudioContext;
  globalThis.AudioContext=Context;
  t.after(()=>{globalThis.AudioContext=prior;});
  const a=createYardAudio(()=>{}),s={time:0,normalSpeed:22,hz:240};
  assert.equal(a.strike(concert,s),false);
  assert.equal(contexts.length,0);
  assert.equal(a.unlock(),true);
  assert.equal(a.strike('original',s),true);assert.equal(started.size,0);
  let dropped=0;
  for(let i=0;i<60;i++)if(!a.strike(concert,s))dropped++;
  assert.ok(dropped>0&&dropped<60);
  const reserved=started.size;
  assert.ok(reserved>180&&reserved<=240);
  contexts[0].currentTime=300;
  assert.equal(a.strike(concert,s),false,'waiting for real end notifications');
  assert.equal(started.size,reserved);
  defer=true;
  a.replay(concert,{strikes:[s]},null,0);
  assert.equal(started.size,reserved,'stopped jobs remain reserved until the last ended');
  assert.equal(pendingStops.size,reserved);
  defer=false;
  for(const node of pendingStops)node.stop();
  assert.equal(started.size,yardAudition(concert,{strikes:[s]}).sources);
  a.setEnabled(false);assert.equal(started.size,0);
  a.setEnabled(true);assert.equal(started.size,0);
  a.replay(concert,{strikes:[s]},null,0);assert.ok(started.size);
  a.dispose();a.dispose();assert.equal(started.size,0);assert.equal(contexts.length,1);
  assert.equal(contexts[0].state,'closed');
});
