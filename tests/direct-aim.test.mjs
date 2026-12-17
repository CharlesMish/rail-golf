import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DIRECT_DETENTS,directDragSetup,directNudge,directReleaseCharge,directKeyAction,directKeyIgnored,installDirectAim} from '../lib/direct-aim.js';
import {rangeDrag} from '../lib/mechanism-range-controls.js';
import {chargeFromHold} from '../lib/rail-golf-v02.js';
import {instrumentWorld,validateInstrument} from '../lib/instrument-foundry.js';
import {counterlineControls} from '../lib/counterline-worlds.js';

const load=async path=>instrumentWorld(validateInstrument(JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'))));
const rain=await load('../worlds/instruments/studies/rain-step-v1/instrument.json');
const onDetent=(value,step)=>Math.abs(value/step-Math.round(value/step))<1e-9;
const detents=setup=>Object.entries(DIRECT_DETENTS).every(([key,step])=>onDetent(setup[key],step));

test('drag uses the incumbent range sensitivity and lands on ordinary detents',()=>{
 const anchor={...rain.opening};
 for(const [dx,dy,type] of [[13,-7,'mouse'],[40,25,'touch'],[-3,1,'mouse'],[0,0,'mouse']]){
  const next=directDragSetup(rain.world,anchor,dx,dy,type),raw=rangeDrag(anchor,dx,dy,type);
  assert.equal(detents(next),true);
  assert.ok(Math.abs(next.yaw-raw.yaw)<=.25+1e-9,'yaw follows the shared drag mapping');
  assert.ok(Math.abs(next.elevation-raw.elevation)<=.25+1e-9,'elevation follows the shared drag mapping');
  assert.equal(next.charge,anchor.charge);assert.equal(next.originX,anchor.originX);
 }
 // A drag is measured from its anchor, so slow movement is not lost to rounding.
 let setup=anchor;for(let i=1;i<=20;i++)setup=directDragSetup(rain.world,anchor,i,0,'mouse');
 assert.equal(setup.yaw,anchor.yaw+1.5);
 const far=directDragSetup(rain.world,anchor,1e5,-1e5,'mouse');
 const limits=counterlineControls(rain.world);
 assert.equal(far.yaw,limits.yaw[1]);assert.equal(far.elevation,limits.elevation[1]);
});

test('key nudges move one detent, Shift five, and stay inside the controls',()=>{
 const s=rain.opening;
 assert.equal(directNudge(rain.world,s,'yaw',1).yaw,s.yaw+.5);
 assert.equal(directNudge(rain.world,s,'elevation',-5).elevation,s.elevation-2.5);
 assert.equal(directNudge(rain.world,s,'originX',-1).originX,s.originX-.5);
 assert.equal(directNudge(rain.world,s,'charge',1).charge,.36);
 assert.equal(directNudge(rain.world,{...s,charge:1},'charge',5).charge,1);
 assert.throws(()=>directNudge(rain.world,s,'railIndex',1),/Unknown/);
 assert.deepEqual(directKeyAction('ArrowLeft'),{kind:'nudge',control:'yaw',steps:-1});
 assert.deepEqual(directKeyAction('KeyW',{shift:true}),{kind:'nudge',control:'elevation',steps:5});
 assert.deepEqual(directKeyAction('Equal'),{kind:'nudge',control:'charge',steps:1});
 assert.deepEqual(directKeyAction('Space'),{kind:'charge'});
 assert.equal(directKeyAction('Space',{repeat:true}),null,'a held key does not restart the charge');
 assert.deepEqual(directKeyAction('ArrowUp',{repeat:true}),{kind:'nudge',control:'elevation',steps:1},'held arrows keep nudging');
 assert.equal(directKeyAction('KeyZ'),null);
});

test('release power: set mode is exact, timed mode is the incumbent hold curve on a 1 % detent',()=>{
 assert.equal(directReleaseCharge(rain.world,'set',.37,2900),.37);
 for(const ms of [0,140,800,1999,2600,3000,9000]){
  const level=directReleaseCharge(rain.world,'hold',.37,ms);
  assert.equal(onDetent(level,.01),true);
  assert.ok(Math.abs(level-chargeFromHold(ms))<=.005+1e-9);
 }
 const windowed={...rain.world,rules:{...rain.world.rules,aimWindow:{yawMin:-10,yawMax:10,elevationMin:20,elevationMax:60,chargeMin:.3,chargeMax:.6}}};
 assert.equal(directReleaseCharge(windowed,'hold',.4,0),.3);
 assert.equal(directReleaseCharge(windowed,'hold',.4,3000),.6);
});

test('keys that belong to a form control or button are left alone',()=>{
 const owner=tag=>({closest:query=>query.split(',').some(part=>part===tag||(part.startsWith('[')&&tag===part))?{}:null});
 assert.equal(directKeyIgnored({code:'Space',target:owner('input')}),true);
 assert.equal(directKeyIgnored({code:'ArrowLeft',target:owner('select')}),true);
 assert.equal(directKeyIgnored({code:'Space',target:owner('button')}),true);
 assert.equal(directKeyIgnored({code:'KeyV',target:owner('button')}),false);
 assert.equal(directKeyIgnored({code:'Space',target:owner('canvas')}),false);
 assert.equal(directKeyIgnored({code:'Space',ctrlKey:true,target:null}),true);
});

function rig({phase='ready',mode='set'}={}){
 const canvas=new EventTarget(),win=new EventTarget(),doc=new EventTarget();
 let clock=0,captured=new Set();
 canvas.setPointerCapture=id=>captured.add(id);canvas.hasPointerCapture=id=>captured.has(id);canvas.releasePointerCapture=id=>captured.delete(id);canvas.focus=()=>{};
 doc.hidden=false;
 const state={setup:{...rain.opening},phase,mode,fired:[],charges:[],notices:[],views:0,retries:0,stops:0};
 const io={world:()=>rain.world,setup:()=>state.setup,canAim:()=>['ready','result'].includes(state.phase),canFire:()=>['ready','result'].includes(state.phase),
  apply:s=>{state.setup=s;},fire:level=>{state.fired.push(level);state.phase='starting';},onCharge:c=>state.charges.push(c),mode:()=>state.mode,
  toggleMode:()=>{state.mode=state.mode==='set'?'hold':'set';},view:()=>state.views++,retry:()=>state.retries++,stop:()=>state.stops++,notice:t=>state.notices.push(t)};
 const control=installDirectAim(canvas,io,{now:()=>clock,frame:()=>0,cancelFrame:()=>{},win,doc});
 const fire=(target,type,props={})=>{const e=new Event(type,{cancelable:true});Object.assign(e,props);target.dispatchEvent(e);return e;};
 return {canvas,win,doc,state,control,fire,advance:ms=>{clock+=ms;},captured};
}

test('Space hold and release fires once; set mode uses the set power',()=>{
 const r=rig();
 const down=r.fire(r.win,'keydown',{code:'Space',repeat:false});
 assert.equal(down.defaultPrevented,true,'Space does not scroll the page');
 r.fire(r.win,'keydown',{code:'Space',repeat:true});
 r.advance(1200);
 assert.equal(r.state.fired.length,0,'nothing fires while held');
 r.fire(r.win,'keyup',{code:'Space'});
 assert.deepEqual(r.state.fired,[rain.opening.charge]);
 r.fire(r.win,'keyup',{code:'Space'});
 assert.equal(r.state.fired.length,1,'a second keyup cannot fire again');
 r.fire(r.win,'keydown',{code:'Space',repeat:false});
 assert.equal(r.control.charging(),null,'no charge can begin while a shot is starting');
});

test('timed charge follows the hold length; Escape, blur and hidden pages cancel without firing',()=>{
 const r=rig({mode:'hold'});
 r.fire(r.win,'keydown',{code:'Space',repeat:false});r.advance(2000);r.fire(r.win,'keyup',{code:'Space'});
 assert.deepEqual(r.state.fired,[directReleaseCharge(rain.world,'hold',0,2000)]);
 for(const cancel of [x=>x.fire(x.win,'keydown',{code:'Escape',repeat:false}),x=>x.fire(x.win,'blur'),x=>{x.doc.hidden=true;x.fire(x.doc,'visibilitychange');}]){
  const q=rig({mode:'hold'});
  q.fire(q.win,'keydown',{code:'Space',repeat:false});q.advance(900);
  cancel(q);
  assert.equal(q.control.charging(),null);
  q.fire(q.win,'keyup',{code:'Space'});
  assert.equal(q.state.fired.length,0,'a cancelled hold never fires on the later keyup');
  assert.equal(q.state.charges.at(-1),null);
  assert.ok(q.state.notices.some(text=>/nothing was fired/i.test(text)));
 }
 const idle=rig();idle.fire(idle.win,'keydown',{code:'Escape',repeat:false});
 assert.equal(idle.state.stops,1,'with nothing held, Escape keeps its Stop meaning');
});

test('a shot is refused at release if the page has left a firing phase',()=>{
 const r=rig();
 r.fire(r.win,'keydown',{code:'Space',repeat:false});
 r.state.phase='flight';
 r.fire(r.win,'keyup',{code:'Space'});
 assert.equal(r.state.fired.length,0);
});

test('pointer drag aims from its anchor; cancel, other buttons and busy phases do nothing',()=>{
 const r=rig(),start=r.state.setup;
 r.fire(r.canvas,'pointerdown',{pointerId:7,pointerType:'mouse',button:0,clientX:100,clientY:100});
 r.fire(r.canvas,'pointermove',{pointerId:7,clientX:140,clientY:80});
 const moved=r.state.setup;
 assert.deepEqual(moved,directDragSetup(rain.world,start,40,-20,'mouse'));
 r.fire(r.canvas,'pointermove',{pointerId:9,clientX:400,clientY:400});
 assert.deepEqual(r.state.setup,moved,'another pointer cannot steer this drag');
 r.fire(r.canvas,'pointercancel',{pointerId:7});
 assert.equal(r.control.dragging(),false);assert.equal(r.captured.size,0);
 r.fire(r.canvas,'pointermove',{pointerId:7,clientX:500,clientY:500});
 assert.deepEqual(r.state.setup,moved,'a cancelled drag stops changing the aim');
 r.fire(r.canvas,'pointerdown',{pointerId:8,pointerType:'mouse',button:2,clientX:0,clientY:0});
 assert.equal(r.control.dragging(),false,'right button does not aim');
 r.state.phase='flight';
 r.fire(r.canvas,'pointerdown',{pointerId:3,pointerType:'touch',button:0,clientX:0,clientY:0});
 assert.equal(r.control.dragging(),false,'no aiming during flight');
 assert.equal(r.state.fired.length,0,'aiming never fires');
});

test('arrow keys aim, V and R reach the page, T toggles power mode only when nothing is held, dispose detaches',()=>{
 const r=rig(),before=r.state.setup;
 r.fire(r.win,'keydown',{code:'ArrowRight',repeat:false});
 assert.equal(r.state.setup.yaw,before.yaw+.5);
 r.fire(r.win,'keydown',{code:'KeyQ',repeat:false,shiftKey:true});
 assert.equal(r.state.setup.originX,before.originX-2.5);
 r.fire(r.win,'keydown',{code:'KeyV',repeat:false});r.fire(r.win,'keydown',{code:'KeyR',repeat:false});
 assert.equal(r.state.views,1);assert.equal(r.state.retries,1);
 r.fire(r.win,'keydown',{code:'KeyT',repeat:false});assert.equal(r.state.mode,'hold');
 r.fire(r.win,'keydown',{code:'Space',repeat:false});r.fire(r.win,'keydown',{code:'KeyT',repeat:false});
 assert.equal(r.state.mode,'hold','mode cannot change mid-charge');
 r.control.dispose();
 assert.equal(r.state.charges.at(-1),null,'dispose cancels a held shot');
 const after=r.state.setup;
 r.fire(r.win,'keydown',{code:'ArrowLeft',repeat:false});r.fire(r.win,'keyup',{code:'Space'});
 assert.deepEqual(r.state.setup,after);assert.equal(r.state.fired.length,0);
});
