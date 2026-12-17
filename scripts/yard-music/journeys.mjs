// Full browser path through the published controls. Playwright + WebGL2 required.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {chromium}=createRequire(import.meta.url)('playwright');
const output=process.env.REVIEW_DIR??join(tmpdir(),'journey-review');
const origin=process.env.RAIL_URL??'http://localhost:3039';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY?{proxy:{server:process.env.REVIEW_PROXY}}:{}),
  args:process.env.ONLY_EDITOR?['--disable-gpu']:['--disable-gpu-compositing','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const p=await browser.newPage({viewport:{width:1330,height:925},hasTouch:true});
p.setDefaultTimeout(180000);
const errors=[];
p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
p.on('response',e=>{if(e.status()>=400)errors.push([e.status(),e.url()]);});
await p.addInitScript(()=>{
  window.ear={offline:0,sources:0,real:[],buffers:[]};
  window.OfflineAudioContext=class extends window.OfflineAudioContext{
    constructor(...args){
      super(...args);
      window.ear.offline++;
      for(const key of ['createBufferSource','createOscillator']){
        const make=this[key].bind(this);
        this[key]=(...args)=>{window.ear.sources++;return make(...args);};
      }
    }
  };
  window.AudioContext=class extends window.AudioContext{
    constructor(...args){
      super(...args);
      window.ear.real.push(this);
      const make=this.createBufferSource.bind(this);
      this.createBufferSource=(...args)=>{
        const s=make(...args),start=s.start.bind(s);
        s.start=(...args)=>{window.ear.buffers.push(s.buffer.duration);return start(...args);};
        return s;
      };
    }
  };
});
const audit=()=>p.evaluate(()=>({...window.ear,real:window.ear.real.map(ctx=>ctx.state)}));
const shot=name=>console.log(name)||p.screenshot({path:join(output,name+'.png')});
const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'});
const label=name=>p.getByLabel(name,{exact:true});
const phase=name=>p.locator('main[data-phase="'+name+'"]').waitFor({timeout:280000});
const saved=async name=>{
  const pending=p.waitForEvent('download');
  await btn(name).tap();
  return readFileSync(await (await pending).path());
};
const report={origin,chromium:browser.version(),errors};
try{
  if(!process.env.ONLY_YARD){
    await p.goto(origin+'/counterline/journeys');
    await btn('Play journey').waitFor();
    await shot('editor');
    console.log('editor',await p.locator('main').innerText());
    assert.equal(await p.locator('canvas').count(),3);
    assert.equal((await audit()).offline,0);
    await btn('Play journey').tap();
    await btn('Stop').waitFor();
    await p.waitForFunction(()=>Number(document.querySelector('[aria-label="Film position"]').value)>7.5);
    await shot('playing');
    await btn('Stop').tap();
    await p.waitForFunction(()=>window.ear.real.every(c=>c.state==='closed'));
    report.example=await audit();console.log('playback',report.example);
    assert.equal(report.example.sources,194);
    const wav=await saved('Export WAV');
    assert.equal((await audit()).offline,1);
    assert.equal(wav.readUInt16LE(22),2);
    const rate=wav.readUInt32LE(24),duration=(wav.length-44)/(rate*4);
    let peak=0;
    for(let i=44;i<wav.length;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)));
    report.wav={rate,duration,peak,bytes:wav.length};
    assert.ok(peak>0&&peak<32767&&duration>29.92&&duration<29.93);
    assert.equal(report.example.buffers[0],duration);
    writeFileSync(join(output,'journey.wav'),wav);
    await p.setViewportSize({width:390,height:844});await shot('phone');
    assert.equal(await p.evaluate(()=>document.querySelector('main').scrollWidth),390);
  }
  let file;
  if(!process.env.ONLY_EDITOR){
    await p.setViewportSize({width:390,height:844});
    await p.goto(origin+'/counterline/resonance');await phase('ready');await shot('yard-phone');
    const region=p.getByRole('region',{name:'Yard music'});
    if(!await region.isVisible())await p.locator('summary').filter({hasText:'Yard music'}).tap();
    await shot('yard-phone-open');
    // Tap at phone width where a synthesized click would fall on Retry.
    await p.locator('summary').filter({hasText:'Yard music'}).tap();
    await shot('yard');
    await btn(/Fire · 69%/).tap();await phase('flight');
    await region.getByRole('img').waitFor();await shot('flight');
    await phase('result');await shot('result');
    await p.setViewportSize({width:390,height:844});await shot('result-phone');
    await btn('Collect journey').tap();
    const link=p.getByRole('link',{name:/Arrange & watch/});
    await link.waitFor();await shot('collected');
    file=await saved('Download journey');
    await link.tap();await btn('Play journey').waitFor();await shot('arranged');
  }else{
    file=await saved('Download journey');
    await label('Journey file').setInputFiles({name:'journey.json',mimeType:'application/json',buffer:file});
    await btn('Remove').waitFor();
  }
  {
    const portable=JSON.parse(file);
    const record=portable.take??portable;
    report.capture={bytes:file.length,notes:record.strikes.length,centres:record.path.length,contacts:record.contacts.length};
    console.log('collected',report.capture);
    assert.equal(report.capture.notes,12);assert.equal(report.capture.centres,1639);
    const phrase=JSON.parse(readFileSync(new URL('../../public/play-compose/bow-and-answer.json',import.meta.url))).score.sources[2];
    phrase.name='From my collection';
    const collection=JSON.stringify({format:'rail-golf-phrase-collection',version:1,pins:[phrase.id],phrases:[phrase]});
    const save='rail-golf:phrase-collection:v1';
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[save,collection]);
    await p.reload();await btn('Play journey').waitFor();
    assert.equal(await label('Journey').inputValue(),record.id);
    await label('Reply 2 phrase').selectOption('local/'+phrase.id);
    await label('Reply 2 launch time').press('ArrowRight');
    await btn('Play journey').tap();await btn('Stop').waitFor();
    await shot('arranged-local');await btn('Stop').tap();
    report.reply=await audit();
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),save),collection);
    p.once('dialog',d=>d.accept());await btn('Remove').tap();await btn('Play journey').waitFor();
    await label('Journey file').setInputFiles({name:'journey.json',mimeType:'application/json',buffer:file});
    await btn('Remove').waitFor();
    assert.equal(await label('Journey').inputValue(),record.id);
    const downloaded=JSON.parse(await saved('Download journey'));
    assert.deepEqual(downloaded.take??downloaded,record);
    if(portable.voice)assert.equal(downloaded.voice,portable.voice);
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(report));
}finally{
  await shot('last').catch(()=>{});
  console.log((await p.locator('main').innerText({timeout:1000}).catch(()=>'' )).slice(0,700));
  writeFileSync(join(output,'journeys.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
