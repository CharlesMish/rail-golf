// Shoot in a fresh browser. No test hooks in the game or injections into Havok.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {havok} from '../playgrounds/architecture-harness.mjs';
import {verifyYardRecording,recordingWorld} from '../../lib/yard-recording.js';
import {YARD_VOICES,comparisonExcerpt,yardAudition} from '../../lib/yard-music-audio.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const out=process.env.REVIEW_DIR??join(tmpdir(),'three-yard-visit');
mkdirSync(out,{recursive:true});
const origin=process.env.RAIL_URL??'http://localhost:3098';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:['--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1290,height:860},hasTouch:true});
page.setDefaultTimeout(90000);
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)errors.push(r.url());});
await page.addInitScript(()=>{
  window.contexts=[];
  window.sources=0;
  window.AudioContext=class extends AudioContext{
    constructor(...args){
      super(...args);window.contexts.push(this);
      for(const k of ['createOscillator','createBufferSource']){
        const create=this[k].bind(this);
        this[k]=(...args)=>{window.sources++;return create(...args);};
      }
    }
  };
});
const notes=[];
const photo=name=>page.screenshot({path:join(out,name+'.png')});
const phase=name=>page.locator('main[data-phase="'+name+'"]').waitFor({timeout:240000});
const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
const label=name=>page.getByLabel(name,{exact:true});
const sources=()=>page.evaluate(()=>window.sources);
const summary=text=>page.locator('summary').filter({hasText:text}).first();
const sizes=async (width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(300);};
try{
  await page.goto(origin+'/');
  await photo('home');
  assert.equal(await page.locator('canvas').count(),0);
  assert.equal(await page.evaluate(()=>window.contexts.length),0);
  await sizes(375,810);
  await page.locator('nav').last().scrollIntoViewIfNeeded();
  await photo('home-phone');
  for(const world of process.argv.slice(2).length?process.argv.slice(2):['timber','autumn','exchange']){
    await sizes(1290,860);
    await page.goto(origin+'/counterline/resonance'+(world==='exchange'?'':'/'+world));
    await phase('ready');await page.getByRole('region',{name:'Yard music'}).waitFor();
    await photo(world+'-ready');
    const choice=await label('Yard voice').inputValue();
    console.log(world,choice);
    await sizes(390,844);
    await photo(world+'-phone');
    await sizes(890,390);await photo(world+'-wide');
    await sizes(1120,757);
    await page.keyboard.press('Space');await phase('flight');
    await page.getByRole('region',{name:'Yard music'}).getByRole('img').waitFor();
    await photo(world+'-flight');await phase('result');await photo(world+'-result');
    const live=await page.getByRole('region',{name:'Yard music'}).innerText();
    console.log(live.slice(0,450));
    assert.doesNotMatch(live,/incomplete|unavailable|missing/i);
    assert.equal(await page.evaluate(()=>window.contexts.length),1);
    const pending=page.waitForEvent('download');
    await button('Download journey').tap();
    const file=readFileSync(await (await pending).path());
    const data=JSON.parse(file);
    assert.equal(data.voice,choice);
    const take=await verifyYardRecording(data.take,havok);
    assert.equal(recordingWorld(take),world);
    await summary('Compare voices').tap();
    const counts={};
    for(const excerpt of ['opening','cluster']){
      await label('Listening window').selectOption(excerpt);
      counts[excerpt]={};
      for(const [id,name] of Object.entries(YARD_VOICES).filter(([id])=>id!=='original')){
        const before=await sources();
        const expected=yardAudition(id,comparisonExcerpt(take,excerpt)).sources;
        await button(name).tap();
        await page.waitForFunction(n=>window.sources>=n,before+expected,{timeout:10000});
        assert.equal(await label('Yard voice').inputValue(),id);
        const total=await sources()-before;
        assert.equal(total,expected);
        counts[excerpt][name]=total;console.log(world,excerpt,name,total);
      }
    }
    await photo(world+'-compare');
    if(await button('Stop playback').isVisible()){
      await button('Stop playback').tap({timeout:4000}).catch(async e=>{
        if(!await button('Play take').isVisible())throw e;
      });
    }
    await sizes(390,844);await photo(world+'-result-phone');
    await button('Collect journey').tap();
    await page.getByRole('link',{name:/Arrange & watch/}).tap();
    await button('Play journey').waitFor();await photo(world+'-studio-phone');
    assert.equal(await label('Lead voice').inputValue(),'heartwood-marimba-damped-v1');
    await sizes(1340,935);await photo(world+'-studio');
    await button('Play journey').tap();await button('Stop').waitFor();
    await page.waitForTimeout(2300);await photo(world+'-film');await button('Stop').tap();
    await page.waitForFunction(()=>window.contexts.every(c=>c.state==='closed'));
    const entry={world,voice:choice,bytes:file.length,build:take.build,notes:take.strikes.map(s=>s.note),contacts:take.contacts.length,
      path:take.path.length,elapsed:take.elapsed,terminal:take.reason,counts};
    notes.push(entry);console.log(entry);
  }
  assert.deepEqual(errors,[]);
}finally{
  await photo('last').catch(()=>{});
  console.log((await page.locator('main').innerText({timeout:1000}).catch(()=>'')).slice(0,600));
  writeFileSync(join(out,'visit.json'),JSON.stringify({origin,chromium:browser.version(),errors,notes},null,2)+'\n');
  await browser.close();
}
