// Run from repository root with the same optional tools as render.mjs.
// The comparison uses the original signal without per-voice normalization.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {YARD_VOICES,yardAudition,comparisonExcerpt} from '../../lib/yard-music-audio.js';
import {verifyYardRecording} from '../../lib/yard-recording.js';
import {havok} from '../playgrounds/architecture-harness.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const {buildSync}=require('esbuild');
const output=process.env.REVIEW_DIR??join(tmpdir(),'yard-voice-review');
mkdirSync(output,{recursive:true});
const take=await verifyYardRecording(JSON.parse(readFileSync('docs/places-in-harmony/evidence/exchange-journey.json')),havok);
const bundle=buildSync({stdin:{contents:`
  import {scheduleAcousticImpact} from './lib/acoustic-voices.js';
  import {resonanceMixInput} from './lib/worldcraft-resonance.js';
  window.render=async ({duration,notes})=>{
    const ctx=new OfflineAudioContext(1,Math.ceil(duration*44100),44100);
    const bus=resonanceMixInput(ctx);
    for(const note of notes)scheduleAcousticImpact(ctx,note.time,note,bus);
    const samples=(await ctx.startRendering()).getChannelData(0);
    let binary='';
    const bytes=new Uint8Array(samples.buffer);
    for(let i=0;i<bytes.length;i+=8192)
      binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(binary);
  };`,resolveDir:process.cwd()},platform:'browser',bundle:true,write:false,format:'iife'});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
  const p=await browser.newPage();
  await p.addScriptTag({content:bundle.outputFiles[0].text});
  const stats={chromium:browser.version(),sampleRate:44100,channels:1,build:take.build,excerpts:{}};
  for(const key of ['opening','cluster']){
    const segment=comparisonExcerpt(take,key);
    const voices={};
    stats.excerpts[key]={notes:segment.strikes.map(s=>[s.note,s.time,s.normalSpeed]),voices};
    let reference;
    for(const [id,name] of Object.entries(YARD_VOICES)){
      if(id==='original')continue;
      const plan=yardAudition(id,segment);
      const pcm=Buffer.from(await p.evaluate(value=>window.render(value),plan),'base64');
      const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4);
      if(!reference)reference=samples;
      const window=(start,end)=>{
        let sum=0,diff=0;
        const lo=Math.round(start*44100),hi=Math.round(end*44100);
        for(let i=lo;i<hi;i++){
          sum+=samples[i]**2;
          diff+=(samples[i]-reference[i])**2;
        }
        return {rms:Math.sqrt(sum/(hi-lo)),differenceFromConcertRms:Math.sqrt(diff/(hi-lo))};
      };
      let peak=0;
      for(const sample of samples)peak=Math.max(peak,Math.abs(sample));
      assert.ok(peak>0&&peak<1);
      voices[name]={duration:plan.duration,sources:plan.sources,peak,early:window(0,.06),late:window(.3,.8)};
      if(process.env.RENDER_MP3)execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar','44100','-ac','1',
        '-i','pipe:0','-codec:a','libmp3lame','-q:a','4',join(output,key+'-'+id+'.mp3')],{input:pcm});
    }
    console.log(key,voices);
    assert.ok(voices['Hard Rosewood'].early.differenceFromConcertRms>0);
    assert.ok(voices['Damped Marimba'].early.differenceFromConcertRms<.00001);
    assert.ok(voices['Damped Marimba'].late.rms<voices['Concert Marimba'].late.rms);
  }
  writeFileSync(join(output,'listening.json'),JSON.stringify(stats,null,2)+'\n');
}finally{await browser.close();}
