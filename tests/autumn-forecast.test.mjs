import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureHarness,havok} from '../scripts/playgrounds/architecture-harness.mjs';
import {spatialLaunch} from '../lib/spatial-lab-session.js';
import {createForecast,fixedWind,drawWind} from '../lib/autumn-forecast.js';
import {AUTUMN_V3 as court} from '../lib/autumn-v3.js';
import {APRON_DIRECTIONS,APRON_PROFILE,GATE_LINE,WIND_STRENGTHS,windAtAim,readCourtLaunch,courtLink} from '../lib/autumn-wind.js';
import {solveAutumnJourney,verifyYardRecording} from '../lib/yard-recording.js';
import {journeyFrame,journeyPanel} from '../lib/journey-film.js';
import {createPlaygroundShelf,validPlaygroundEntry} from '../lib/playgrounds-shelf.js';

const profiles=Object.keys(WIND_STRENGTHS);
function forecastRig(){
  const storage=new Map(),host={sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  let state={layout:court.playground.layout},calls=0;
  const env={snapshot:()=>state,restore:value=>{assert.ok(court.playground.validateEnvironment(value));state=value}};
  const boot=linked=>createForecast(env,linked,host,()=>{calls++;return 0});
  return {env,boot,storage,count:()=>calls};
}
test('each shot changes both components and strength exactly once, never on an idle reset or reload',()=>{
  const {boot,env,count}=forecastRig();
  let f=boot();
  assert.equal(f.value.auto,true);
  assert.equal(f.value.profile,APRON_PROFILE);
  for(let i=0;i<12;i++){
    const a=f.value,n=count();
    assert.deepEqual(f.ready('retry'),a);
    assert.deepEqual(f.ready('reset'),a);
    f=boot();assert.deepEqual(f.value,a);assert.equal(count(),n);
    f.fired();
    assert.equal(count(),n);assert.deepEqual(f.value,a);
    assert.deepEqual(env.snapshot(),{layout:court.playground.layout,wind:a.wind,windProfile:a.profile});
    if(i%2)f=boot();else f.ready('retry');
    const b=f.value;
    assert.notEqual(b.wind,a.wind);assert.notEqual(b.profile,a.profile);
    for(const k of ['right','forward']){
      const v=windAtAim(b.wind,0,b.profile)[k];
      assert.notEqual(v,0);assert.notEqual(v,windAtAim(a.wind,0,a.profile)[k]);
    }
    assert.equal(count(),n+2);
  }
});
test('explicit, restored and calm launches stay pinned even after a previous automatic shot',()=>{
  const {boot,env,count,storage}=forecastRig();
  const f=boot();f.fired();
  const old=env.snapshot(),n=count();
  const g=boot({wind:'west',profile:profiles[2]});
  g.fired();assert.equal(g.ready('retry').wind,'west');
  assert.equal(g.value.profile,profiles[2]);assert.equal(g.value.auto,false);
  env.restore(old);assert.deepEqual(g.ready('recall'),fixedWind(old));
  g.apply(fixedWind({}));g.fired();g.ready('retry');
  assert.deepEqual(env.snapshot(),{layout:old.layout});
  assert.deepEqual(boot().value,fixedWind({}));assert.equal(count(),n);
  storage.set([...storage.keys()][0],'{"wind":"east","profile":"forged"}');
  assert.equal(boot().value.auto,true);
  const unavailable={get sessionStorage(){throw Error('Unavailable')}};
  const h=createForecast(env,null,unavailable);h.fired();h.ready('retry');
  assert.equal(h.value.auto,true);
});
test('view links carry a concrete forecast, mode and aim, and reject conflicting controls',()=>{
  for(const auto of [true,false])for(const profile of profiles){
    const url=courtLink('/autumn-court',GATE_LINE,'southeast',profile,auto);
    const link=readCourtLaunch(url.slice(url.indexOf('?')),court);
    assert.deepEqual(link.setup,GATE_LINE);
    const {boot,count}=forecastRig();
    assert.deepEqual(boot(link).value,{wind:'southeast',profile,auto});assert.equal(count(),0);
  }
  for(const suffix of ['profile=','profile=future','profile=gate-apron-v1&profile=gate-apron-v1','mode=bad','mode=auto&mode=auto'])
    assert.equal(readCourtLaunch('?wind=west&'+suffix,court),null);
  assert.equal(readCourtLaunch('?wind=still&mode=auto',court),null);
  const first=drawWind(undefined,()=>.99999);
  assert.equal(first.wind,'southwest');
  assert.equal(drawWind(first,()=>.99999).wind,'southeast');
});
test('all three strengths and six directions reproduce the full gate Journey and Film',async()=>{
  const ids=new Set();
  for(const profile of profiles)for(const wind of Object.keys(APRON_DIRECTIONS)){
    const take=await solveAutumnJourney(GATE_LINE,wind,havok,profile);
    const json=JSON.parse(JSON.stringify(take));
    const replay=await verifyYardRecording(json,havok);
    assert.deepEqual(replay,json);assert.deepEqual(replay.weather,{profile,preset:wind});
    assert.ok(!ids.has(replay.id));ids.add(replay.id);
    const panel=journeyPanel(replay);
    for(const p of replay.path){
      const c=journeyFrame(panel,p.t).centre;
      assert.deepEqual([c.x,c.y,c.z],[p.x,p.y,p.z]);
    }
  }
  const forged=structuredClone(await solveAutumnJourney(GATE_LINE,'east',havok));
  forged.weather.profile=profiles[2];forged.id=forged.id.replace(APRON_PROFILE,profiles[2]);
  await assert.rejects(verifyYardRecording(forged,havok));
});
test('shelf and Recall keep the force actually flown, never the next automatic draw',()=>{
  const rig=architectureHarness(court);
  try{
    const env=rig.world.environment,f=createForecast(env,null,null,()=>.99);
    const contract={...court.playground,station:court.station};
    const shelf=createPlaygroundShelf(contract);
    f.apply(drawWind(f.value,()=>.99));
    const start=f.value,flight=rig.shoot(GATE_LINE,{fullPath:true});f.fired();
    const path=[[0,...Object.values(spatialLaunch(court,GATE_LINE).muzzle)],...flight.path.filter((_,i,all)=>i%12===11||i===all.length-1).map(p=>p.slice(0,4))];
    const entry=JSON.parse(JSON.stringify(shelf.keep(flight.record,path,'unknown')));
    assert.ok(validPlaygroundEntry(entry,contract));
    assert.equal(entry.record.environment.windProfile,start.profile);
    rig.session.action('retry');f.ready('retry');assert.notEqual(f.value.wind,start.wind);
    const setup=rig.session.action('recall');f.ready('recall');
    assert.equal(f.value.auto,false);assert.equal(f.value.profile,start.profile);
    assert.deepEqual(rig.shoot(setup,{fullPath:true}),flight);
    entry.record.endEnvironment.windProfile=APRON_PROFILE;
    assert.ok(!validPlaygroundEntry(entry,contract));
  }finally{rig.dispose()}
});
