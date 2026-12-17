import test from 'node:test';
import assert from 'node:assert/strict';
import {PhysicsShapeType} from '@babylonjs/core';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {BOW_COURT_CONFIGS,BOW_COURT_LAYOUTS,bowCourtLayout,createBowCourtVoice} from '../lib/bow-court.js';
import {RECEIVING_ARC_CONFIGS,BEND_PLATES} from '../lib/receiving-arc.js';
import {bowShot,BOW_PROBES,neighbours} from '../scripts/bow-court/measure.mjs';
import {validateInstrument} from '../lib/instrument-foundry.js';
import {WORLDCRAFT_CATALOG} from '../lib/worldcraft-model.js';
import descending from '../worlds/instruments/descending-resonance/instrument.json' with {type:'json'};

const probe=id=>BOW_PROBES.find(p=>p.id===id).setup;

test('the bow is the receiving-arc hull with bank coefficients; every other piece is a catalog box',()=>{
 for(const layout of ['study','court']){
  const h=architectureHarness(BOW_COURT_CONFIGS[layout]);
  try{
   const bow=h.world.meshes.find(m=>m.name==='worldcraft-object-bend').physicsBody;
   assert.equal(bow.shape.type,PhysicsShapeType.CONVEX_HULL);
   assert.equal(bow.shape.material.restitution,WORLDCRAFT_CATALOG.bank.restitution);
   assert.equal(bow.shape.material.friction,WORLDCRAFT_CATALOG.bank.friction);
   for(const piece of BOW_COURT_LAYOUTS[layout]){
    const body=h.world.meshes.find(m=>m.name===`worldcraft-object-${piece.id}`).physicsBody;
    assert.equal(body.shape.type,PhysicsShapeType.BOX);
    assert.equal(body.shape.material.restitution,WORLDCRAFT_CATALOG[piece.kind].restitution);
   }
  }finally{h.dispose();}
 }
 // The study layout's plates are exactly the receiving-arc study's plates.
 assert.deepEqual(BOW_COURT_LAYOUTS.study.map(p=>[p.id,p.x,p.z,p.voice.material,p.voice.degree]),BEND_PLATES.map(p=>[p.id,p.x,p.z,p.material,p.degree]));
 assert.notEqual(bowCourtLayout('court'),bowCourtLayout('study'));
});

test('the owner-positive bow answer is unchanged, and a wider aim moves the answer to the wall',()=>{
 const h=architectureHarness(BOW_COURT_CONFIGS.court);
 try{
  const opening=bowShot(h,probe('bow-answer'));
  assert.equal(opening.rel,'bend > east');
  assert.deepEqual(opening.notes.filter(n=>n.gain>=.05).map(n=>n.note),['D4','A4']);
  const wider=bowShot(h,probe('wider-east'));
  assert.equal(wider.rel,'bend > east-outer');
  for(const n of neighbours(probe('wider-east')))assert.equal(bowShot(h,n.setup).rel,'bend > east-outer',`${n.control} ${n.delta}`);
  assert.equal(bowShot(h,probe('wall-then-plate')).rel,'bend > east-outer > east');
  assert.equal(bowShot(h,probe('high')).rel,'(silent)');
  assert.equal(bowShot(h,probe('low')).rel,'(silent)');
 }finally{h.dispose();}
});

test('the receiving-arc study is untouched and the foundry still refuses a bow',()=>{
 assert.equal(RECEIVING_ARC_CONFIGS.bulge.id,'receiving-arc-bulge');
 const forged=structuredClone(descending);
 forged.preset.id='forged-bow';forged.preset.objects[0]={...forged.preset.objects[0],kind:'bend'};
 assert.throws(()=>validateInstrument(forged));
});

test('the pitched voice stays silent until unlocked and enabled, and disposes once',()=>{
 const started=[];
 class FakeContext{constructor(){this.state='running';this.currentTime=0;this.sampleRate=48000;this.destination={};}
  createOscillator(){return {type:'',frequency:{setValueAtTime(){}},connect(){},start:t=>started.push(t),stop(){}};}
  createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}},connect(){}};}
  createWaveShaper(){return {connect(){},curve:null,oversample:''};}
  createBiquadFilter(){return {type:'',frequency:{setValueAtTime(){}},Q:{setValueAtTime(){}},connect(){}};}
  createBuffer(c,l,r){return {getChannelData:()=>new Float32Array(l),sampleRate:r};}
  createBufferSource(){return {buffer:null,connect(){},start:t=>started.push(t),stop(){}};}
  close(){this.state='closed';return Promise.resolve();}}
 const voice=createBowCourtVoice({Context:FakeContext}),impact={material:'timber',degree:1,hz:293.6648,gain:.8};
 assert.equal(voice.note(impact),false,'no context before a gesture');
 assert.equal(voice.unlock(),true);
 voice.setEnabled(false);assert.equal(voice.note(impact),false,'muted');
 voice.setEnabled(true);assert.equal(voice.note(impact),true);
 assert.ok(started.length>0);assert.equal(voice.played(),1);
 assert.equal(voice.note({...impact,gain:0}),false,'zero-gain contacts stay silent');
 voice.dispose();voice.dispose();
 assert.equal(voice.note(impact),false);
});
