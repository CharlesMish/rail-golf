import test from 'node:test';
import assert from 'node:assert/strict';
import {PhysicsMotionType} from '@babylonjs/core';
import {havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {timberFixture} from './helpers/open-timber-physics.mjs';
import {examples} from './helpers/art-trajectories.mjs';
import {OPEN_TIMBER_SCENE} from '../lib/open-timber.js';
import {collectDeliveryStepEvents} from '../lib/delivery-routes.js';
import {TIMBER_FILM_NAMES} from '../lib/timber-film-geometry.js';
import {TIMBER_MUSIC,createTimberObserver} from '../lib/timber-resonance.js';
import {createPlaceRecorder,verifyYardRecording} from '../lib/yard-recording.js';

const xyz=({x,y,z})=>({x,y,z});
const lines=examples.filter(e=>e.card?.id.startsWith('free-'));

// Tap the unchanged Free Play solver from Open Lines without touching its
// scoring or stopping decisions. The only difference between the two shots
// is the extra listeners. In particular, the fixture applies its OWN kick.
function live({card,setup},listen){
  const fixture=timberFixture(havok,card,OPEN_TIMBER_SCENE);
  const physics=fixture.scene.getPhysicsEngine(),run=physics._step.bind(physics);
  const callbacks=[],steps=[],thumps=[],tags=[],notes=[];
  const recorder=listen?createPlaceRecorder('timber',{strike:e=>notes.push(e)}):null;
  const ears=listen?createTimberObserver(recorder,n=>thumps.push(n)):null;
  let t=0,round,ground=false;
  const completeStep=()=>{
    if(!round)return;
    const p=round.transformNode.position,v=round.getLinearVelocity();
    steps.at(-1).afterImpulse=xyz(v);
    recorder?.step(t,p,v);
  };
  physics._step=dt=>{
    completeStep();
    if(!round){
      round=physics.getBodies().find(b=>b.getMotionType()===PhysicsMotionType.DYNAMIC);
      recorder?.start({...setup,carriageMode:card.station.id},round.getLinearVelocity());
      round.getCollisionObservable().add(e=>{
        const other=e.collider===round?e.collidedAgainst:e.collider;
        const name=other.transformNode.name;
        callbacks.push({t,name,point:xyz(e.point),normal:xyz(e.normal)});
        ears?.contact(name,e);
      });
    }
    const from=xyz(round.transformNode.position),incoming=round.getLinearVelocity();
    ears?.beforeStep(t,incoming);
    run(dt); t+=dt;
    const to=xyz(round.transformNode.position),outgoing=round.getLinearVelocity();
    steps.push({t,from,to,incoming:xyz(incoming),outgoing:xyz(outgoing)});
    for(const e of collectDeliveryStepEvents(from,to,card,tags)){
      if(e.kind==='first-kiss'){ears?.sweep(e,outgoing);ground=true;break;}
      if(e.kind==='boost'&&outgoing.y<0){ears?.sweep(e,outgoing);tags.push('boost');break;}
    }
  };
  try{
    const result=fixture.shoot(setup);
    // The fixture disposes its projectile on return. The terminal step can
    // never have an outstanding kick on these examples.
    const last=steps.at(-1);
    recorder?.step(t,last.to,last.outgoing);
    assert.equal(ground,result.reason==='ground-contact');
    const recording=recorder?.end(ground?'first-ground-contact':t>13?'time-limit':'out-of-bounds');
    return {motion:{steps,callbacks,result},thumps,notes,recording};
  }finally{fixture.dispose();}
}

test('real Free Play, including both stations, pad, quiet carries and roof timeout, matches every solver sample and callback', async t=>{
  let recorded=0;
  for(const line of lines){
    const before=live(line,false);
    const {motion,recording,thumps,notes}=live(line,true);
    assert.deepEqual(motion,before.motion,line.name);
    const {steps,callbacks}=motion;
    t.diagnostic([line.name,steps.length,callbacks.length,thumps.length,notes.map(n=>n.note).join(' '),recording?Buffer.byteLength(JSON.stringify(recording)):0].join(' / '));
    if(['empty-lob','free-carry','free-exit'].includes(line.name)){
      assert.equal(notes.length+thumps.length,0);
      assert.equal(recording,null);
    }else if(line.name==='roof-stall'){
      assert.ok(callbacks.length>1024);
      assert.ok(notes.length>0&&notes.length<10);
      assert.ok(thumps.length>0&&thumps.length<10);
      assert.equal(recording,null,'no partial recording after contact overflow');
    }else{
      recorded++;
      assert.ok(recording?.strikes.length>0,line.name);
      assert.deepEqual(notes,recording.strikes);
      assert.deepEqual(recording.path.slice(1),steps.map(({t,to})=>({t,...to})));
      assert.deepEqual(recording.contacts.filter(e=>!e.kind).map(({time,piece,point,normal})=>({t:time,name:piece,point,normal})),callbacks);
      assert.equal(recording.contacts.at(-1).piece,'landing-plane');
      assert.equal(recording.contacts.at(-1).point.y,.92);
      assert.deepEqual(TIMBER_MUSIC.solve(recording.setup,havok,createPlaceRecorder('timber')),recording);
      const portable=JSON.parse(JSON.stringify(recording)); // JSON normalizes negative zero.
      assert.deepEqual(await verifyYardRecording(portable,havok),portable);
      if(line.name==='treads'){
        assert.deepEqual(notes.map(e=>e.note),['E5','C5','G4']);
        assert.equal(thumps.length,3);
        assert.equal(callbacks.length,6);
        assert.equal(recording.path.length,726);
      }else if(line.name==='free-skip'){
        assert.equal(thumps.length,0,'the actual kick already has an ordinary sound');
        const pad=recording.contacts[0];
        assert.equal(pad.kind,'sweep');
        assert.equal(pad.piece,'skip-pad');
        assert.ok(pad.incoming.y<0);
        assert.equal(pad.outgoing.y,10.553071975708008);
        assert.equal(notes[0].normalSpeed,-pad.incoming.y);
        assert.equal(notes[0].time,pad.time);
        assert.ok(!steps.some(s=>s.t===pad.time));
      }else assert.ok(thumps.length>0);
    }
  }
  assert.equal(recorded,7);
});

test('portable records reject relabelled sweeps, extra origins, changed silent contacts and altered trajectories', async()=>{
  const take=TIMBER_MUSIC.solve(TIMBER_MUSIC.opening,havok,createPlaceRecorder('timber'));
  for(const mutate of [
    r=>r.setup.originX=0,r=>r.setup.carriageMode='saw',r=>r.setup.yaw=71,r=>r.geometry.sha256='wrong',
    r=>r.contacts[1].point.x+=.01,r=>r.contacts[0].incoming.y=0,r=>r.contacts.pop(),
    r=>r.contacts.at(-1).kind='havok',r=>r.path.at(-1).y=.92,r=>r.strikes[0].note='A5',
  ]){
    const modified=structuredClone(take);
    mutate(modified);
    await assert.rejects(verifyYardRecording(modified,havok));
  }
});

test('only physical receivers are pitched, with silent low disks and ordinary feedback independent of score and note gates',()=>{
  for(const piece of TIMBER_FILM_NAMES){
    assert.ok(TIMBER_MUSIC.validPiece(piece));
    const midi=TIMBER_MUSIC.pitch(piece);
    if(piece.startsWith('courtyard-'))assert.ok(Number.isInteger(midi)&&[0,2,4,7,9].includes(midi%12));
    else assert.equal(midi,null);
  }
  for(const piece of ['landing-plane','unbuilt','bank-a','sky','toString'])assert.equal(TIMBER_MUSIC.pitch(piece),null);
  const ordinary=[],notes=[],record=createPlaceRecorder('timber',{strike:e=>notes.push(e)});
  const listener=createTimberObserver(record,n=>ordinary.push(n));
  const velocity={x:.9,y:0,z:40},event={point:{x:1,y:1,z:1},normal:{x:1,y:0,z:0}};
  record.start(TIMBER_MUSIC.opening,velocity);
  for(let i=0;i<24;i++){
    listener.beforeStep(i/120,velocity);
    listener.contact('courtyard-bank-a-0',event);
    record.step((i+1)/120,event.point,velocity);
  }
  assert.equal(ordinary.length,1);
  assert.equal(notes.length,0,'a fast near-tangent hit stays below the musical face speed gate');
  for(const time of [1,1.2]){
    listener.beforeStep(time,{...velocity,x:15});
    listener.contact('courtyard-bank-a-0',event);
  }
  assert.equal(ordinary.length,3);
  assert.equal(notes.length,2,'a genuine return can sound again');
  listener.beforeStep(1.4,velocity);
  listener.contact('courtyard-step-b-48',{...event,normal:null});
  assert.equal(ordinary.length,3);
  assert.equal(notes.length,2);
  record.cancel();
  assert.equal(record.end('first-ground-contact'),null);
});

test('a real skip-pad edge clip measures the rounded sweep normal independently of the vertical kick',async()=>{
  const setup={...TIMBER_MUSIC.opening,yaw:13.7,charge:.6};
  const recorder=createPlaceRecorder('timber');
  const take=TIMBER_MUSIC.solve(setup,havok,recorder);
  assert.ok(take);
  const {point,normal,incoming,outgoing,piece}=take.contacts[0];
  assert.equal(piece,'skip-pad');
  assert.ok(point.x>6&&point.y>.92);
  assert.ok(normal.x>0&&normal.y<1&&normal.y>0&&normal.z===0);
  const speed=Math.abs(incoming.x*normal.x+incoming.y*normal.y);
  assert.ok(Math.abs(take.strikes[0].normalSpeed-speed)<1e-8);
  assert.ok(outgoing.y>10);
  const edited=structuredClone(take);
  edited.contacts[0].normal={x:0,y:1,z:0};
  await assert.rejects(verifyYardRecording(edited,havok));
});
