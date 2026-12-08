import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {acousticNote,scheduleAcousticImpact} from '../lib/acoustic-voices.js';
import {acousticPlan,acousticInterpretation,ACOUSTIC_LIMITS} from '../lib/acoustic-foundry.js';
import {notePlan5} from '../lib/acoustic-donors/heartwood/engine5.js';
import {emptyAcousticStore,voiceStoreUpdate,interpretationFor,validateAcousticStore,loadAcousticStore,saveAcousticStore,acousticWorkspace,validateAcousticWorkspace} from '../lib/acoustic-studio.js';
const score=JSON.parse(fs.readFileSync(new URL('../public/counterline-placement/six-part-study.json',import.meta.url)));
const natural='heartwood-marimba-dry-v1',damped='heartwood-marimba-damped-v1',rose='heartwood-rosewood-dry-v1';
const assignments=()=>score.parts.map(p=>({partId:p.id,voiceId:natural}));
test('Hard Rosewood is the pinned donor preset with only dry routing and captured excitation',()=>{
 const REF={profile:0,soft:.5,position:.4,damping:.42,velocity:.5,preserve:true,metal:false,voice:'original',shape:0,richness:.5,tail:.5,beat:.35,fm:.3,ring:false,octave:0,coupling:0,resonance:.3,length:1,fadeIn:0,release:.055,engine:5,impact:.5,room:0,spread:0};
 const expected=notePlan5({...REF,profile:.5,soft:.18,position:.4,damping:.5,richness:.6,impact:.7,resonance:.4},60,44100);
 assert.deepEqual(acousticNote(rose,440*2**(-9/12),16,.5).plan,expected);
});
test('damping preserves donor attack/strike and pitch, changes only explicitly separate decay; register and strength retained',()=>{
 for(const midi of [24,36,48,60,72,84,96,108])for(const speed of [4,16,28]){
  const hz=440*2**((midi-69)/12),a=acousticNote(natural,hz,speed,.5),b=acousticNote(damped,hz,speed,.5);
  assert.equal(a.plan.attack,b.plan.attack);assert.equal(a.plan.amplitude,b.plan.amplitude);assert.deepEqual(a.plan.strike,b.plan.strike);
  assert.deepEqual(b.plan.partials.map(p=>{const copy={...p};delete copy.retire;return copy;}),a.plan.partials);assert.equal(b.plan.damper.onset,.06);assert.ok(b.duration<a.duration);
  for(const p of b.plan.partials){const t=p.retire-.02;assert.ok(p.weight*Math.exp(-t/p.decay-(t-.06)/b.plan.damper.tau)<=b.plan.damper.quiet*1.000001);}
  assert.equal(b.sourceLifetimes.length,b.sources);assert.equal(Math.max(...b.sourceLifetimes),b.duration);
 }
 assert.ok(acousticNote(damped,130.8128,16,.5).duration>acousticNote(damped,523.251,16,.5).duration);
});
class Param{value=0;setValueAtTime(){}setTargetAtTime(){}linearRampToValueAtTime(){}}
class Node{listeners=[];closed=0;gain=new Param();frequency=new Param();connect(){}disconnect(){this.closed++;}addEventListener(_,fn){this.listeners.push(fn);}start(t){this.startAt=t;}stop(t){this.stopAt=t;}ended(){this.listeners.forEach(fn=>fn());}}
class Context{nodes=[];destination=new Node();constructor(sr){this.sampleRate=sr;}node(){const n=new Node();this.nodes.push(n);return n;}createGain(){return this.node();}createOscillator(){return this.node();}createBufferSource(){return this.node();}createBuffer(_,n){return {copyToChannel(){},duration:n/this.sampleRate};}}
test('damped partials retire independently, keep body alive after strike, and disconnect all nodes on stop or completion',()=>{
 for(const sr of [44100,48000])for(const interrupt of [false,true]){
  const ctx=new Context(sr),note=acousticNote(damped,261.6256,16,.5),sources=scheduleAcousticImpact(ctx,2,{acousticNote:note},ctx.destination);
  assert.equal(sources.length,note.sources);assert.equal(ctx.nodes.length,note.graphNodes);
  assert.deepEqual(sources.map(s=>s.stopAt-2).map(t=>+t.toFixed(9)),note.sourceLifetimes.map(t=>+t.toFixed(9)));
  const byEnd=[...sources].sort((a,b)=>a.stopAt-b.stopAt);byEnd[0].ended();assert.equal(byEnd[0].closed,1);assert.equal(byEnd.at(-1).closed,0);
  if(interrupt)byEnd.at(-1).disconnect();else byEnd.slice(1).forEach(n=>n.ended());assert.ok(ctx.nodes.every(n=>n.closed===1));
 }
});
test('resource limits unchanged; damped sextet costs less, old bronze negative still rejected',()=>{
 const interpret=id=>{const v=acousticInterpretation(score);v.assignments.forEach(a=>a.voiceId=id);return v;};
 const a=acousticPlan(interpret(natural)),b=acousticPlan(interpret(damped));assert.ok(b.peakSources<a.peakSources);assert.ok(b.duration<a.duration);assert.equal(a.attacks,b.attacks);assert.equal(ACOUSTIC_LIMITS.runningSources,256);assert.throws(()=>acousticPlan(interpret('heartwood-bronze-dry-v1')),/capacity/);
 assert.deepEqual(a.score.sources,b.score.sources);
});
test('saved voice snapshots remain distinct from draft edits; score-only export is unchanged; roundtrip silent data',()=>{
 const before=JSON.stringify(score),initial=emptyAcousticStore();
 const saved=voiceStoreUpdate(initial,{...initial.score,draft:score,compositions:[score]},assignments(),score.id);
 const changed=assignments().map(a=>({...a,voiceId:rose}));const edited=voiceStoreUpdate(saved,saved.score,changed);
 assert.equal(edited.draftVoices[0].voiceId,rose);assert.equal(edited.savedVoices[0].assignments[0].voiceId,natural);
 const workspace=acousticWorkspace(edited,[]);assert.deepEqual(validateAcousticWorkspace(JSON.parse(JSON.stringify(workspace))),workspace);
 assert.equal(JSON.stringify(edited.score.draft),before);assert.equal(interpretationFor(score,changed,true).assignments[0].voiceId,'original-v1');
 assert.deepEqual(validateAcousticStore(JSON.parse(JSON.stringify(edited))),edited);
 const bad=structuredClone(edited);bad.draftVoices[0].voiceId='unknown-patch';assert.throws(()=>validateAcousticStore(bad));bad.draftVoices=changed;bad.savedVoices.push(bad.savedVoices[0]);assert.throws(()=>validateAcousticStore(bad));
});
test('bounded local storage uses compare-and-swap and preserves corrupt or concurrently changed records',()=>{
 let raw=null;const storage={getItem:()=>raw,setItem:(_,v)=>raw=v};const value=voiceStoreUpdate(emptyAcousticStore(),{...emptyAcousticStore().score,draft:score},assignments());
 const saved=saveAcousticStore(storage,value,null);assert.deepEqual(loadAcousticStore(storage).store,value);raw='broken';assert.equal(loadAcousticStore(storage).writable,false);assert.throws(()=>saveAcousticStore(storage,value,saved),/Another tab/);assert.equal(raw,'broken');
});
