// A listening proof using the same scheduler as Play together. Requires
// Playwright, Chromium, esbuild and FFmpeg with libmp3lame.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createYardStudy,LONG_OPENING} from '../../lib/yard-music.js';
import {yardAudition,yardCompanions} from '../../lib/yard-music-audio.js';
import {architectureHarness} from '../playgrounds/architecture-harness.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const {buildSync}=require('esbuild');
const output=process.env.REVIEW_DIR??join(tmpdir(),'yard-music-report');
mkdirSync(output,{recursive:true});
const study=createYardStudy(),h=architectureHarness(study.config);
let take;
try{
  h.shoot(LONG_OPENING);
  take=study.getSnapshot().capture;
}finally{h.dispose();}
if(process.env.COMPARE_TAKE)assert.deepEqual(take,JSON.parse(readFileSync(process.env.COMPARE_TAKE)));
const companions=yardCompanions(JSON.parse(readFileSync('public/play-compose/bow-and-answer.json')));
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
  const stats={chromium:browser.version(),sampleRate:44100,channels:1,elapsed:take.elapsed,voice:study.getSnapshot().voice};
  for(const [name,companion] of [['solo',null],['together',companions[1]]]){
    const delay=companion?1.5:0;
    const plan=yardAudition(stats.voice,take,companion,delay);
    const pcm=Buffer.from(await p.evaluate(plan=>window.render(plan),plan),'base64');
    let sum=0,peak=0;
    for(let i=0;i<pcm.length;i+=4){
      const sample=pcm.readFloatLE(i);
      sum+=sample*sample;
      peak=Math.max(peak,Math.abs(sample));
    }
    assert.ok(peak>0&&peak<1&&Number.isFinite(sum));
    const {duration,sources,nodes,notes}=plan;
    stats[name]={companion:companion?.name??null,delay,attacks:notes.length,duration,sources,nodes,
      peak,rms:Math.sqrt(sum/(pcm.length/4))};
    execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar','44100','-ac','1',
      '-i','pipe:0','-codec:a','libmp3lame','-q:a','6',join(output,name+'.mp3')],{input:pcm});
  }
  writeFileSync(join(output,'render.json'),JSON.stringify(stats,null,2)+'\n');
  console.log(stats);
}finally{await browser.close();}
