import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {acousticInterpretation,acousticPlan,validateAcoustic,importAcoustic,matchAcousticBuffers,renderAcoustic,createAcousticAudio} from '../lib/acoustic-foundry.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {acousticNote,scheduleAcousticImpact,HUSK_GATE} from '../lib/acoustic-voices.js';
const score=JSON.parse(fs.readFileSync(new URL('../public/counterline-placement/six-part-study.json',import.meta.url)));
const ids=['heartwood-marimba-dry-v1','heartwood-bronze-dry-v1','hatchery-husk-clap-struck-v1'];
function assigned(id){const v=acousticInterpretation(score);v.assignments.forEach(a=>a.voiceId=id);return v;}
class Param{value=0;events=[];setValueAtTime(...v){this.events.push(['set',...v]);}setTargetAtTime(...v){this.events.push(['target',...v]);}linearRampToValueAtTime(...v){this.events.push(['linear',...v]);}exponentialRampToValueAtTime(...v){this.events.push(['exponential',...v]);}}
class Node{listeners=[];disconnections=0;gain=new Param();frequency=new Param();Q=new Param();pan=new Param();connect(){}disconnect(){this.disconnections++;}addEventListener(_,fn){this.listeners.push(fn);}start(t){this.startAt=t;}stop(t){this.stopAt=t;}ended(){this.listeners.forEach(fn=>fn());}}
class Context{sampleRate=44100;nodes=[];destination=new Node();state='running';currentTime=0;constructor(channels=2,length=44100,sampleRate=44100){this.sampleRate=typeof sampleRate==='number'?sampleRate:44100;this.length=length;this.channels=channels;}
 node(){const n=new Node();this.nodes.push(n);return n;}createGain(){return this.node();}createOscillator(){return this.node();}createBufferSource(){return this.node();}createBiquadFilter(){return this.node();}createWaveShaper(){return this.node();}createStereoPanner(){return this.node();}close(){this.state='closed';return Promise.resolve();}
 createBuffer(channels,length,sampleRate){const data=new Float32Array(length);return {duration:length/sampleRate,copyToChannel(v){data.set(v);},getChannelData(){return data;}};}
 startRendering(){for(const n of this.nodes)if(n.startAt!==undefined)n.ended();return Promise.resolve({sampleRate:this.sampleRate,length:this.length,numberOfChannels:2,duration:this.length/this.sampleRate,getChannelData:()=>new Float32Array(this.length)});}}

test('Original plan is identical; physical sources, timing, pitches, gains, tuning and rates survive revoicing',()=>{
 const before=JSON.stringify(score),a=acousticInterpretation(score),legacy=scoreAudioPlan(score),original=acousticPlan(a);
 assert.deepEqual(original.events.map(({voiceId,lifetime,graphNodes,...e})=>{assert.equal(voiceId,'original-v1');assert.equal(lifetime,2.4);assert.ok(graphNodes>e.nodes);return e;}),legacy.events);
 for(const id of ids){const interpretation=acousticInterpretation(score);interpretation.assignments[0].voiceId=id;const changed=acousticPlan(interpretation);assert.equal(changed.attacks,legacy.attacks);for(let i=0;i<changed.events.length;i++){const e=changed.events[i],old=legacy.events[i];for(const key of ['time','hz','gain','piece'])assert.equal(e.impact[key],old.impact[key]);assert.equal(e.playbackRate,old.playbackRate);}assert.deepEqual(changed.score.sources,legacy.score.sources);}
 assert.equal(JSON.stringify(score),before);
});
test('strict additive portable records; legacy score import; unknown voices, scripts and duplicate parts rejected',()=>{
 const v=assigned(ids[0]);assert.deepEqual(importAcoustic(JSON.parse(JSON.stringify(v))),v);assert.equal(importAcoustic(score).assignments[0].voiceId,'original-v1');
 for(const change of [a=>a.assignments[0].voiceId='remote:script',a=>a.assignments[0].script='evil',a=>a.assignments[1].partId=a.assignments[0].partId,a=>a.version=2,a=>a.assignments.pop()]){const bad=structuredClone(v);change(bad);assert.throws(()=>validateAcoustic(bad));}
});
test('measured face speed changes excitation; unavailable speed stays unknown; no invented velocity from gain',()=>{
 for(const id of ids){const weak=acousticNote(id,261.6256,4,.3),strong=acousticNote(id,261.6256,28,.3);assert.ok(weak.velocity<strong.velocity);assert.equal(weak.dynamics,'measured-face-speed');const old1=acousticNote(id,261.6256,null,.2),old2=acousticNote(id,261.6256,null,.8);assert.equal(old1.velocity,old2.velocity);assert.equal(old1.dynamics,'stored-gain-fixed-colour');}
 assert.throws(()=>acousticNote(ids[0],20,12,.3));assert.throws(()=>acousticNote(ids[0],5000,12,.3));
});
test('full register-dependent tails and finite source plans across C1–C8; fixed struck gate is explicit',()=>{
 for(const id of ids)for(const midi of [24,36,48,60,72,84,96,108])for(const speed of [0,4,16,32]){const n=acousticNote(id,440*2**((midi-69)/12),speed,.5);assert.ok(n.duration>0&&n.duration<=45);assert.ok(n.sources>0);if(n.plan){assert.ok(Number.isFinite(n.plan.amplitude));assert.ok(n.plan.partials.every(p=>p.frequency>0&&p.frequency<=16000&&Number.isFinite(p.weight)));}}
 assert.ok(acousticNote(ids[1],130.8128,16,.5).duration>acousticNote(ids[1],523.251,16,.5).duration);assert.ok(HUSK_GATE>.15&&HUSK_GATE<.16);
});
test('actual adapter graph source count/lifetime agrees with admission; completion and interruption disconnect all owned nodes',()=>{
 for(const id of ids)for(const sr of [44100,48000])for(const interrupt of [false,true]){const ctx=new Context(2,1,sr),note=acousticNote(id,261.6256,16,.5),sources=scheduleAcousticImpact(ctx,2,{acousticNote:note,noiseOffset:.25},ctx.destination);assert.equal(sources.length,note.sources);assert.equal(ctx.nodes.length,note.graphNodes);for(const s of sources){assert.equal(s.startAt,2);assert.equal(s.stopAt,2+note.duration);}if(interrupt)sources[0].disconnect();else sources.forEach(s=>s.ended());assert.ok(ctx.nodes.every(n=>n.disconnections>=1));for(const n of ctx.nodes)for(const p of [n.gain,n.frequency,n.Q])for(const event of p.events)assert.ok(event.slice(1).every(Number.isFinite));}
});
test('long-tail admission is independent of attack-window budget and never truncates notes',()=>{
 const a=assigned(ids[1]);a.score.clips.forEach(c=>{c.repeats=4;c.interval=10;});
 const legacy=scoreAudioPlan(a.score);assert.ok(legacy.overlap<=36);assert.throws(()=>acousticPlan(a),/Acoustic capacity exceeded/);
});
test('one scalar matches stereo energy without boosting or changing note dynamics; zero energy is explicit',()=>{
 const buffer=data=>({numberOfChannels:2,getChannelData:()=>Float32Array.from(data)});const m=matchAcousticBuffers(buffer([.2,.4]),buffer([.4,.8]));assert.equal(m.original,1);assert.equal(m.voiced,.5);const silent=matchAcousticBuffers(buffer([0]),buffer([.4]));assert.equal(silent.original,0);assert.equal(silent.voiced,0);
});
test('offline and live use same adapter; full tails passed to renderer, cancellation rejects result',async()=>{
 const value=assigned(ids[0]),plan=acousticPlan(value);const result=await renderAcoustic(value,{OfflineAudioContext:Context});assert.equal(result.buffer.length,Math.ceil(plan.duration*44100));assert.equal(result.report.tail,plan.fullTail);assert.equal(result.report.sourceNodes,plan.sourceNodes);
 const controller=new AbortController();controller.abort();await assert.rejects(renderAcoustic(value,{OfflineAudioContext:Context,signal:controller.signal}),/cancelled/);
 const timers=new Set(),ctx=[];class Live extends Context{constructor(){super();ctx.push(this);}}
 const player=createAcousticAudio({Context:Live,setInterval:fn=>{timers.add(fn);return fn;},clearInterval:fn=>timers.delete(fn),document:null,window:null});assert.ok(await player.prepare());assert.ok(player.play(value));for(let time=0;time<plan.duration+.2;time+=.02){ctx[0].currentTime=time;for(const fn of [...timers])fn();}assert.equal(player.state().audit.status,'finished');assert.equal(player.state().audit.scheduled.length,plan.attacks);assert.equal(player.state().sources.reduce((n,s)=>n+s.active,0),0);player.dispose();assert.equal(timers.size,0);
});
test('cancelled offline work cannot accumulate another render while its browser context is still running',async()=>{
 const {acousticRenderJob}=await import('../lib/acoustic-render-lock.js');let finish;
 const first=acousticRenderJob(()=>new Promise(resolve=>{finish=resolve;}));
 await assert.rejects(acousticRenderJob(async()=>1),/still finishing/);finish(7);assert.equal(await first,7);assert.equal(await acousticRenderJob(async()=>8),8);
});
