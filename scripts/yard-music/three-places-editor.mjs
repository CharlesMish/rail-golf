// Run against the built candidate. Each profile is disposable. Chromium uses
// the rendered Film controls, the Web Audio transport and real file downloads.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.REVIEW_DIR??join(tmpdir(),'three-places-editor');
const origin=process.env.RAIL_URL??'http://localhost:3039';
const editor=origin+'/counterline/journeys';
const recordedVoice='heartwood-muted-bronze-dry-v1';
const collectionKey='rail-golf:phrase-collection:v1';
const legacyKey='rail-golf:exchange-journeys:v1';
const sample=JSON.parse(readFileSync(new URL('../../public/play-compose/bow-and-answer.json',import.meta.url))).score.sources[2];
const library=name=>JSON.stringify({format:'rail-golf-phrase-collection',version:1,pins:[sample.id],phrases:[{...sample,name}]});
const errors=[];
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:['--disable-gpu'],
});
const report={origin,chromium:browser.version(),worlds:{},errors};
mkdirSync(dir,{recursive:true});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const field=(p,name)=>p.getByLabel(name,{exact:true});
const ready=p=>p.locator('[aria-label="Journey"]:enabled').waitFor();
const upload=(p,buffer)=>field(p,'Journey file').setInputFiles({name:'journey.json',mimeType:'application/json',buffer});
const open=async(p,value)=>{
  await field(p,'Journey').selectOption(value);
  await ready(p);
  assert.equal(await field(p,'Journey').inputValue(),value);
};
async function profile(){
  const p=await browser.newPage({viewport:{width:1366,height:1030},hasTouch:true});
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  await p.addInitScript(()=>{
    window.contexts=[];
    window.AudioContext=class extends window.AudioContext{
      constructor(...args){super(...args);window.contexts.push(this);}
    };
  });
  return p;
}
async function file(p,name){
  const next=p.waitForEvent('download');
  await button(p,name).tap();
  return readFileSync(await (await next).path());
}
async function show(p,name){
  await p.screenshot({path:join(dir,name+'.png')});
  assert.equal(await p.locator('main').evaluate(m=>m.scrollWidth),p.viewportSize().width);
}
async function listen(p){
  await button(p,'Play journey').tap();
  await button(p,'Stop').waitFor();
  await p.waitForFunction(()=>Number(document.querySelector('[aria-label="Film position"]').value)>.5);
  assert.equal(await field(p,'Lead voice').isDisabled(),true);
  await button(p,'Stop').tap();
  await p.waitForFunction(()=>window.contexts.length>0&&window.contexts.every(c=>c.state==='closed'));
}
let active;
try{
  const p=active=await profile();
  await p.goto(editor);
  await ready(p);
  const raw=await file(p,'Download journey');
  const old=JSON.stringify({version:1,entries:[JSON.parse(raw)]});
  const original=library('A reply of my own');
  await p.evaluate(([a,v,b,w])=>{localStorage.setItem(a,v);localStorage.setItem(b,w);},[legacyKey,old,collectionKey,original]);
  await p.goto(editor+'?take='+encodeURIComponent(JSON.parse(raw).id));
  await ready(p);
  assert.equal(await button(p,'Remove').count(),0);
  assert.deepEqual(JSON.parse(await file(p,'Download journey')),JSON.parse(raw));
  const ids=new Map(),files=new Map();
  for(const [world,option] of [['exchange','example'],['timber','example-timber'],['autumn','example-autumn']]){
    await open(p,option);
    const take=JSON.parse(await file(p,'Download journey'));
    assert.equal(take.world??'exchange',world);
    assert.ok(take.strikes.length>1);
    if(world==='autumn'){
      // A file prepared with the live study's envelope and this actual take.
      const wrapped={format:'rail-golf-journey-take',version:1,take,voice:recordedVoice,title:'Climbing the ridge'};
      await upload(p,Buffer.from(JSON.stringify(wrapped)));await ready(p);
      assert.equal(await field(p,'Journey').inputValue(),take.id);
      assert.equal(await field(p,'Lead voice').inputValue(),recordedVoice);
      assert.deepEqual(JSON.parse(await file(p,'Download journey')),wrapped);
      // Personal takes now open solo. Add the same second phrase explicitly
      // to keep exercising the historical three-panel arrangement.
      assert.equal(await field(p,'Reply 1 phrase').inputValue(),'');
      assert.equal(await field(p,'Reply 2 phrase').inputValue(),'');
      const bow=field(p,'Reply 2 phrase').locator('optgroup[label="Bow and answer"] option').first();
      await field(p,'Reply 2 phrase').selectOption(await bow.getAttribute('value'));
    }
    await field(p,'Arrangement name').fill('Three places · '+world);
    await field(p,'Lead voice').selectOption('heartwood-rosewood-dry-v1');
    await field(p,'Reply 1 phrase').selectOption('local/'+sample.id);
    await field(p,'Reply 1 voice').selectOption('heartwood-marimba-damped-v1');
    await field(p,'Reply 1 register').selectOption('same');
    await field(p,'Reply 1 launch time').press('ArrowRight');
    if(world==='timber')await field(p,'Reply 2 phrase').selectOption('');
    await button(p,'Save arrangement').tap();
    await ready(p);
    const id=await field(p,'Journey').inputValue();
    assert.match(id,/^arrangement-/);
    ids.set(world,id);
    assert.equal(await field(p,'Reply 1 phrase').inputValue(),'mix/0');
    const portable=await file(p,'Download arrangement');
    const data=JSON.parse(portable);
    files.set(world,portable);
    assert.deepEqual(data.take,take);
    assert.equal(data.captureVoice,world==='autumn'?recordedVoice:undefined);
    assert.equal(data.slots[0].phrase.name,'A reply of my own');
    assert.equal(data.slots[0].offset,2.1);
    assert.equal(data.slots[0].lower,false);
    if(world==='timber')assert.equal(data.slots[1].phrase,null);
    assert.equal(await p.locator('canvas').count(),world==='timber'?2:3);
    await show(p,world);
    await listen(p);
    const wav=await file(p,'Export WAV');
    assert.equal(wav.readUInt16LE(22),2);
    const duration=(wav.length-44)/(wav.readUInt32LE(24)*4);
    assert.ok(duration>=take.elapsed);
    report.worlds[world]={notes:take.strikes.length,leadSeconds:take.elapsed,bytes:portable.length,wavSeconds:duration};
    console.log(world,report.worlds[world]);
  }
  await p.reload();await ready(p);
  assert.equal(await field(p,'Journey').inputValue(),ids.get('autumn'));
  assert.deepEqual(JSON.parse(await file(p,'Download arrangement')),JSON.parse(files.get('autumn')));
  await field(p,'Search journeys').fill('Timber reply');
  assert.equal(await field(p,'Journey').locator('optgroup[label="Saved arrangements"] option').count(),1);
  await open(p,ids.get('timber'));
  assert.equal(await field(p,'Reply 2 phrase').inputValue(),'');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacyKey),old);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),collectionKey),original);
  await p.setViewportSize({width:390,height:844});
  await show(p,'phone');
  await p.close();

  const q=active=await profile();
  const collision=library('Same ID on a new device');
  await q.addInitScript(([k,v])=>localStorage.setItem(k,v),[collectionKey,collision]);
  await q.goto(editor+'?world=autumn');
  await ready(q);
  assert.equal(await field(q,'Journey').inputValue(),'example-autumn');
  await upload(q,files.get('autumn'));await ready(q);
  assert.equal(await field(q,'Reply 1 phrase').inputValue(),'mix/0');
  assert.equal(await field(q,'Lead voice').inputValue(),'heartwood-rosewood-dry-v1');
  assert.deepEqual(JSON.parse(await file(q,'Download arrangement')),JSON.parse(files.get('autumn')));
  await listen(q);
  await button(q,'Restore voice').tap();
  assert.equal(await field(q,'Lead voice').inputValue(),recordedVoice);
  const lead=JSON.parse(await file(q,'Download journey'));
  assert.equal(lead.voice,recordedVoice);
  assert.deepEqual(lead.take,JSON.parse(files.get('autumn')).take);
  await field(q,'Arrangement name').fill('Unsaved variation');
  q.once('dialog',d=>d.dismiss());
  await field(q,'Journey').selectOption('example');
  assert.equal(await field(q,'Arrangement name').inputValue(),'Unsaved variation');
  const broken=JSON.parse(files.get('autumn'));
  broken.take.path[2].y+=.01;
  q.once('dialog',d=>d.accept());
  await upload(q,Buffer.from(JSON.stringify(broken)));
  await q.getByRole('alert').waitFor();
  await ready(q);
  assert.equal(await field(q,'Arrangement name').inputValue(),'Unsaved variation');
  assert.equal(await q.evaluate(k=>localStorage.getItem(k),collectionKey),collision);
  assert.equal(await field(q,'Journey').locator('optgroup[label="Saved arrangements"] option').count(),1);
  await q.close();
  const r=active=await profile();
  await r.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new Error('unavailable');}}));
  await r.goto(editor+'?world=timber');await ready(r);
  await button(r,'Save arrangement').tap();await ready(r);
  assert.match(await r.getByRole('alert').innerText(),/temporary/i);
  assert.equal(JSON.parse(await file(r,'Download arrangement')).take.world,'timber');
  assert.deepEqual(errors,[]);
  console.log('Verified temporary recovery, capture voice restoration, read-only legacy opening, search, reload, portable import, same-ID isolation, discard guard and altered path rejection.');
}finally{
  await active?.screenshot({path:join(dir,'latest.png')}).catch(()=>{});
  writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
