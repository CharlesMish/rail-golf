// Exercise the public controls against a production build in new browser contexts.
// Playwright and Chromium are supplied by the review environment.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const origin = process.env.RAIL_URL || 'http://localhost:3000';
const out = process.env.REVIEW_DIR || join(tmpdir(), 'rail-first-visit');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  headless:true, executablePath: process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const report = { origin, browser: browser.version(), scope: 'Scripted Chromium, SwiftShader, emulated touch. No human listening or device certification.', errors: [], results: [] };
const note = (test, data={}) => { report.results.push({test,...data}); console.log(test,data); };
const get = async (page,key) => page.evaluate(k=>localStorage.getItem(k),key);
const makePage = async (width=900,height=650,touch=false) => {
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,acceptDownloads:true});
  p.setDefaultTimeout(120000);
  p.on('pageerror',e=>report.errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))report.errors.push([r.status(),r.url()]);});
  await p.addInitScript(()=>{
    window.openedAudio=[];
    if(window.AudioContext) window.AudioContext=class extends AudioContext {
      constructor(...args){ super(...args);window.openedAudio.push(this); }
    };
  });
  return p;
};
const visit=async (p,path)=>{
  for(let i=0;i<15;i++){
    try {const res=await p.goto(origin+path);assert.equal(res.status(),200);return;}
    catch(e){if(!String(e).includes('CONNECTION_REFUSED')||i===14)throw e;await p.waitForTimeout(400);}
  }
};
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const ready=p=>p.locator('main[data-phase="ready"]').waitFor();
const result=p=>p.locator('main[data-phase="result"]').waitFor({timeout:90000});
const shot=async (p,name)=>p.screenshot({path:join(out,name+'.png')});
async function landing(){
  const p=await makePage(1360,800);
  await visit(p,'/');
  await p.evaluate(()=>document.fonts.ready);
  for (const [width,height] of [[1360,800],[1280,670],[1024,768],[820,1040],[390,844],[360,740]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(150);
    const sizes=await p.evaluate(()=>({
      scrollWidth:document.querySelector('main').scrollWidth,
      pictures:[...document.images].map(img=>img.naturalWidth),
      cards:[...document.querySelectorAll('main a')].map(a=>[a.pathname,Math.round(a.getBoundingClientRect().top)]),
    }));
    assert.equal(sizes.scrollWidth,width);
    assert.ok(sizes.pictures.length===4&&sizes.pictures.every(w=>w>0));
    assert.deepEqual(sizes.cards.map(([path])=>path),['/courtyard','/exchange-yard','/counterline','/autumn-court','/counterline/resonance','/counterline/resonance/timber','/counterline/resonance/autumn']);
    await shot(p,'home-'+width);
  }
  await button(p,/How to play/).click();
  await p.getByRole('dialog').waitFor();
  await shot(p,'instructions');
  await button(p,'Choose where to play').click();
  await p.getByRole('dialog').waitFor({state:'hidden'});
  const costs=await p.evaluate(()=>({canvases:document.querySelectorAll('canvas').length,contexts:window.openedAudio.length,localKeys:localStorage.length,sceneRequests:performance.getEntriesByType('resource').filter(e=>/havok|babylon|\.wasm|manners-game|webAudio/i.test(e.name)).length}));
  assert.deepEqual(costs,{canvases:0,contexts:0,localKeys:0,sceneRequests:0});
  note('Landing, keyboard-accessible help, six viewport widths',costs);
  await p.close();
}
async function courtyard(){
  const p=await makePage(850,610);
  const key='rail-golf-timber-courtyard-v01',route='rail-golf-delivery-routes-v2';
  await visit(p,'/');
  const seeded={[key]:'{"mill-delivery":{"attempts":5,"bestOutcome":"ace"}}',[route]:'{"direct":{"railIndex":1,"yaw":0,"elevation":23,"charge":0.6}}'};
  await p.evaluate(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,v);},seeded);
  await p.reload();
  await p.locator('a[href="/courtyard"]').click();
  await ready(p);
  assert.match(await p.locator('.manners-brief > strong').first().innerText(),/Switchback Gallery/i);
  for(const [k,v] of Object.entries(seeded))assert.equal(await get(p,k),v);
  await p.locator('a[href="/practice"]').click();
  await ready(p);
  await p.locator('a[href="/courtyard"]').click();
  await ready(p);
  assert.match(await p.locator('.manners-brief > strong').first().innerText(),/Switchback Gallery/i);
  for(const [k,v] of Object.entries(seeded))assert.equal(await get(p,k),v);
  note('Prior ace resumes Gallery through home, direct entry and Practice with unchanged saved bytes');
  await p.close();
  const fresh=await makePage(850,610);
  await visit(fresh,'/courtyard');await ready(fresh);
  assert.equal(await get(fresh,route),null);
  await button(fresh,'Aim right').click();
  await button(fresh,/HOLD TO CHARGE/i).press('Space',{delay:380});
  await result(fresh);
  const headline=await fresh.locator('#range-result-heading').innerText();
  await fresh.locator('.manners-result').evaluate(card=>Promise.all(card.getAnimations().map(a=>a.finished)));
  await shot(fresh,'courtyard-result');
  await button(fresh,/Adjust last line/i).click();await ready(fresh);
  assert.ok(JSON.parse(await get(fresh,key))['mill-delivery'].attempts>0);
  assert.ok(JSON.parse(await get(fresh,'rail-golf-shot-library-v1-yard')).holes['mill-delivery'].recent.length);
  await fresh.locator('a[href="/"]').first().click();
  await fresh.waitForURL(origin+'/');await button(fresh,/How to play/).waitFor();
  assert.equal(await fresh.locator('canvas').count(),0);
  note('Timber aim, timed charge, actual shot, result, adjust, saved history, return',{headline});
  await fresh.close();
}
async function yard(){
  const p=await makePage(844,390,true);
  await visit(p,'/');await p.locator('a[href="/exchange-yard"]').tap();await ready(p);
  const layout='playgrounds-exchange-yard-v4',key='rail-golf:playgrounds:'+layout,book='rail-golf-yard-notebook:'+layout;
  await shot(p,'exchange-ready');await button(p,/Fire · 80%/).tap();await result(p);
  await shot(p,'exchange-result');await button(p,'Keep this line').tap();
  const raw=await get(p,key),entry=JSON.parse(raw).entries[0],ticks=JSON.parse(await get(p,book)).noted;
  assert.ok(ticks.length>=2);assert.equal(entry.layout,layout);
  await p.locator('summary').filter({hasText:'Yard notebook'}).tap();await button(p,'Clear notebook').tap();
  await p.waitForTimeout(250);assert.equal(await get(p,book),null);
  await button(p,/Next shot/).tap();await ready(p);
  await button(p,'Aim right').tap();await button(p,'Recall last line').tap();
  assert.equal(Number(await p.getByLabel('Horizontal aim',{exact:true}).inputValue()),0);
  await p.getByLabel('Launch station').selectOption('freight');
  await p.locator('summary').filter({hasText:'Kept lines'}).tap();await button(p,'Restore line 1').tap();
  assert.equal(await p.getByLabel('Launch station').inputValue(),'forecourt');
  await p.locator('summary').filter({hasText:'About the yard'}).tap();
  await p.locator('a[href="/exchange-yard?layout=forms"]').tap();await ready(p);
  assert.equal(await p.getByText(/Yard notebook/).count(),0);
  assert.match(await p.locator('body').innerText(),/Kept lines · 0\/4/);
  await visit(p,'/exchange-yard');await ready(p);
  assert.equal(await get(p,key),raw);
  await p.locator('a[href="/"]').first().tap();await p.waitForURL(origin+'/');await button(p,/How to play/).waitFor();
  assert.equal(await p.locator('canvas').count(),0);
  note('Touch opening, Keep, Clear, Next, Recall, stations, restore, isolated canopy and return',{ticks,elapsed:entry.record.elapsed});
  await p.close();
  const blocked=await makePage();
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError');}}));
  await visit(blocked,'/exchange-yard');await ready(blocked);
  await blocked.getByText(/Notebook changes last only/).waitFor();
  await button(blocked,/Fire · 80%/).click();await result(blocked);
  await button(blocked,'Keep this line').click();
  await blocked.getByRole('alert').filter({hasText:/only for this visit/}).waitFor();
  note('Blocked localStorage still allows a yard shot and temporary Keep with a warning');await blocked.close();
}
try {
  for(const check of [landing,yard,courtyard,music,sample]) {
    if(process.env.ONLY && !process.env.ONLY.split(',').includes(check.name))continue;
    try{await check();}catch(e){
      report.errors.push([check.name,String(e).slice(0,800)]);
      const last=browser.contexts().at(-1)?.pages().at(-1);
      if(last){console.log((await last.locator('body').innerText()).slice(0,950));await shot(last,check.name+'-error');}
      throw e;
    }
  }
  assert.deepEqual(report.errors,[]);
} finally {
  writeFileSync(join(out,(process.env.ONLY||'complete')+'.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
async function music(){
  const p=await makePage(900,650);
  const studio='rail-golf:collection-studio:v1',key='rail-golf:phrase-collection:v1';
  await visit(p,'/');await p.locator('a[href="/counterline"]').click();
  await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>/^Fire ·/.test(b.textContent)&&!b.disabled));
  await shot(p,'counterline-ready');
  for (let i=1;i<=3;i++) {
    await button(p,/^Fire ·/).click();
    await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Collect phrase'&&!b.disabled)||/fell behind|interrupted/.test(document.body.innerText));
    if(await button(p,'Collect phrase').isEnabled())break;
    const reason=await p.evaluate(()=>document.body.innerText.split('\n').find(row=>/fell behind|interrupted/i.test(row)));
    note('Visible interruption, explicit retry',{i,reason});
    await button(p,'Retry / adjust').click();
  }
  assert.ok(await button(p,'Collect phrase').isEnabled());
  await button(p,'Collect phrase').click();
  await button(p,'Pin').click();
  const collection=JSON.parse(await get(p,key)),phrase=collection.phrases[0];
  assert.deepEqual(collection.pins,[phrase.id]);
  assert.ok(phrase.line.performance.impacts.length);
  await button(p,'Companion 1').click();
  assert.equal(await p.getByLabel('Companion 1',{exact:true}).inputValue(),phrase.id);
  await p.getByLabel('Phrase audition voice').selectOption('heartwood-marimba-dry-v1');
  await button(p,'Hear latest shot').click();
  await p.getByText(/Playing recorded phrase/).waitFor();
  await button(p,'Stop audition / shot').click();
  await p.getByText(/Playing recorded phrase/).waitFor({state:'hidden'});
  assert.deepEqual(JSON.parse(await get(p,key)),collection);
  note('Featured shot, pin, companion, Marimba audition and Stop kept the original capture',{instrument:phrase.line.worldSnapshot.world.id,impacts:phrase.line.performance.impacts.length});
  await p.getByRole('link',{name:/Arrange in studio/}).click();
  await button(p,'Place first phrase').click();
  await p.getByLabel('Voice for Part 1',{exact:true}).selectOption('heartwood-muted-bronze-dry-v1');
  await button(p,'Save composition').click();
  const before=JSON.parse(await get(p,studio));
  assert.equal(before.score.draft.sources[0].id,phrase.id);
  assert.equal(before.draftVoices[0].voiceId,'heartwood-muted-bronze-dry-v1');
  await p.getByRole('link',{name:'Watch film'}).click();
  const film=p.locator('#performance');
  await film.locator('canvas').waitFor();
  await film.getByRole('button',{name:'Play composition',exact:true}).click();
  await p.waitForFunction(()=>document.querySelector('#performance').innerText.includes('Playing'));
  await shot(p,'playing-film');
  await film.getByRole('button',{name:'Stop',exact:true}).click();
  assert.ok((await film.innerText()).includes('Stopped'));
  assert.doesNotMatch(await film.innerText(),/film is unavailable/i);
  const task=p.waitForEvent('download');await button(p,'Export whole workspace').click();
  const path=join(out,'workspace.json');await (await task).saveAs(path);
  const file=JSON.parse(readFileSync(path));
  assert.deepEqual(file.collection,collection);assert.deepEqual(file.studio,before);
  await p.close();
  const restored=await makePage(900,650);
  await visit(restored,'/counterline/studio');
  await button(restored,'Import JSON').waitFor();
  await restored.locator('input[type=file]').setInputFiles(path);
  await restored.waitForFunction(k=>localStorage.getItem(k)!==null,studio);
  assert.deepEqual(JSON.parse(await get(restored,studio)),before);
  assert.deepEqual(JSON.parse(await get(restored,key)),collection);
  await button(restored,/Restore setup/).first().click();
  await restored.waitForURL(origin+'/counterline');
  await restored.getByText(/original physical setup restored silently/i).first().waitFor();
  assert.equal(await restored.getByLabel('Musical world').inputValue(),phrase.line.worldSnapshot.world.id);
  assert.ok(await button(restored,'Collect phrase').isDisabled());
  await restored.locator('nav a[href="/"]').click();await restored.locator('a[href="/counterline"]').waitFor();
  note('Studio places the exact phrase, changes voice, plays and stops Film, restores full backup in a fresh browser and returns silently',{workspaceBytes:readFileSync(path).length});
  await restored.close();
}

async function sample(){
  // The same studio has a read-only diagnostic for the scheduler and source ledgers.
  const p=await makePage(1050,720);
  await visit(p,'/counterline/studio?qa=1');
  await button(p,'Open Bow and answer').click();
  const play=p.locator('[aria-label="Composition transport"]').getByRole('button',{name:/Play composition/});
  await play.click();
  await p.waitForFunction(()=>window.openedAudio.some(ctx=>ctx.state==='running'));
  await p.waitForTimeout(1600);
  await p.locator('[aria-label="Composition transport"]').getByRole('button',{name:/Stop/}).click();
  await p.waitForFunction(()=>window.openedAudio.every(ctx=>ctx.state==='closed'));
  await button(p,'Show playback clock / cleanup').click();
  const audit=JSON.parse(await p.locator('[data-intent-audit]').innerText());
  assert.equal(audit.active,false);
  assert.equal(audit.audit.late.length,0);
  assert.ok(audit.sources.some(track=>track.started>0));
  // The ledger retires natural endings before Stop releases the remaining nodes.
  assert.ok(audit.sources.every(track=>track.active===0&&track.cleaned+track.finished===track.started));
  const download=p.waitForEvent('download');
  await button(p,'Export WAV').click();
  const file=join(out,'sample.wav');
  await (await download).saveAs(file);
  const wav=readFileSync(file);
  assert.equal(wav.subarray(0,4).toString(),'RIFF');
  assert.equal(wav.subarray(8,12).toString(),'WAVE');
  assert.equal(wav.readUInt16LE(22),2);
  assert.equal(wav.readUInt16LE(34),16);
  assert.equal(wav.readUInt32LE(40),wav.length-44);
  const frames=(wav.length-44)/4, rate=wav.readUInt32LE(24);
  assert.ok(wav.subarray(44).some(byte=>byte!==0));
  assert.ok(Math.abs(frames/rate-audit.duration)<.001);
  const key='rail-golf:collection-studio:v1', raw=await get(p,key);
  assert.ok(raw);
  await p.reload();
  await button(p,'Import JSON').waitFor();
  assert.equal(await get(p,key),raw);
  await p.waitForFunction(()=>!document.querySelector('[aria-label="Composition transport"] button').disabled);
  assert.equal(await p.evaluate(()=>window.openedAudio.length),0);
  note('Direct studio, Bow and answer, Stop, closed contexts, stereo PCM16 WAV and silent reload',{
    rate,frames,bytes:wav.length,duration:audit.duration,tracks:audit.sources,
  });
  await p.close();
}
