// RAIL_URL=http://localhost:3039 CHROMIUM_PATH=/path/to/chromium node scripts/yard-music/film-export.mjs
// Disposable profiles, bundled examples only. Leave the files for decoding.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.REVIEW_DIR??join(tmpdir(),'journey-movies');
mkdirSync(dir,{recursive:true});
const base=process.env.RAIL_URL??'http://localhost:3039';
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:['--disable-gpu']
});
const errors=[];
let p;
const field=name=>p.getByLabel(name,{exact:true});
const action=name=>p.getByRole('button',{name,exact:true});
async function profile(width,height){
  p=await browser.newPage({viewport:{width,height},hasTouch:true});
  p.setDefaultTimeout(120000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/counterline/journeys?world=timber');
  await action('Play journey').waitFor();
}
async function download(button,title){
  const wait=p.waitForEvent('download');
  await action(button).click();
  const file=await wait;
  const dest=join(dir,title+'.'+file.suggestedFilename().split('.').pop());
  await file.saveAs(dest);
  assert.ok(statSync(dest).size>1024);
  return dest;
}
const importTake=async (label,file)=>field(label).setInputFiles(file);
try{
  await profile(1366,900);
  const lead=await download('Download journey','timber');
  await field('Journey').selectOption('example-autumn');
  await p.getByRole('group',{name:/Autumn Court · lead/}).waitFor();
  const answer=await download('Download journey','autumn');
  await importTake('Journey file',lead);
  await p.getByRole('group',{name:/Timber Courtyard · lead/}).waitFor();
  assert.equal(await field('Reply 1 phrase').inputValue(),'');
  await field('Arrangement name').fill('Two courts');
  await importTake('Reply 1 journey file',answer);
  await field('Reply 1 voice').waitFor();
  const options=await field('Reply 2 phrase').locator('optgroup[label="Your journeys"] option').all();
  assert.equal(options.length,2);
  const pick=field('Reply 2 phrase').locator('optgroup[label="Your journeys"] option').filter({hasText:'Timber'});
  await field('Reply 2 phrase').selectOption(await pick.getAttribute('value'));
  await field('Reply 2 voice').waitFor();
  assert.equal(await field('Arrangement name').inputValue(),'Two courts');
  await action('Save arrangement').click();
  await p.getByText('Arrangement saved in this browser.').waitFor();
  const file=await download('Download arrangement','ensemble');
  const data=JSON.parse(readFileSync(file));
  assert.equal(data.version,2);
  assert.equal(data.slots[0].yard.world,'autumn');
  assert.equal(data.slots[1].yard.world,'timber');
  await p.close();
  await profile(390,844);
  await importTake('Journey file',file);
  await p.getByText('Imported and ready to play.').waitFor();
  assert.deepEqual(JSON.parse(readFileSync(await download('Download arrangement','copy'))),data);
  assert.equal(await p.evaluate(()=>document.querySelector('main').scrollWidth),390);
  const downloads=[];
  p.on('download',d=>downloads.push(d.suggestedFilename()));
  await action('Export Film').click();
  await p.getByText(/Making Film/).waitFor();
  await action('Cancel').click();
  await p.getByText('Stopped.').waitFor();
  assert.equal(downloads.length,0);
  const wav=await download('Export WAV','trio');
  const movie=await download('Export Film','trio');
  assert.match(movie,/\.(webm|mp4)$/);
  assert.equal(downloads.length,2);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({url:base,version:browser.version(),movie,wav,errors}));
}finally{await browser.close();}
