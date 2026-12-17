// Repeatable listening evidence. Render the two adapters without wrapping an
// entire game in a simulated clock. This script needs a checkout with #113.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { launchCharge } from '../../lib/shot-tools.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const authority = '073a5a59bce88c6478e0582571a41a70c874a341';
const source = (file, old) => old ? execFileSync('git', ['show', authority+':'+file], {encoding:'utf8'}) : readFileSync(file,'utf8');
const url = js => 'data:text/javascript;base64,'+Buffer.from(js).toString('base64');
const bus = url(source('lib/yard-launcher.js'));
function between(text, start, end) {
  const i = text.indexOf(start), j = text.indexOf(end, i + start.length);
  assert.ok(i>=0 && j>i, 'Review updated launcher code before measuring '+start);
  return text.slice(i,j);
}
function timberModule(old) {
  // Use the TS closures, including actual gain, tone, noise and automation
  // calls, from each revision. Omit the flight whistle and all impact cues.
  const game=source('app/manners-game.tsx',old);
  const adapter=`
    ${old?'':"import {configureCharge,launcherBus,pressLauncher,releaseLauncher,updateCharge} from '"+bus+"';"}
    export function create(mode) {
      const mutedRef={current:false}, publicYard=true, maxPowerRef={current:mode==='max'}, powerModeRef={current:mode};
      let audioContext=null, audioMasterRef={current:null}, launcherOutput=null, chargeTone=null, flightTone=null;
      ${between(game,'const ensureAudio =','const playBreach =')}
      return {
        begin() { ${between(game,'startChargeTone();','setGamePhase("charging");')} },
        update(nextCharge) { ${between(game,'if (chargeTone && audioContext)','if (now - lastRenderUiAt')} },
        finish(power, cancel) { stopChargeTone(); if(!cancel)playLaunch(power); }
      };
    }`;
  return url(ts.transpileModule(adapter,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText);
}
function exchangeModule(old) {
  return url(source('lib/playgrounds-audio.js',old).replace('./yard-launcher.js', bus));
}
const modes = [['hold',.8,250],['set',.8,250],['hold',.2,500],['set',.2,500],
  ['hold',.8,2000],['set',.8,2000],['hold',1,3000],['max',1,0],['hold',.8,500,true]];
const cases=modes.map(([mode,selected,ms,cancel=false])=>({
  mode,ms,cancel,power:launchCharge(mode,selected,ms,mode==='max'),
  updates:Array.from({length:Math.max(0,Math.round(ms*60/1000)-1)},(_,i)=>[(i+1)/60,launchCharge(mode,selected,(i+1)*1000/60)]),
}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
try{
  const page=await browser.newPage();
  const {rows,examples}=await page.evaluate(async ({modules,cases,listen})=>{
    const examples=[];
    const rate=48000, result=[];
    const peak=data=>data.reduce((a,b)=>Math.max(Math.abs(b),a),0);
    const db=n=>n ? +(20*Math.log10(n)).toFixed(2) : null;
    const rms=data=>db(Math.sqrt(data.reduce((a,b)=>a+b*b,0)/data.length));
    function strongest(data) {
      if (!peak(data)) return null;
      let max=0,hz=0;
      for(let f=40; f<=405; f++){
        let re=0, im=0;
        for(let i=0;i<data.length;i+=4){
          const angle=2*Math.PI*f*i/rate;
          re+=data[i]*Math.cos(angle); im+=data[i]*Math.sin(angle);
        }
        if(re*re+im*im>max){max=re*re+im*im;hz=f;}
      }
      return hz;
    }
    for(const [tag,timber,exchange] of modules){
      const courtyards=await import(timber), playgrounds=await import(exchange);
      for(const {mode,ms,cancel,power,updates} of cases) {
        let reference;
        for(const yard of ['Timber','Exchange']){
          let now=0,seed=39;
          const start=Math.round(ms*rate/1000), ctx=new OfflineAudioContext(1,start+rate*.7,rate);
          // The graph and AudioParams are real. Only the control-clock sampling
          // is scripted. All start/stop automation is scheduled before rendering.
          const proxy=new Proxy(ctx,{get(obj,key){
            if(key==='currentTime')return now;
            if(key==='state')return 'running';
            const value=obj[key];
            return typeof value==='function'?value.bind(obj):value;
          }});
          const real=window.AudioContext, random=Math.random;
          window.AudioContext=class {constructor(){return proxy;}};
          Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
          try{
            const isTimber=yard==='Timber';
            const voice=isTimber?courtyards.create(mode):playgrounds.createPlaygroundAudio({publicYard:true});
            if(isTimber)voice.begin();
            else { voice.unlock(); if(mode!=='max')voice.chargeStart(mode); }
            let last=-1;
            for(const [time,value] of updates){
              now=time;
              if(isTimber)voice.update(value);
              else if(tag==='Open Lines'||Math.abs(last-value)>.005){last=value;voice.chargeUpdate(value);}
            }
            now=ms/1000;
            if(isTimber)voice.finish(power,cancel);
            else {voice.chargeStop();if(!cancel)voice.launch(power);}
          }finally{window.AudioContext=real;Math.random=random;}
          const pcm=(await ctx.startRendering()).getChannelData(0);
          if(listen) {
            // Two opening gestures per revision, then matching timed holds in
            // the new build. Save the same samples used for the measurements.
            const opener=ms===250 && mode===(yard==='Timber'?'hold':'set');
            const timed=tag==='Open Lines' && ms===2000 && mode==='hold';
            if(opener||timed)examples.push(Array.from(pcm));
          }
          const pre=pcm.subarray(Math.max(0,start-rate*.1),start);
          const delta=reference ? pcm.reduce((d,s,i)=>Math.max(d,Math.abs(s-reference[i])),0) : null;
          reference=pcm;
          result.push({tag,yard,mode,ms,power,cancel,
            holdHz:strongest(pre),holdDB:pre.length?rms(pre):null,
            pressDB:ms?rms(pcm.subarray(0,Math.round(rate*.1))):null,
            releaseDB:rms(pcm.subarray(start,start+Math.round(rate*.2))),
            releasePeakDB:db(peak(pcm.subarray(start))),
            tailPeakDB:db(peak(pcm.subarray(start+Math.round(rate*.1)))),delta});
        }
      }
    }
    return {rows:result,examples};
  },{listen:!!process.env.LAUNCHER_MP3,modules:[['#113',timberModule(true),exchangeModule(true)],['Open Lines',timberModule(false),exchangeModule(false)]],cases});
  if(process.env.LAUNCHER_MP3){
    const starts=[0,1.4,3.2,4.6,6.4,9.6];
    assert.equal(examples.length,starts.length);
    const samples=new Float32Array(48000*12.5);
    examples.forEach((clip,i)=>samples.set(clip,Math.round(48000*starts[i])));
    execFileSync('ffmpeg',['-loglevel','error','-n','-f','f32le','-ar','48000','-ac','1','-i','pipe:0',
      '-codec:a','libmp3lame','-b:a','96k',process.env.LAUNCHER_MP3],{input:Buffer.from(samples.buffer)});
  }
  console.log(JSON.stringify({authority,chromium:browser.version(),rate:48000,rows},null,2));
  for(const row of rows.filter(r=>r.tag==='Open Lines')){
    assert.ok(row.delta===null||row.delta<.00001,'Shared launcher output disagrees at matched power');
    // At 250 ms the analysis window still overlaps the quiet end of the latch.
    if(row.mode==='set')assert.ok(row.holdDB===null||row.holdDB < -85);
    if(row.cancel)assert.equal(row.tailPeakDB,null);
  }
}finally{await browser.close();}
