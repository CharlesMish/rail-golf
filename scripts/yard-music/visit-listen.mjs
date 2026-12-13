// Chromium clock, source and gesture checks. Not a listening judgement.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {YARD_VOICES,comparisonExcerpt,yardAudition} from '../../lib/yard-music-audio.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const sample=JSON.parse(readFileSync('docs/places-in-harmony/evidence/exchange-journey.json'));
const output=process.env.REVIEW_DIR??join(tmpdir(),'rail-listen');
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:['--disable-gpu'],
});
try{
  const p=await browser.newPage({hasTouch:true,viewport:{width:1190,height:880}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.addInitScript(()=>{
    window.created=0;
    window.scheduled=0;
    window.AudioContext=class extends AudioContext{
      constructor(...args){
        super(...args);
        window.created++;
        for(const key of ['createBufferSource','createOscillator']){
          const make=this[key].bind(this);
          this[key]=(...args)=>{window.scheduled++;return make(...args);};
        }
      }
    };
  });
  const button=name=>p.getByRole('button',{name,exact:true});
  await p.goto(process.env.RAIL_URL+'/counterline/resonance/listen');
  await p.waitForLoadState('networkidle');
  assert.equal(await p.evaluate(()=>window.created),0);
  assert.equal(await p.locator('canvas').count(),0);
  await p.screenshot({path:join(output,'listen.png')});
  let count=0;
  for(const [key,label] of [['opening','First note'],['cluster','Closest four'],['whole','Whole line']]){
    await button(label).tap();
    for(const [id,name] of Object.entries(YARD_VOICES).filter(([id])=>id!=='original')){
      const {sources}=yardAudition(id,comparisonExcerpt(sample,key));
      count+=sources;
      await button(name).tap();
      await p.waitForFunction(n=>window.scheduled===n,count,{timeout:4000});
      assert.equal(await button(name).getAttribute('aria-pressed'),'true');
    }
    await p.setViewportSize({width:375,height:812});
    assert.equal(await p.evaluate(()=>document.querySelector('main').scrollWidth),375);
    await p.screenshot({path:join(output,'listen-'+key+'.png'),fullPage:true});
    await button('■ Stop').tap();
    assert.ok(await button('■ Stop').isDisabled());
  }
  assert.equal(await p.evaluate(()=>window.created),1);
  assert.deepEqual(errors,[]);
  console.log(browser.version(),count,'sources across 12 auditions on one context. No errors.');
}finally{await browser.close();}
