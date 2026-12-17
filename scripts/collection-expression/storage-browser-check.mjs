import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createChamberPhrase} from '../../lib/chamber-model.js';
import {emptyCollection,collectionSize} from '../../lib/phrase-collection.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=process.env.RAIL_URL||'http://127.0.0.1:3000',out='docs/experiments/collection-expression';
const fixture=JSON.parse(fs.readFileSync('public/play-compose/bow-and-answer.json')).score.sources[0];
const value={...emptyCollection(),phrases:Array.from({length:64},(_,i)=>createChamberPhrase({...fixture.line,id:`capacity-fixture-${i}`},fixture.acoustics,`Capacity fixture ${i+1}`)),pins:[]};value.pins=[value.phrases[63].id];
fs.writeFileSync('/tmp/rail-capacity.json',JSON.stringify(value));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const evidence={fixture:'Synthetic capacity identities around one genuine immutable capture; not 64 independently discovered physical performances.',sizes:collectionSize(value),steps:[]};
try{
 const context=await browser.newContext({viewport:{width:900,height:650},acceptDownloads:true}),page=await context.newPage();
 for(let i=0;i<30;i++){try{await page.goto(base+'/lab/collection-expression');break;}catch(e){if(i===29)throw e;await new Promise(r=>setTimeout(r,500));}}
 await page.getByRole('button',{name:'Import JSON',exact:true}).waitFor();await page.locator('input[type=file]').setInputFiles('/tmp/rail-capacity.json');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rail-golf:phrase-collection:v1')||'null')?.phrases.length===64);
 await page.getByLabel(/^Physical phrase/).selectOption(value.phrases[63].id);await page.getByRole('button',{name:'Place phrase',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rail-golf:collection-studio:v1')||'null')?.score.draft.clips.length===1);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rail-golf:collection-studio:v1')).score.draft.sources[0].name),'Capacity fixture 64');evidence.steps.push('Standalone 64-phrase collection imported through actual file input; phrase 64 placed in the studio.');
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Export whole workspace',exact:true}).click();const download=await downloadPromise;await download.saveAs('/tmp/rail-capacity-workspace.json');assert.deepEqual(JSON.parse(fs.readFileSync('/tmp/rail-capacity-workspace.json')).collection,value);evidence.steps.push('Whole workspace exports all 64 entries and pins exactly.');
 await page.goto(base+'/lab/collection-expression/discover');await page.getByRole('button',{name:'Unpin',exact:true}).waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Fire solo'&&!b.disabled));await page.getByLabel('Search collection').fill('Capacity fixture 64');await page.waitForFunction(()=>[...document.querySelectorAll('button')].filter(b=>b.textContent==='Hear phrase').length===1);assert.equal(await page.getByRole('button',{name:'Hear phrase',exact:true}).count(),1);await page.getByRole('button',{name:'Companion 2',exact:true}).click();assert.equal(await page.getByLabel('Companion 2',{exact:true}).inputValue(),value.phrases[63].id);evidence.steps.push('Phrase 64 searched and selected directly as live companion 2.');
 // Delay file decoding while the owner edits a pin. Import must merge against
 // current memory, not the earlier render captured by the file input handler.
 await page.getByText('Backup, restore & earlier material',{exact:true}).click();await page.evaluate(()=>{const original=File.prototype.text;File.prototype.text=async function(){const text=await original.call(this);await new Promise(r=>setTimeout(r,800));return text;};});
 fs.writeFileSync('/tmp/rail-empty-collection.json',JSON.stringify(emptyCollection()));await page.locator('input[type=file]').first().setInputFiles('/tmp/rail-empty-collection.json');await page.getByRole('button',{name:'Unpin',exact:true}).click();await page.waitForTimeout(1500);assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('rail-golf:phrase-collection:v1')).pins),[]);evidence.steps.push('Delayed file import preserves a pin edit made while decoding.');
 await context.close();
 const quotaContext=await browser.newContext(),quotaPage=await quotaContext.newPage();await quotaPage.goto(base+'/lab/collection-expression');
 evidence.actualBrowserQuota=await quotaPage.evaluate(()=>{let last=0,error='';try{for(let n=65536;n<=12*1024*1024;n+=65536){localStorage.setItem('quota-probe','x'.repeat(n));last=n;}}catch(e){error=e.name;}const stillPresent=localStorage.getItem('quota-probe')?.length;localStorage.removeItem('quota-probe');return {lastSuccessfulASCIICharacters:last,stillPresentAfterFailure:stillPresent,failure:error,note:'Isolated throwaway origin storage, 64 Ki-character increments; not a cross-browser guarantee.'};});assert.equal(evidence.actualBrowserQuota.failure,'QuotaExceededError');assert.equal(evidence.actualBrowserQuota.lastSuccessfulASCIICharacters,evidence.actualBrowserQuota.stillPresentAfterFailure);await quotaContext.close();
 evidence.completed=true;
}finally{fs.writeFileSync(`${out}/storage-browser-evidence.json`,JSON.stringify(evidence,null,2)+'\n');await browser.close();}
