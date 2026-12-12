// Browser verification using only public controls and a fresh preview origin.
// Recording the HUD text as it changes avoids relying on screenshot timing.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin=process.env.RAIL_URL||'http://localhost:3000';
const dir=process.env.REVIEW_DIR||join(tmpdir(),'line-arcade');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const report={origin,browser:browser.version(),scope:'Scripted Chromium, SwiftShader and emulated touch.',checks:[],errors:[]};
const page=await browser.newPage({viewport:{width:960,height:660},hasTouch:true});
page.setDefaultTimeout(180000);
page.on('pageerror',e=>report.errors.push(e.message));
page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))report.errors.push([r.status(),r.url()]);});
const key='rail-golf:line-display:v1';
const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
const note=(test,data={})=>{report.checks.push({test,...data});console.log(test,data);};
const summary=name=>page.locator('summary').filter({hasText:name});
const phase=state=>page.locator('main[data-phase="'+state+'"]').waitFor();
const shot=name=>page.screenshot({path:join(dir,name+'.png')});
const get=k=>page.evaluate(k=>localStorage.getItem(k),k);
async function visit(path){
  assert.equal((await page.goto(origin+path)).status(),200);
  await phase('ready');
}
async function choose(name){
  await button(name).tap({timeout:45000});
  assert.equal(await button(name).evaluate(el=>el===document.activeElement),false);
  assert.equal(await button(name).getAttribute('aria-pressed'),'true');
  await phase('ready');
}
async function checkWidths(yard){
  for(const [width,height] of [[320,568],[390,844],[640,360],[844,390],[1280,800]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(200);
    assert.equal(await page.locator('main').evaluate(el=>el.scrollWidth),width);
    await choose('Explore');await choose('Score');
    await shot(yard+'-'+width);
  }
  note(yard+' controls accessible at five widths');
}
async function scoreShot(name,fire,total,rule,caption){
  await page.evaluate(()=>{
    window.changes=[];
    const changes=new MutationObserver(()=>{
      const el=document.querySelector('[aria-label="Live line score"]');
      if(!el)return;
      const number=Number(el.querySelector('b').innerText);
      const label=el.querySelector('strong')?.innerText||'';
      if(window.changes.at(-1)?.number!==number)window.changes.push({number,label});
    });
    changes.observe(document.body,{subtree:true,childList:true,characterData:true});
  });
  await button(fire).tap();await phase('flight');
  await page.locator('[aria-label="Live line score"] strong').waitFor();
  await shot(name+'-flight');await phase('result');
  const changes=await page.evaluate(()=>window.changes);
  const final=page.getByLabel('Final line score');
  assert.equal(await final.getAttribute('data-rule'),rule);
  assert.equal(Number(await final.locator('b').innerText()),total);
  assert.equal(await final.locator('strong').innerText(),caption);
  assert.ok(changes.length>1);
  assert.ok(changes.some(row=>row.label===caption));
  assert.ok(changes.every((row,i)=>row.number<=(changes[i+1]?.number??total)));
  await shot(name+'-result');
  await summary('Line score').tap();
  assert.ok((await summary('Line score').evaluate(el=>el.parentElement.innerText)).includes(rule));
  await summary('Line score').tap();
  await button('Keep this line').tap();await button('Kept').waitFor();
  note(name+' actual shot, display, receipt and Keep',{changes,total,rule});
}
try{
  await visit('/exchange-yard');
  assert.equal(await get(key),null);
  assert.equal(await button('Explore').getAttribute('aria-pressed'),'true');
  if(process.env.LAYOUTS)await checkWidths('exchange');
  await page.setViewportSize({width:844,height:390});
  await button('Score').focus();
  await page.keyboard.press('Space');
  assert.equal(await button('Score').evaluate(el=>el===document.activeElement),true);
  assert.equal(await button('Score').getAttribute('aria-pressed'),'true');
  await choose('Explore');
  await button('Score').click();
  assert.equal(await button('Score').evaluate(el=>el===document.activeElement),false);
  assert.equal(await get(key),'score');
  note('Keyboard activation retains focus and pointer activation returns the keys to the yard');
  await scoreShot('exchange',/Fire · 80%/,475,'exchange-arcade-v1','Through the arch');
  await button(/Next shot/).tap();await phase('ready');
  await button(/Fire · 80%/).tap();await phase('flight');
  await button('Stop shot').tap();await phase('result');
  assert.equal(await page.getByLabel('Live line score').count(),0);
  assert.equal(await page.getByLabel('Final line score').count(),0);
  note('Interrupted line clears the display');
  await button(/Next shot/).tap();await phase('ready');
  await page.getByLabel('Elevation',{exact:true}).fill('10');
  await page.getByLabel('Set launch power').fill('50');
  await button(/Fire · 50%/).tap();await phase('result');
  assert.equal(await page.getByLabel('Final line score').locator('b').innerText(),'0');
  await button('Keep this line').tap();await button('Kept').waitFor();
  note('Kept a completed Exchange line worth zero points');
  await visit('/courtyard/free-play');
  assert.equal(await button('Score').getAttribute('aria-pressed'),'true');
  if(process.env.LAYOUTS)await checkWidths('timber');
  await page.setViewportSize({width:960,height:660});
  await button('Lumber Walk').click();
  await page.locator('button[aria-label="Lumber Walk"][data-active="true"]').waitFor();
  await summary('Shot tools').click();
  await page.getByLabel('Power control').selectOption('set');
  await page.getByLabel('Set launch power').evaluate(el=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'46');
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await summary('Shot tools').click();
  await scoreShot('timber',/FIRE AT 46/,1125,'placeholder-v5','Tread run');
  const before=await get('rail-golf:timber-keeps:v1');
  const receipt=JSON.parse(before).entries[0].line.lineReceipt;
  assert.equal(receipt.total,1125);
  assert.equal(receipt.ruleSet,'placeholder-v5');
  await chooseAfterResult();
  assert.equal(await get('rail-golf:timber-keeps:v1'),before);
  assert.equal(await get(key),'explore');
  for(const path of ['/courtyard','/exchange-yard?layout=forms']){
    await visit(path);assert.equal(await button('Score').count(),0);
  }
  await page.evaluate(k=>localStorage.setItem(k,'future-format'),key);
  await visit('/courtyard/free-play');
  assert.equal(await button('Explore').getAttribute('aria-pressed'),'true');
  await choose('Score');assert.equal(await get(key),'future-format');
  await page.getByText('Mode for this visit only').waitFor();
  note('Preference follows the player, leaves old receipts, challenges, canopy and unknown preference data alone');
  await page.evaluate(k=>{
    localStorage.removeItem(k);
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value) {
      if(key===k)throw new DOMException('No storage','QuotaExceededError');
      write.call(this,key,value);
    };
  },key);
  await choose('Explore');assert.equal(await get(key),null);
  await page.getByText('Mode for this visit only').waitFor();
  assert.equal(await get('rail-golf:timber-keeps:v1'),before);
  note('A preference write failure still changes display without affecting Keep');
  assert.deepEqual(report.errors,[]);
}catch(error){
  report.errors.push(String(error).slice(0,600));
  await shot('failed');
  throw error;
}finally{
  writeFileSync(join(dir,'visits.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
async function chooseAfterResult(){
  await button('Explore').tap();
  await phase('result');
  assert.equal(await page.getByLabel('Final line score').count(),0);
}
