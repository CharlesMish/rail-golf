import test from 'node:test';
import assert from 'node:assert/strict';
import {scenePreferences,saveScenePreferences,loadScenePreferences,sceneLevels,sceneMixer} from '../lib/scene-mixer.js';
test('mute follows the listener across places without altering their mix',()=>{
  const data=new Map(),store={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)};
  const p=scenePreferences();
  p.worlds.autumn.gate.on=false;p.worlds.autumn.air.level=.3;p.worlds.timber.pitched.on=false;
  p.muted=true;p.volume=.72;p.weather={preset:'southeast'};
  assert.equal(saveScenePreferences(p,store),true);
  const q=loadScenePreferences(store);
  assert.equal(q.weather,undefined);
  for(const w of Object.keys(q.worlds))assert.equal(sceneLevels(q,w).master,0);
  q.muted=false;assert.equal(sceneLevels(q,'exchange').master,.72);
  assert.equal(sceneLevels(q,'autumn').gate,0);assert.equal(sceneLevels(q,'autumn').air,.3);
  assert.equal(sceneLevels(q,'autumn').pitched,1);assert.equal(sceneLevels(q,'timber').pitched,0);
});
test('the two train pairs are mutually exclusive with independent whistle control',()=>{
  const p=scenePreferences(),levels=()=>sceneLevels(p,'exchange');
  assert.equal(levels().freightCall,1);assert.equal(levels().local,0);
  p.train='local';p.worlds.exchange.call.on=false;
  assert.equal(levels().local,1);assert.equal(levels().localCall,0);
  assert.equal(levels().freight,0);assert.equal(levels().freightCall,0);
});
test('failed storage and invalid levels are safe',()=>{
  const p=scenePreferences({version:1,volume:5,muted:true,worlds:{autumn:{gate:{on:'true',level:-1}}}});
  assert.equal(p.volume,1);assert.equal(p.worlds.autumn.gate.level,0);assert.equal(p.muted,true);
  const fail={getItem(){throw Error()},setItem(){throw Error()}};
  assert.equal(saveScenePreferences(p,fail),false);assert.deepEqual(loadScenePreferences(fail),scenePreferences());
});
test('one shared master, smooth edits and full disconnect',()=>{
  let count=0;const ctx={currentTime:4,createGain(){count++;return {connect(to){this.to=to},disconnect(){count--},gain:{
    cancelAndHoldAtTime(t){assert.equal(t,4)},linearRampToValueAtTime(n,t){assert.equal(t,4.022);this.value=n}}}}};
  const p=scenePreferences(),mix=sceneMixer(ctx,{},p,'timber');
  assert.equal(mix.buses.beam.to,mix.buses.master);
  p.muted=true;mix.update(p);assert.equal(mix.buses.master.gain.value,0);
  mix.dispose();assert.equal(count,0);
});

import {existsSync} from 'node:fs';
import {CLIPS} from '../lib/scene-bank.js';
import {sceneObserver,ambience,sextetCues,SEXTETS} from '../lib/scene-cues.js';
import {createSceneVoice} from '../lib/scene-voices.js';

test('the three arrangements can share a score clock with independent entry times',()=>{
  const preferences=scenePreferences();
  for(const [i,world] of Object.keys(SEXTETS).entries()){
    const base=sextetCues(world),start=i*4,plan=sextetCues(world,start);
    const buses=sceneLevels(preferences,world);
    assert.deepEqual(plan,base.map(c=>({...c,time:c.time+start})));
    assert.ok(plan.some(c=>c.layer==='pitched'));
    for(const [id,[file,offset,duration,lead]] of Object.entries(CLIPS[world])){
      assert.ok(existsSync(new URL('../public/scene-audio/'+file+'.mp3',import.meta.url)),id);
      assert.ok(offset>=0&&duration>0&&lead>=0);
    }
    for(const c of [...base,...ambience(world)]){
      assert.ok(Object.hasOwn(buses,c.layer),c.layer);
      const [,,,lead]=CLIPS[world][c.clip];
      assert.ok(c.time>=0&&c.time+lead<SEXTETS[world].duration,c.clip);
    }
  }
});

test('court proximity is local, catches grazing passes, and rings each chime once per flight',()=>{
  const hits=[],p=sceneObserver('autumn',c=>hits.push(c),()=>{});
  p.sample(0,{x:0,y:0,z:0});
  assert.equal(hits.length,0);
  p.sample(1,{x:-4.8,y:8.5,z:20.6});
  p.sample(1.1,{x:-6,y:8.5,z:20.6});
  p.sample(2,{x:1.5,y:8.5,z:20.6});
  p.sample(3,{x:19.8,y:6.8,z:63.6});
  p.sample(4,{x:-11.25,y:9,z:53});
  assert.deepEqual(hits.map(c=>c.layer),['gate','inn','tower']);
  assert.ok(hits[0].gain>0&&hits[0].gain<hits[1].gain);
});

test('clock and carriage are localized, mill contacts debounce without dropping later strikes',()=>{
  const hits=[],notes=[];
  const observer=w=>sceneObserver(w,c=>hits.push(c.layer),(...n)=>notes.push(n));
  const yard=observer('exchange');
  yard.sample(.24,{x:0,y:0,z:0});
  assert.deepEqual(hits,[]);
  yard.sample(.57,{x:-23,y:13.2,z:35});
  yard.sample(1.26,{x:25,y:10,z:46.985});
  assert.deepEqual(hits,['close','bell','near']);
  const mill=observer('timber');
  for(const t of [1,1.01,1.06,1.21])mill.contact(t,'courtyard-saw',12);
  mill.contact(2,'skip-pad',3);
  assert.deepEqual(notes,[['courtyard-saw',12,1],['courtyard-saw',12,1.21],['skip-pad',3,2]]);
  assert.equal(hits.filter(h=>h==='wheel').length,2);
  assert.ok(hits.includes('pegs'));
});

test('real contact names, speeds and times reach each live instrument on the existing clock',()=>{
  for(const [world,body] of [['autumn','court-gate-roof'],['timber','courtyard-bank-a-0'],['exchange','exchange-west-pier']]){
    let starts=0,connected=false;
    const destination={};
    function node(){
      return {connect(to){if(to===destination)connected=true;return to},disconnect(){},addEventListener(){},start(){starts++},stop(){},
        gain:{setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){}},frequency:{}};
    }
    const clock={currentTime:10,state:'running',sampleRate:44100,createGain:node,createWaveShaper:node,createBufferSource:node,createOscillator:node,
      createBuffer:()=>({copyToChannel(){}})};
    const voice=createSceneVoice(world,()=>clock,(_,key)=>{assert.equal(key,'pitched');return destination});
    const o=sceneObserver(world,()=>{},voice.strike);
    o.contact(.1,body,0);
    assert.equal(starts,0);
    o.contact(1.25,body,10);
    assert.ok(starts>0&&connected,world);
    voice.dispose();
  }
});
