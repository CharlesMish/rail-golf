import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createChamberPhrase,chamberPart} from '../lib/chamber-model.js';
import {createScoreComposition,intentToScore,upgradeScoreComposition} from '../lib/counterline-score-model.js';
import {scoreAudioPlan,createScoreAudio,renderScoreAudio,renderScoreWav} from '../lib/counterline-score-audio.js';
import {impactAcoustics} from '../lib/worldcraft-resonance.js';
import {CHAMBER_AUDIO_LIMIT} from '../lib/chamber-audio.js';
const owner=JSON.parse(await readFile(new URL('../public/counterline-score/after-the-rain-owner-original.json',import.meta.url)));
const dense=JSON.parse(await readFile(new URL('../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json',import.meta.url))).cases.find(f=>f.id==='dense-hairpin').record;
function ensemble(source=owner.sources.find(s=>s.line.performance.impacts.length===1),rate=1){return createScoreComposition({version:2,id:'sextet-audio-test',name:'Sextet audio test',sources:[source],parts:Array.from({length:6},(_,i)=>({...chamberPart(`p${i}`),pan:(i-2.5)/3,gain:.2,transpose:i%3-1})),clips:Array.from({length:6},(_,i)=>({id:`c${i}`,sourceId:source.id,partId:`p${i}`,start:i*.25,repeats:1,interval:0,anchor:'impact',tuningId:null,rate}))});}
class Events{hidden=false;listeners=new Map();addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);}removeEventListener(type,fn){this.listeners.get(type)?.delete(fn);}emit(type){for(const fn of this.listeners.get(type)??[])fn();}}
function liveFixture(){const contexts=[],scheduled=[],timers=new Set(),doc=new Events(),win=new Events();class Context{constructor(){this.state='running';this.currentTime=0;this.closed=0;contexts.push(this);}close(){this.state='closed';this.closed++;return Promise.resolve();}}
 const player=createScoreAudio({Context,document:doc,window:win,makeRoutes(ctx){return {get:id=>id,dispose(){ctx.routesDisposed=true;}};},schedule(ctx,time,impact,part){const voice=impactAcoustics(impact).voice,nodes=Array.from({length:voice.partials.length+(voice.noise>0?1:0)},()=>({stop(){this.stopped=true;},disconnect(){this.disconnected=true;},addEventListener(){}}));scheduled.push({time,impact,part,nodes});return nodes;},setInterval(fn){timers.add(fn);return fn;},clearInterval(fn){timers.delete(fn);}});
 return {player,contexts,scheduled,doc,win,timers,advance(time){contexts.at(-1).currentTime=time;for(const fn of [...timers])fn();}};
}
function graphContext(){const graph=[],param=()=>({value:1,events:[],setValueAtTime(...a){this.events.push(['set',...a]);},exponentialRampToValueAtTime(...a){this.events.push(['ramp',...a]);}}),node=type=>{const n={type,connections:[],connect(dest){this.connections.push(dest);},disconnect(){this.disconnected=true;},start(time){this.startTime=time;},stop(time){if(time!==undefined)this.stopTime=time;this.stopped=true;},addEventListener(){}};graph.push(n);return n;};return {graph,sampleRate:44100,destination:{id:'destination'},createGain:()=>Object.assign(node('gain'),{gain:param()}),createStereoPanner:()=>Object.assign(node('pan'),{pan:param()}),createOscillator:()=>Object.assign(node('oscillator'),{frequency:param()}),createWaveShaper:()=>node('limiter'),createBufferSource:()=>node('noise'),createBiquadFilter:()=>Object.assign(node('filter'),{frequency:param(),Q:param()}),createBuffer:(channels,length,rate)=>({getChannelData:()=>new Float32Array(length),sampleRate:rate})};}
function offlineFixture(){const contexts=[];let finish;class Context{constructor(channels,length,sampleRate){Object.assign(this,graphContext(),{channels,length,sampleRate});contexts.push(this);}startRendering(){return new Promise(resolve=>{finish=()=>resolve({numberOfChannels:this.channels,sampleRate:this.sampleRate,length:this.length,getChannelData:()=>new Float32Array(this.length)});});}}return {Context,contexts,finish:()=>finish()};}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('six sparse parts are cheaper acoustically than four dense ones without changing attack budget',()=>{
 const sparse=scoreAudioPlan(ensemble()),source=createChamberPhrase(dense.sources[0],dense.acoustics[0]),heavy=ensemble(source,1.25);
 assert.equal(CHAMBER_AUDIO_LIMIT,36);assert.equal(sparse.attacks,6);assert.equal(sparse.overlap,6);assert.equal(new Set(sparse.events.map(e=>e.partId)).size,6);
 assert.throws(()=>scoreAudioPlan(heavy),/overlapping attacks/);
 heavy.parts=heavy.parts.slice(0,4);heavy.clips=heavy.clips.slice(0,4);heavy.clips.forEach((c,i)=>{c.start=i*.45;c.anchor='launch';c.rate=1;});const four=scoreAudioPlan(heavy);assert.equal(four.overlap,36);assert.ok(sparse.sourceNodes<four.sourceNodes);
 const allDense=ensemble(source,1.25);allDense.parts.forEach(p=>p.gain=.00001);assert.throws(()=>scoreAudioPlan(allDense),/overlapping attacks/);allDense.parts.slice(3).forEach(p=>p.muted=true);assert.ok(scoreAudioPlan(allDense).overlap<=36);
});

test('six-part rate, tuning, transpose, gain and pan remain independent and original captures remain unchanged',()=>{
 const v=upgradeScoreComposition(intentToScore(owner)),source=owner.sources[0],base=ensemble(source),before=JSON.stringify(base.sources);
 base.tunings=v.tunings;base.clips[5].tuningId=v.clips.find(c=>c.sourceId===source.id).tuningId;base.clips[5].rate=.8;base.parts[5].transpose=7;base.parts[5].pan=.9;base.parts[5].gain=.1;
 const plan=scoreAudioPlan(base),part=plan.events.filter(e=>e.partId==='p5'),comparison=scoreAudioPlan({...base,clips:base.clips.map(c=>({...c,tuningId:null,rate:1}))});
 assert.ok(part.length);assert.ok(part.every(e=>e.pan===.9&&e.playbackRate===.8));const unaffected=plan.events.filter(e=>e.partId!=='p5'),prior=comparison.events.filter(e=>e.partId!=='p5');assert.equal(unaffected.length,prior.length);unaffected.forEach((e,i)=>{close(e.impact.time-plan.preRoll,prior[i].impact.time-comparison.preRoll);assert.deepEqual({...e,impact:{...e.impact,time:0}},{...prior[i],impact:{...prior[i].impact,time:0}});});
 assert.equal(JSON.stringify(base.sources),before);assert.deepEqual(base.sources,[source]);
 const muted=structuredClone(base);muted.parts[5].muted=true;const m=scoreAudioPlan(muted);assert.equal(m.events.some(e=>e.partId==='p5'),false);assert.deepEqual(m.events,plan.events.filter(e=>e.partId!=='p5'));
});

test('all six live routes schedule once, complete naturally, and clean up through repeated interruption cycles',async()=>{
 const input=ensemble(undefined,.8),plan=scoreAudioPlan(input),f=liveFixture();await f.player.prepare();assert.equal(f.player.play(input),true);
 let time=0,i=0;while(time<plan.duration+.15){time+=[.014,.027,.041,.018][i++%4];f.advance(time);}
 assert.equal(f.scheduled.length,plan.attacks);assert.deepEqual(f.scheduled.map(e=>e.time),plan.events.map(e=>.1+e.impact.time));assert.equal(new Set(f.scheduled.map(e=>e.part)).size,6);assert.equal(f.player.state().audit.status,'finished');assert.equal(f.player.state().sources.length,6);assert.ok(f.player.state().sources.every(s=>s.active===0));assert.equal(f.player.state().audit.late.length,0);assert.equal(f.contexts[0].closed,1);assert.equal(f.timers.size,0);
 for(const action of ['stop','hidden','suspend','pagehide']){await f.player.prepare();assert.equal(f.player.play(input),true);for(let t=.02;t<6;t+=.02)f.advance(t);if(action==='hidden'){f.doc.hidden=true;f.doc.emit('visibilitychange');}else if(action==='suspend'){f.contexts.at(-1).state='suspended';f.contexts.at(-1).onstatechange();}else if(action==='pagehide')f.win.emit('pagehide');else f.player.stop();assert.equal(f.player.state().active,false);assert.ok(f.player.state().sources.every(s=>s.active===0));assert.equal(f.timers.size,0);f.doc.hidden=false;assert.equal(f.player.play(input),false);}
 assert.ok(f.contexts.every(c=>c.closed===1&&c.routesDisposed));f.player.dispose();
});

test('six-part offline graph and WAV keep all attacks, natural tails and six independently cleaned panners',async()=>{
 const v=ensemble(undefined,1.25),plan=scoreAudioPlan(v),f=offlineFixture(),pending=renderScoreAudio(v,{OfflineAudioContext:f.Context});f.finish();const {report}=await pending,ctx=f.contexts[0];
 assert.equal(report.attacks,6);assert.equal(report.overlappingAttacks,6);assert.equal(report.frames,Math.ceil(plan.duration*44100));assert.equal(report.tail,2.4);assert.equal(ctx.graph.filter(n=>n.type==='pan').length,6);assert.ok(ctx.graph.filter(n=>n.type==='pan').every(n=>n.disconnected));assert.equal(ctx.graph.filter(n=>n.type==='limiter').length,1);
 assert.deepEqual(ctx.graph.filter(n=>n.type==='noise').map(n=>n.startTime),plan.events.map(e=>e.impact.time));
 const wav=renderScoreWav(v,{OfflineAudioContext:f.Context});f.finish();const {bytes,metrics}=await wav,view=new DataView(bytes.buffer);assert.equal(view.getUint16(22,true),2);assert.equal(view.getUint32(24,true),44100);assert.equal(bytes.length,44+metrics.frames*4);assert.equal(metrics.rates.length,6);
 const abort=new AbortController(),cancelled=renderScoreAudio(v,{OfflineAudioContext:f.Context,signal:abort.signal});abort.abort();f.finish();await assert.rejects(cancelled,/cancelled/);assert.ok(f.contexts[2].graph.filter(n=>n.type==='pan').every(n=>n.disconnected));
 // Graph doubles return silence: this proves routing, clocks and cleanup only.
});
