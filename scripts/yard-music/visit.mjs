// Requires Playwright and a Chromium with WebGL. No game-only test hooks.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {chromium}=createRequire(import.meta.url)('playwright');
const output=process.env.REVIEW_DIR??join(tmpdir(),'yard-music-report');
const origin=process.env.RAIL_URL??'http://localhost:3034';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const p=await browser.newPage({viewport:{width:1120,height:740},hasTouch:true});
p.setDefaultTimeout(110000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('response',e=>{if(e.status()>=400)errors.push([e.status(),e.url()]);});
await p.addInitScript(()=>{
  window.ears=[];
  window.AudioContext=class extends window.AudioContext {
    constructor(...args){
      super(...args);
      const log={sources:0,peak:0,current:0,context:this};window.ears.push(log);
      for(const key of ['createBufferSource','createOscillator']){
        const make=this[key].bind(this);
        this[key]=(...args)=>{
          const source=make(...args),start=source.start.bind(source);
          source.start=(...args)=>{
            source.addEventListener('ended',()=>log.current--,{once:true});
            log.sources++;log.peak=Math.max(log.peak,++log.current);start(...args);
          };
          return source;
        };
      }
    }
  };
});
const audit=()=>p.evaluate(()=>window.ears.map(({context,sources,peak,current})=>({state:context.state,sources,peak,current})));
const shot=name=>p.screenshot({path:join(output,name+'.png')});
const phase=name=>p.locator('main[data-phase="'+name+'"]').waitFor();
const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'});
const region=p.getByRole('region',{name:'Yard music'});
const log={origin,chromium:browser.version(),errors};
try{
  await p.goto(origin+'/lab/yard-music');await phase('ready');
  await shot('ready');
  assert.deepEqual(await audit(),[]);
  await btn(/Fire · 69%/).tap();await phase('flight');
  await region.getByRole('img').waitFor();await shot('flight');
  await phase('result');await shot('result');
  log.result=await region.innerText();
  assert.match(log.result,/12 notes.*13\.65/i);
  assert.doesNotMatch(log.result,/unavailable/);
  log.live=await audit();console.log('live',log.live);
  await region.locator('summary').tap();
  const pending=p.waitForEvent('download');
  await btn('Download strikes').tap();
  const take=JSON.parse(readFileSync(await (await pending).path(),'utf8'));
  assert.equal(take.strikes.length,12);writeFileSync(join(output,'take.json'),JSON.stringify(take,null,2)+'\n');
  await region.locator('summary').tap();
  await btn('Play take').tap();await btn('Stop playback').waitFor();
  await p.waitForFunction(min=>window.ears[0].sources>=min,log.live[0].sources+135);
  log.solo=await audit();
  assert.equal(log.solo[0].sources-log.live[0].sources,135);
  await btn('Stop playback').tap();await p.waitForFunction(()=>window.ears[0].current===0);
  await p.getByLabel('Replay with').selectOption({label:'Ricochet Hall'});
  await btn('Play together').tap();await btn('Stop playback').waitFor();
  await p.waitForFunction(min=>window.ears[0].sources>=min,log.solo[0].sources+174);
  log.together=await audit();
  assert.equal(log.together[0].sources-log.solo[0].sources,174);
  await shot('together');
  await btn('Sound on').tap();await p.waitForFunction(()=>window.ears[0].current===0);
  assert.ok(await btn('Play together').isDisabled());
  await btn('Sound off').tap();
  await p.getByLabel('Yard voice').selectOption('original');
  await btn(/Next shot/).tap();await phase('ready');
  await p.setViewportSize({width:390,height:844});
  await shot('phone');
  const before=await audit();
  await btn(/Fire · 69%/).tap();await phase('flight');
  await region.getByRole('img').waitFor();
  await btn('Stop shot').tap();await phase('result');
  log.interrupted=await audit();
  assert.ok(log.interrupted[0].sources-before[0].sources<30);
  assert.equal(await btn('Download strikes').count(),0);
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  await p.locator('a[href="/"]').first().tap();await p.waitForURL(origin+'/');
  await p.waitForFunction(()=>window.ears.length===1&&window.ears[0].context.state==='closed');
  log.closed=await audit();
  assert.ok(log.closed[0].peak<=256);
  console.log('closed',log.closed);assert.deepEqual(errors,[]);
}catch(e){
  console.log((await p.locator('body').innerText()).slice(0,900));
  console.log(await audit());
  await shot('failure');throw e;
}finally{
  writeFileSync(join(output,'visit.json'),JSON.stringify(log,null,2)+'\n');
  await browser.close();
}
