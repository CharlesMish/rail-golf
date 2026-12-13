import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {architectureHarness,havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {AUTUMN_V3,autumnSolids} from '../lib/autumn-v3.js';
import {AUTUMN_MUSIC,AUTUMN_OPENING} from '../lib/autumn-resonance.js';
import {TIMBER_MUSIC} from '../lib/timber-resonance.js';
import {createYardStudy} from '../lib/yard-music.js';
import {YARD_BUDGET,YARD_VOICES,yardAudition} from '../lib/yard-music-audio.js';
import {createPlaceNotes} from '../lib/yard-pitch.js';
import {
  createYardShelf,exampleYardRecording,inspectYardRecording,isVerifiedYardRecording,
  recordingWorld,verifyYardRecording,YARD_LIMITS,
} from '../lib/yard-recording.js';

const portable=value=>JSON.parse(JSON.stringify(value));
const exchange=await exampleYardRecording(havok);
const autumn=await exampleYardRecording('autumn',havok);
const timber=await exampleYardRecording('timber',havok);

test('the owner-played Exchange file remains byte-for-byte reproducible, and its shelf accepts only v1',async()=>{
  const file=await readFile(new URL('../docs/places-in-harmony/evidence/exchange-journey.json',import.meta.url),'utf8');
  const historical=await verifyYardRecording(JSON.parse(file),havok);
  assert.equal(recordingWorld(historical),'exchange');
  assert.equal(JSON.stringify({...exchange,build:historical.build}),file.trim());
  let raw=null;
  const shelf=createYardShelf({localStorage:{getItem:()=>raw,setItem:(_,v)=>{raw=v;}}},havok);
  shelf.collect(historical);
  const saved=raw;
  for(const other of [timber,autumn])assert.throws(()=>shelf.collect(other));
  assert.equal(raw,saved);
  assert.deepEqual(shelf.entries(),[historical]);
});

test('Autumn V3 geometry authority covers every physical face, including silent and terminal surfaces',()=>{
  const solids=autumnSolids(),hash=createHash('sha256');
  assert.equal(solids.length,autumn.geometry.bodies);
  assert.equal(solids.reduce((n,s)=>n+s.indices.length/3,0),autumn.geometry.triangles);
  for(const {id,positions,indices} of solids){
    hash.update(id).update(new Float32Array(positions)).update(new Uint32Array(indices));
    assert.ok(AUTUMN_MUSIC.validPiece(id));
    const pitch=AUTUMN_MUSIC.pitch(id);
    if(/maple|stones|gravel/.test(id))assert.equal(pitch,null);
    else assert.ok([0,2,4,7,9].includes(pitch%12));
  }
  assert.equal(autumn.geometry.sha256,hash.digest('hex'));
  assert.equal(AUTUMN_MUSIC.validPiece('west-inner-stones'),false);
});

test('all four Autumn stations preserve complete ordinary Havok paths, events and raw contact dynamics',async()=>{
  const study=createYardStudy('autumn');
  const ordinary=architectureHarness(AUTUMN_V3),music=architectureHarness(study.config);
  try{
    for(const setup of [
      AUTUMN_OPENING,
      {railIndex:1,yaw:-45,elevation:44,charge:.71,carriageMode:'cross'},
      {railIndex:1,yaw:-6,elevation:34,charge:.61,carriageMode:'grove'},
      {railIndex:2,yaw:0,elevation:30,charge:.6,carriageMode:'approach'},
      {railIndex:2,yaw:-9,elevation:39,charge:.57,carriageMode:'ridge'},
    ]){
      const base=ordinary.shoot(setup,{fullPath:true});
      assert.deepEqual(music.shoot(setup,{fullPath:true}),base);
      const {recording:r,skipped}=study.getSnapshot();
      assert.ok(isVerifiedYardRecording(r));
      assert.equal(skipped,r.strikes.length,'no live AudioContext in the physics harness');
      assert.equal(r.launch.station.id,setup.carriageMode);
      assert.deepEqual(r.path.slice(1).map(p=>[p.t,p.x,p.y,p.z]),base.path.map(p=>p.slice(0,4)));
      assert.deepEqual(r.contacts.map(c=>({
        body:'court-'+c.piece,time:c.time,point:Object.values(c.point),normal:Object.values(c.normal),
        incoming:Object.values(c.incoming),outgoing:Object.values(c.outgoing),
      })),base.impacts);
      assert.equal(r.reason,'first-ground-contact');
      assert.equal(r.contacts.at(-1).piece,'gravel');
      assert.equal(r.strikes.some(s=>s.piece==='gravel'),false);
      assert.deepEqual(await verifyYardRecording(portable(r),havok),portable(r));
      if(setup===AUTUMN_OPENING)assert.deepEqual(r,autumn);
      if(setup.carriageMode==='cross'){
        assert.equal(r.launch.station.railYaw,-70);
        assert.equal(r.launch.station.yaw,-15);
        assert.equal(r.strikes[0].piece,'middle-tower-tiles');
      }
    }
    music.shoot({railIndex:1,yaw:0,elevation:5,charge:.05,carriageMode:'approach'});
    assert.equal(study.getSnapshot().capture.strikes.length,0);
    assert.equal(study.getSnapshot().recording,null);
    music.session.action('retry');music.session.fire(AUTUMN_OPENING);
    for(let i=0;i<250;i++)music.step();
    assert.ok(study.getSnapshot().strikes.length);
    music.session.action('stop');
    assert.equal(study.getSnapshot().capture,null);
    assert.equal(study.getSnapshot().recording,null);
  }finally{music.dispose();ordinary.dispose();}
});

test('a measured return sounds again after silence, never on chatter, glancing or unmeasured contact',()=>{
  for(const [place,r] of [[TIMBER_MUSIC,timber],[AUTUMN_MUSIC,autumn]]){
    const notes=createPlaceNotes(place,r.setup);
    const {piece}=r.strikes[0],event={point:{x:1,y:1,z:2},normal:{x:0,y:0,z:1}};
    assert.equal(notes.contact(piece,0,event),null);
    notes.beforeStep({x:20,y:2,z:1});
    assert.equal(notes.contact(piece,.1,event),null);
    notes.beforeStep({x:20,y:2,z:3});
    assert.equal(notes.contact(piece,.2,event).normalSpeed,3);
    for(let i=1;i<25;i++)assert.equal(notes.contact(piece,.2+i*5/120,event),null);
    assert.equal(notes.contact(piece,1.25,event).normalSpeed,3);
    assert.equal(notes.finish(1.4,r.reason).strikes.length,2);
    assert.equal(notes.finish(1.4,'interrupted'),null);
    for(let i=0;i<95;i++)notes.contact(piece,2+i/10,event);
    assert.equal(notes.excess,true);
    assert.equal(notes.finish(12,r.reason),null);
  }
});

test('v2 rejects switched worlds, invalid stations, altered dynamics and edits hidden in silent evidence',async()=>{
  for(const r of [autumn,timber]){
    assert.equal(r.version,2);
    const inspected=inspectYardRecording(portable(r));
    assert.equal(isVerifiedYardRecording(inspected),false);
    assert.ok(Object.isFrozen(inspected.contacts[0].point));
    assert.deepEqual(await verifyYardRecording(inspected,havok),portable(r));
    for(const mutate of [
      a=>a.world='exchange',a=>a.world='constructor',a=>a.version=1,
      a=>a.layout=exchange.layout,a=>a.geometry.sha256='empty',a=>a.pitchMap=exchange.pitchMap,
      a=>a.launch.station.yaw+=1,a=>a.setup.carriageMode='forecourt',
      a=>a.setup.railIndex=-1,a=>a.setup.charge=2,a=>a.setup.yaw=360,
      a=>a.contacts[0].piece='imported',a=>a.contacts[0].kind='sweep',
      a=>a.contacts.at(-1).kind='callback',a=>a.contacts.at(-1).time=a.elapsed+1,
      a=>a.strikes[0].normalSpeed+=.01,a=>a.strikes[0].midi++,a=>a.strikes[0].time+=1/120,
      a=>a.path.pop(),a=>a.reason='interrupted',a=>a.id='other',
    ]){
      const invalid=portable(r);mutate(invalid);
      assert.throws(()=>inspectYardRecording(invalid));
    }
    // Plausible shapes do not prove the shot happened. Even edits that
    // leave every musical note unchanged must fail the independent solver.
    for(const mutate of [
      a=>a.path[15].z+=.01,a=>a.launch.velocity.y+=.1,
      a=>a.contacts.at(-1).outgoing.x+=.1,a=>a.contacts.pop(),
    ]){
      const edited=portable(r);mutate(edited);
      assert.doesNotThrow(()=>inspectYardRecording(edited));
      await assert.rejects(verifyYardRecording(edited,havok),/differs/);
    }
  }
});

test('the capture voice belongs to the shot, comparison and replay leave its evidence untouched',()=>{
  const study=createYardStudy('autumn'),music=architectureHarness(study.config);
  const voices=Object.keys(YARD_VOICES).filter(id=>id!=='original');
  try{
    const calls=[];
    study.audio.replay=(...args)=>calls.push(args);
    study.select(voices[1]);
    music.session.fire(AUTUMN_OPENING);
    study.select(voices[0]);study.compare(voices[0],'opening');
    assert.equal(calls.length,0);
    assert.equal(study.getSnapshot().voice,voices[1]);
    while(!music.session.flight.ended)music.step();
    const {capture,recording}=study.getSnapshot();
    study.compare(voices[2],'cluster');
    study.play(null,0);
    assert.deepEqual(calls,[[voices[2],capture,null,0,'cluster'],[voices[2],capture,null,0]]);
    assert.equal(study.getSnapshot().captureVoice,voices[1]);
    assert.equal(study.getSnapshot().recording,recording);
    study.select('original');music.shoot(AUTUMN_OPENING);
    assert.equal(study.getSnapshot().skipped,0);
    assert.equal(study.getSnapshot().captureVoice,'original');
    assert.deepEqual(study.getSnapshot().recording,recording);
    for(const r of [exchange,autumn,timber]){
      assert.ok(Buffer.byteLength(JSON.stringify(r))<=YARD_LIMITS.bytes);
      for(const voice of voices){
        const plan=yardAudition(voice,r);
        assert.equal(plan.notes.length,r.strikes.length);
        assert.equal(plan.duration,Math.max(...plan.notes.map(n=>n.time+n.acousticNote.duration)));
        assert.ok(plan.sources<=YARD_BUDGET.sources&&plan.nodes<=YARD_BUDGET.nodes);
      }
    }
  }finally{music.dispose();}
});
