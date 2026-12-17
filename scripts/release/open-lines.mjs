// Scripted visits with the shipped controls. Requires Playwright and Chromium.
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin=process.env.RAIL_URL||'http://localhost:3000';
const dir=process.env.REVIEW_DIR||join(tmpdir(),'open-lines');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const report={origin,browser:browser.version(),scope:'Scripted WebGL, software rendering, emulated touch. No listening or physical device claim.',checks:[],errors:[]};
function note(check,detail={}){report.checks.push({check,...detail}); console.log(check,detail);}
const page=async(width,height,touch=false)=>{
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>report.errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))report.errors.push([r.status(),r.url()]);});
  return p;
};
const get=(p,key)=>p.evaluate(k=>localStorage.getItem(k),key);
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const summary=(p,name)=>p.locator('summary').filter({hasText:name});
const phase=(p,state)=>p.locator('main[data-phase="'+state+'"]').waitFor();
const capture=(p,key)=>p.screenshot({path:join(dir,key+'.png')});
// Count capped frame time like the game so a slow software GPU doesn't
// photograph the camera partway through a change of station.
const settled=p=>p.evaluate(()=>new Promise(done=>{
  let elapsed=0,previous=performance.now();
  function tick(now){
    elapsed+=Math.max(0,Math.min(40,now-previous)); previous=now;
    if(elapsed>=1050)done(true);else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}));
async function visit(p,path){
  const r=await p.goto(origin+path);
  assert.equal(r.status(),200);
  if(path!=='/')await phase(p,'ready');
}
async function cancelled(p) {
  await p.locator('body').press('Escape');
  await p.evaluate(()=>document.activeElement.blur());
  await p.keyboard.down('Space');await phase(p,'charging');
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await p.keyboard.up('Space');await phase(p,'ready');
}
async function setPower(p,percent){
  const tools=summary(p,/Shot tools/);
  await tools.click();
  await p.getByLabel('Power control').selectOption('set');
  const slider=p.getByLabel('Set launch power');
  await slider.evaluate((el,n)=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(n));
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  },percent);
  await tools.click();
  await button(p,new RegExp('FIRE AT '+percent)).waitFor();
}
const keepKey='rail-golf:timber-keeps:v1',notesKey='rail-golf-yard-notebook:timber-free-v1';
async function timber(){
  const p=await page(960,660);
  const old={'rail-golf-timber-courtyard-v01':'{"mill-delivery":{"attempts":2,"bestOutcome":"miss"}}',
    'rail-golf-delivery-routes-v2':'{"direct":{"railIndex":1,"yaw":0,"elevation":23,"charge":0.6}}',
    'rail-golf-shot-library-v1-yard':'{"version":1,"holes":{}}',
    'rail-golf-line-lab-v1':'{"old":"untouched"}'};
  await visit(p,'/');
  await p.evaluate(data=>{for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);},old);
  await visit(p,'/courtyard');
  assert.ok(await button(p,/Switchback Gallery, LOCKED/i).isDisabled());
  await settled(p);await capture(p,'challenge-entry');
  await p.getByRole('link',{name:'Free Play'}).click();
  await phase(p,'ready');
  await p.waitForURL(origin+'/courtyard/free-play');
  await cancelled(p);
  await summary(p,'Yard notebook').press('Space');
  await button(p,'Clear notebook').waitFor();await phase(p,'ready');
  await summary(p,'Yard notebook').click();
  await button(p,'Lumber Walk').click();
  await p.locator('button[aria-label="Lumber Walk"][data-active="true"]').waitFor();
  await button(p,/Survey yard/i).click();
  await settled(p);
  await capture(p,'lumber-survey');
  await button(p,/Back to aim/i).click();
  await setPower(p,46);
  await button(p,/FIRE AT/).click();await phase(p,'result');
  await settled(p);
  await capture(p,'timber-line');
  assert.ok((await p.locator('[role=dialog]').innerText()).includes('Tread run'));
  const score=summary(p,'Line score');
  assert.equal(await score.evaluate(s=>s.parentElement.open),false);
  await score.click();await capture(p,'timber-evaluation');await score.click();
  await button(p,'Keep this line').click();
  await button(p,'Kept').waitFor();
  const entry=JSON.parse(await get(p,keepKey)).entries[0];
  assert.equal(entry.line.charge,.46);
  assert.ok(entry.line.lineReceipt.claimIds.includes('treads'));
  assert.equal(entry.line.lineReceipt.ending,'ground-contact');
  await button(p,/Next shot/i).click();await phase(p,'ready');
  await button(p,'Aim right').click();
  await button(p,'Recall last line').click();
  await phase(p,'ready');
  await p.getByText('Aim and power restored.').waitFor();
  await summary(p,/Shot tools/).click();
  await p.getByLabel(/Compare three trails/).check();
  await summary(p,/Shot tools/).click();
  await button(p,'Yard Gate').click();
  await setPower(p,93);
  await button(p,/FIRE AT/).click();await phase(p,'result');
  await button(p,'Keep this line').click();
  await button(p,'Kept').waitFor();
  const entries=JSON.parse(await get(p,keepKey)).entries;
  assert.equal(entries.length,2);assert.equal(entries[1].line.lineReceipt.total,0);
  await p.reload();await phase(p,'ready');
  await summary(p,'Kept lines').click();
  await button(p,'Restore line 1').click();await phase(p,'ready');
  await button(p,/FIRE AT 46/).waitFor();
  assert.equal(await button(p,'Lumber Walk').getAttribute('data-active'),'true');
  await settled(p);
  await capture(p,'restored');
  await p.getByRole('link',{name:'Challenges'}).click();await phase(p,'ready');
  assert.ok(await button(p,/Lumber Cascade, LOCKED/i).isDisabled());
  for(const [k,v] of Object.entries(old))assert.equal(await get(p,k),v);
  note('Uncleared Timber, blur cancellation, keyboard notebook, both stations, survey, optional score, compare, zero-point Keep, exact reload, challenge keys unchanged',{notes:JSON.parse(await get(p,notesKey)).noted,receipt:entry.line.lineReceipt});
  const ace='{"mill-delivery":{"attempts":5,"bestOutcome":"ace"}}';
  const key='rail-golf-timber-courtyard-v01';
  await p.evaluate(([key,v])=>localStorage.setItem(key,v),[key,ace]);
  await visit(p,'/courtyard/free-play');
  await p.getByRole('link',{name:'Challenges'}).click();await phase(p,'ready');
  await p.waitForURL(origin+'/courtyard');
  assert.match(await p.locator('.manners-brief > strong').first().innerText(),/Switchback Gallery/i);
  assert.equal(await get(p,key),ace);
  note('Returning Delivery ace resumes Switchback Gallery unchanged after Free Play');
  await p.close();
}

async function touch(){
  const p=await page(390,844,true);
  await visit(p,'/courtyard');
  await p.getByRole('link',{name:'Free Play'}).tap();await p.waitForURL(origin+'/courtyard/free-play');await phase(p,'ready');
  await settled(p);
  await capture(p,'phone');
  await button(p,'Lumber Walk').tap();
  await p.setViewportSize({width:844,height:390});
  await button(p,'Yard Gate').tap();
  await settled(p);
  await capture(p,'landscape');
  const toggle=p.getByRole('switch',{name:'Enable range audio'}).filter({visible:true}).first();
  await toggle.tap();assert.equal(await toggle.getAttribute('aria-checked'),'false');
  await button(p,/HOLD TO CHARGE/).tap();await phase(p,'result');
  await button(p,/Next shot/i).tap();await phase(p,'ready');
  await button(p,/HOLD TO CHARGE/).waitFor();
  await button(p,'Recall last line').tap();await phase(p,'ready');
  await capture(p,'landscape-recall');
  await button(p,/FIRE AT/).waitFor();
  assert.equal(await get(p,keepKey),null);
  await p.getByRole('link',{name:'Rail Golf',exact:true}).tap();await p.waitForURL(origin+'/');
  note('Touch Free Play, both orientations, station switch, mute, ordinary timed retry and home');
  await p.close();
}

async function recovery(){
  const p=await page(360,740,true);
  const future='{"version":200,"entries":[{"id":"future"}]}';
  await visit(p,'/');
  await p.evaluate(([key,book,value])=>{
    localStorage.setItem(key,value);
    localStorage.setItem(book,'broken');
  },[keepKey,notesKey,future]);
  await visit(p,'/courtyard/free-play');
  await p.getByText('Notes for this visit only').waitFor();
  await p.getByText('Lines for this visit only').waitFor();
  const sound=p.getByRole('switch',{name:'Enable range audio'}).filter({visible:true}).first();
  for(const [width,height] of [[360,740],[320,568],[844,390],[360,740]]){
    await p.setViewportSize({width,height});
    // Real tap hit tests. Both warnings must fit clear of the sound control.
    await sound.tap({timeout:8000});
  }
  assert.equal(await sound.getAttribute('aria-checked'),'true');
  await capture(p,'recovery');
  await button(p,/HOLD TO CHARGE/).tap();await phase(p,'result');
  await button(p,'Keep this line').tap();await button(p,'Kept').waitFor();
  await p.getByRole('dialog').getByText(/Kept lines could not be read/).waitFor();
  await button(p,/Next shot/).tap();await phase(p,'ready');
  await summary(p,'Kept lines').tap();
  await p.getByText(/Kept lines could not be read/).waitFor();
  const download=p.waitForEvent('download');
  await button(p,'Download').tap();
  const entry=JSON.parse(readFileSync(await (await download).path(),'utf8'));
  assert.equal(entry.line.stationId,'gate');
  await button(p,'Restore line 1').tap();await phase(p,'ready');
  await button(p,/FIRE AT/).waitFor();await sound.tap({timeout:8000});
  assert.equal(await sound.getAttribute('aria-checked'),'false');
  assert.equal(await get(p,keepKey),future);assert.equal(await get(p,notesKey),'broken');
  note('Unknown shelf and corrupt notebook preserved. Touch sound remains reachable. Temporary Keep, download and silent restore succeed.');
  await p.close();
}

async function exchange(){
  const p=await page(844,390,true);
  const layout='playgrounds-exchange-yard-v4',key='rail-golf-yard-notebook:'+layout;
  await visit(p,'/');
  await p.evaluate(([k,layout])=>localStorage.setItem(k,JSON.stringify({layout,noted:['roof-to-roof']})),[key,layout]);
  await visit(p,'/exchange-yard');
  await cancelled(p);
  await button(p,'Sound on').tap();await button(p,'Sound off').tap();
  await button(p,/Fire · 80%/).tap();await phase(p,'result');
  await capture(p,'exchange-line');
  await p.getByText(/This line.*Through the arch/).waitFor();
  await button(p,'Keep this line').tap();
  const raw=await get(p,'rail-golf:playgrounds:'+layout);
  const kept=JSON.parse(raw).entries[0];
  assert.ok(kept.record.evidence.some(e=>e.kind==='clear-span'));
  assert.deepEqual(JSON.parse(await get(p,key)).noted,['roof-to-roof','ramp-first','ring-the-wall']);
  assert.deepEqual(JSON.parse(await get(p,key+'-open')).noted,['through-the-arch']);
  await summary(p,'Line score').tap();
  const breakdown=await summary(p,'Line score').evaluate(e=>e.parentElement.innerText);
  assert.match(breakdown,/Variety/);
  await button(p,/Next shot/).tap();await phase(p,'ready');
  await p.getByLabel('Launch station').selectOption('freight');
  await summary(p,'Kept lines').tap();
  await button(p,'Restore line 1').tap();
  assert.equal(await p.getByLabel('Launch station').inputValue(),'forecourt');
  await p.reload();await phase(p,'ready');
  await summary(p,'Yard notebook · 4/9').tap();await capture(p,'exchange-notebook');
  await button(p,'Clear notebook').tap();
  assert.equal(await get(p,key),null);
  assert.equal(await get(p,key+'-open'),null);
  assert.equal(await get(p,'rail-golf:playgrounds:'+layout),raw);
  await visit(p,'/exchange-yard?layout=forms');
  assert.equal(await summary(p,'Yard notebook').count(),0);
  note('Touch Exchange, blur cancellation, sound toggle, old notebook credit, clean passage, optional score, Freight, recall, reload, clear, canopy isolation',{breakdown});
  await p.close();
}
try{
  for(const check of [timber,touch,exchange,recovery]){
    if(process.env.ONLY&&!process.env.ONLY.split(',').includes(check.name))continue;
    try{await check();}catch(e){
      const p=browser.contexts().at(-1)?.pages().at(-1);
      report.errors.push([check.name,String(e).slice(0,500)]);
      if(p){console.log((await p.locator('body').innerText()).slice(0,950));await capture(p,'failed-'+check.name);}
      throw e;
    }
  }
  assert.deepEqual(report.errors,[]);
} finally{
  writeFileSync(join(dir,(process.env.ONLY||'visits')+'.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
