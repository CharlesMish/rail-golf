import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createChamberPhrase,chamberPart} from '../lib/chamber-model.js';
import {createIntentComposition} from '../lib/musical-intent-model.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
import {scoreAudioPlan,createScoreAudio,renderScoreAudio,renderScoreWav} from '../lib/counterline-score-audio.js';
import {impactAcoustics} from '../lib/worldcraft-resonance.js';

const historical=JSON.parse(await readFile(new URL('../public/musical-intent/after-the-rain.json',import.meta.url)));
const dense=JSON.parse(await readFile(new URL('../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url))).cases.find(f=>f.id==='dense-hairpin').record;
function score(input=historical){const v=structuredClone(input);return {...v,format:'rail-golf-counterline-score',grid:{bpm:90,subdivision:2,snap:true,view:'beats'},clips:v.clips.map(c=>({...c,rate:1}))};}
function single(rate=1){const s=score();s.clips=s.clips.slice(0,1);s.clips[0].repeats=1;s.clips[0].rate=rate;return s;}
class Events{hidden=false;listeners=new Map();addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);}removeEventListener(type,fn){this.listeners.get(type)?.delete(fn);}emit(type){for(const fn of this.listeners.get(type)??[])fn();}}
function liveFixture(){const contexts=[],scheduled=[],timers=new Set(),doc=new Events(),win=new Events();class Context{constructor(){this.state='running';this.currentTime=0;this.closed=0;contexts.push(this);}close(){this.state='closed';this.closed++;return Promise.resolve();}}
 const player=createScoreAudio({Context,document:doc,window:win,makeRoutes(ctx){return {get:id=>id,dispose(){ctx.routesDisposed=true;}};},schedule(ctx,time,impact,part){const voice=impactAcoustics(impact).voice,nodes=Array.from({length:voice.partials.length+(voice.noise>0?1:0)},()=>({stop(){this.stopped=true;},disconnect(){this.disconnected=true;},addEventListener(){}}));scheduled.push({time,impact,part,nodes});return nodes;},setInterval(fn){timers.add(fn);return fn;},clearInterval(fn){timers.delete(fn);}});
 return {player,contexts,scheduled,doc,win,timers,advance(time){contexts.at(-1).currentTime=time;for(const fn of [...timers])fn();}};
}
function graphContext(){const graph=[],param=()=>({value:1,events:[],setValueAtTime(...a){this.events.push(['set',...a]);},exponentialRampToValueAtTime(...a){this.events.push(['ramp',...a]);}}),node=type=>{const n={type,connections:[],connect(dest){this.connections.push(dest);},disconnect(){this.disconnected=true;},start(time){this.startTime=time;},stop(time){if(time!==undefined)this.stopTime=time;this.stopped=true;},addEventListener(){}};graph.push(n);return n;};return {graph,sampleRate:44100,destination:{id:'destination'},createGain:()=>Object.assign(node('gain'),{gain:param()}),createStereoPanner:()=>Object.assign(node('pan'),{pan:param()}),createOscillator:()=>Object.assign(node('oscillator'),{frequency:param()}),createWaveShaper:()=>node('limiter'),createBufferSource:()=>node('noise'),createBiquadFilter:()=>Object.assign(node('filter'),{frequency:param(),Q:param()}),createBuffer:(channels,length,rate)=>({getChannelData:()=>new Float32Array(length),sampleRate:rate})};}
function offlineFixture(){const contexts=[];let finish;class Context{constructor(channels,length,sampleRate){Object.assign(this,graphContext(),{channels,length,sampleRate});contexts.push(this);}startRendering(){return new Promise(resolve=>{finish=()=>resolve({numberOfChannels:this.channels,sampleRate:this.sampleRate,length:this.length,getChannelData:()=>new Float32Array(this.length)});});}}return {Context,contexts,finish:()=>finish()};}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('rate one exactly preserves previous tuned event plan and all physical/acoustic sources',()=>{
 const s=score(),before=JSON.stringify(s.sources),a=scoreAudioPlan(s),b=intentAudioPlan(historical);
 assert.equal(a.preRoll,b.preRoll);assert.equal(a.physicalDuration,b.physicalDuration);assert.equal(a.duration,b.duration);assert.equal(a.overlap,b.overlap);assert.equal(a.sourceNodes,b.sourceNodes);
 assert.deepEqual(a.events.map(({playbackRate,...event})=>{assert.equal(playbackRate,1);return event;}),b.events);
 assert.equal(JSON.stringify(s.sources),before);assert.deepEqual(a.score.sources,historical.sources);
});

test('uniform performance rate scales internal attacks and complete flight, preserving pitches, velocities, timbre and natural tails',()=>{
 const baseline=scoreAudioPlan(single());
 for(const rate of [.8,1.25]){
  const input=single(rate),a=scoreAudioPlan(input);close(a.preRoll,baseline.preRoll/rate);close(a.physicalDuration,baseline.physicalDuration/rate);close(a.duration,a.physicalDuration+2.4);
  for(let i=0;i<a.events.length;i++){
   const e=a.events[i],b=baseline.events[i];close(e.impact.time,b.impact.time/rate);assert.equal(e.originalTime,b.originalTime);assert.equal(e.originalHz,b.originalHz);assert.equal(e.impact.hz,b.impact.hz);assert.equal(e.playbackRate,rate);
   assert.deepEqual({...e.impact,time:0},{...b.impact,time:0});assert.deepEqual(impactAcoustics(e.impact),impactAcoustics(b.impact));
  }
  assert.deepEqual(a.score.sources,baseline.score.sources);
 }
});

test('grid tempo changes do not retime or repitch audio',()=>{
 const a=single(1.1),b=structuredClone(a);b.grid={bpm:133,subdivision:4,snap:false,view:'seconds'};
 assert.deepEqual(scoreAudioPlan(a).events,scoreAudioPlan(b).events);
});

test('adjusted live playback uses exact shared-clock targets with frame variation and immutable snapshot',async()=>{
 const input=single(1.25),plan=scoreAudioPlan(input),f=liveFixture();await f.player.prepare();assert.equal(f.player.play(input),true);input.clips[0].rate=.8;input.clips[0].start=90;input.tunings=[];
 let time=0,i=0;while(time<plan.duration+.15){time+=[.014,.027,.041,.018][i++%4];f.advance(time);}
 assert.equal(f.scheduled.length,plan.attacks);assert.deepEqual(f.scheduled.map(e=>e.time),plan.events.map(e=>.1+e.impact.time));assert.deepEqual(f.scheduled.map(e=>e.impact.hz),plan.events.map(e=>e.impact.hz));assert.equal(f.player.state().audit.status,'finished');assert.equal(f.player.state().audit.late.length,0);assert.ok(f.player.state().sources.every(s=>s.active===0));assert.equal(f.contexts[0].closed,1);assert.equal(f.timers.size,0);f.player.dispose();
});

test('dense adjusted arrangements reject before playback, without dropping attacks or changing the shared limit',async()=>{
 const source=createChamberPhrase(dense.sources[0],dense.acoustics[0]);
 const v=score(createIntentComposition({sources:[source],parts:Array.from({length:4},(_,i)=>chamberPart(`p${i}`)),clips:Array.from({length:4},(_,i)=>({id:`c${i}`,sourceId:source.id,partId:`p${i}`,start:0,repeats:1,interval:0,anchor:'impact',tuningId:null}))}));v.clips.forEach(c=>c.rate=1.25);
 assert.throws(()=>scoreAudioPlan(v),/40 overlapping attacks/);const f=liveFixture();await f.player.prepare();assert.equal(f.player.play(v),false);assert.equal(f.scheduled.length,0);assert.equal(f.player.state().audit.status,'unavailable');v.parts[3].muted=true;const p=scoreAudioPlan(v);assert.equal(p.attacks,30);assert.equal(p.overlap,30);f.player.dispose();
});

test('a rate increase can cross the attack budget even when the original four-part arrangement is admitted',()=>{
 const source=createChamberPhrase(dense.sources[0],dense.acoustics[0]);
 const v=score(createIntentComposition({sources:[source],parts:Array.from({length:4},(_,i)=>chamberPart(`p${i}`)),clips:Array.from({length:4},(_,i)=>({id:`c${i}`,sourceId:source.id,partId:`p${i}`,start:i*.45,repeats:1,interval:0,anchor:'launch',tuningId:null}))}));
 assert.equal(scoreAudioPlan(v).overlap,36);v.clips.forEach(c=>c.rate=1.25);assert.throws(()=>scoreAudioPlan(v),/38 overlapping attacks/);
});

test('Stop, background, suspension and navigation release rate-adjusted voices and never resume automatically',async()=>{
 for(const action of ['stop','hidden','suspend','pagehide']){const f=liveFixture();for(let i=0;i<2;i++){await f.player.prepare();f.player.play(single(.8));for(let t=.02;t<2;t+=.02)f.advance(t);assert.ok(f.scheduled.length>0);if(action==='hidden'){f.doc.hidden=true;f.doc.emit('visibilitychange');}else if(action==='suspend'){f.contexts.at(-1).state='suspended';f.contexts.at(-1).onstatechange();}else if(action==='pagehide')f.win.emit('pagehide');else f.player.stop();assert.equal(f.player.state().active,false);assert.ok(f.player.state().sources.every(s=>s.active===0));assert.equal(f.timers.size,0);f.doc.hidden=false;assert.equal(f.player.play(single()),false);}assert.ok(f.contexts.every(c=>c.closed===1));f.player.dispose();assert.equal(f.doc.listeners.get('visibilitychange').size,0);}
});

test('offline synthesis agrees with live event times and retains unscaled resonator envelopes',async()=>{
 const fixtures=[];
 for(const rate of [1,.8,1.25]){
  const v=single(rate),plan=scoreAudioPlan(v),f=offlineFixture(),pending=renderScoreAudio(v,{OfflineAudioContext:f.Context});v.clips[0].rate=rate===.8?1.25:.8;v.clips[0].start=90;f.finish();const {buffer,report}=await pending;
  assert.equal(report.preRoll,plan.preRoll);assert.equal(report.physicalDuration,plan.physicalDuration);assert.equal(report.frames,Math.ceil(plan.duration*44100));assert.equal(buffer.length,report.frames);assert.equal(report.tail,2.4);assert.equal(report.attacks,plan.attacks);assert.equal(report.rates[0].rate,rate);
  const ctx=f.contexts[0],noise=ctx.graph.filter(n=>n.type==='noise'),osc=ctx.graph.filter(n=>n.frequency&&n.startTime!==undefined);
  assert.deepEqual(noise.map(n=>n.startTime),plan.events.map(e=>e.impact.time));assert.equal(osc[0].frequency.events[0][1],plan.events[0].impact.hz);assert.equal(ctx.graph.filter(n=>n.type==='limiter').length,1);assert.ok(ctx.graph.filter(n=>n.type==='pan').every(n=>n.disconnected));
  fixtures.push(osc.map(n=>({hz:n.frequency.events[0][1],duration:n.stopTime-n.startTime})));
 }
 for(const v of fixtures.slice(1)){assert.equal(v.length,fixtures[0].length);v.forEach((x,i)=>{assert.equal(x.hz,fixtures[0][i].hz);close(x.duration,fixtures[0][i].duration);});}
 // Context doubles return silence. These checks establish graph, event clocks
 // and cleanup, not actual rendered acoustic levels or listening quality.
});

test('rate-aware WAV is stereo PCM16 with complete tails; abort discards the result',async()=>{
 const f=offlineFixture(),v=single(.8),pending=renderScoreWav(v,{OfflineAudioContext:f.Context});f.finish();const {bytes,metrics}=await pending,view=new DataView(bytes.buffer);assert.equal(view.getUint16(22,true),2);assert.equal(view.getUint32(24,true),44100);assert.equal(bytes.length,44+metrics.frames*4);assert.equal(metrics.preRoll,scoreAudioPlan(v).preRoll);assert.equal(metrics.rates[0].rate,.8);
 const cancel=new AbortController(),stopped=renderScoreAudio(v,{OfflineAudioContext:f.Context,signal:cancel.signal});cancel.abort();f.finish();await assert.rejects(stopped,/cancelled/);assert.ok(f.contexts[1].graph.filter(n=>n.type==='pan').every(n=>n.disconnected));await assert.rejects(renderScoreWav(v,{OfflineAudioContext:f.Context,signal:cancel.signal}),/cancelled/);
});
