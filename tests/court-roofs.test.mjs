import {RAIL_RULES} from '../lib/rail-golf-v02.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureHarness} from '../scripts/playgrounds/architecture-harness.mjs';
import {AUTUMN_V3} from '../lib/autumn-v3.js';
import {AUTUMN_COURT} from '../lib/autumn-court.js';
import {Fold,hipRoof} from '../lib/tile-court-shapes.js';
import {courtSkin,coverRoof} from '../lib/court-roofs.js';
import {buildInn} from '../lib/inn-kit.js';
import {SKINS} from '../lib/roof-kit.js';

const ROOFS=[['gate roof',0,9.8,26,24,11.8,4.35,1.12,.62],['great hall roof',2,11.65,74,31.5,19,6.2,1.35,.62],
  ['gallery roof',26,8.05,56,13,41.8,4.05,.85,.62],['north coping',0,5.83,90,70,4.2,1.2,.4,.4],['upper tower tiles',-21,25.8,52,14.6,14.6,4,1.06,.62]];

test('A covering changes the colour of a roof shell and none of its triangles',()=>{
  for(const [name,...size] of ROOFS){
    const plain=new Fold(),dressed=new Fold(),skin=courtSkin(name);
    hipRoof(plain,new Fold(),...size);
    hipRoof(dressed,new Fold(),...size,undefined,skin);
    assert.deepEqual(dressed.positions,plain.positions,name);
    assert.deepEqual(dressed.indices,plain.indices,name);
    assert.notDeepEqual(dressed.colors,plain.colors,name);
  }
});

test('Coverings rest on the triangles the ball meets',()=>{
  for(const [name,x,y,z,w,d,rise,kick,thickness] of ROOFS){
    const shell=new Fold(),paint=new Fold(),skin=courtSkin(name);
    const slopes=hipRoof(shell,paint,x,y,z,w,d,rise,kick,thickness,undefined,skin);
    // The slope's own height agrees with every vertex of the shell's top.
    for(const slope of slopes)for(const t of [0,.29,.55,.78,1])for(let i=0;i<=12;i++){
      const p=slope.run(t,i/12),q=slope.at(...slope.place(t,i/12));
      p.forEach((v,k)=>assert.ok(Math.abs(v-q[k])<1e-6,name));
    }
    const start=paint.positions.length/3;
    coverRoof(paint,slopes,skin);
    assert.ok(paint.positions.length/3>start&&paint.positions.every(Number.isFinite));
    // Tiles, seams and hips, without the ridge: never more than a third of a ball proud.
    for(let i=start;i<paint.positions.length/3;i++){
      const [px,py,pz]=paint.positions.slice(3*i,3*i+3);
      for(const s of slopes){
        const X=(px-x)*s.u[0]+(pz-z)*s.u[2],S=s.half&&((s.n[0]?w:d)/2-((px-x)*s.n[0]+(pz-z)*s.n[2]));
        if(S<.5||S>s.end(X)-.9)continue;
        if(py<s.under(X,S)[1])break; // a rafter, on the soffit
        const lift=py-s.at(X,S)[1];
        assert.ok(lift>-.09&&lift<.3,name+' '+lift);
        break;
      }
    }
  }
});

test('Six reference shots retain their paths and impacts',()=>{
  const now=architectureHarness(AUTUMN_V3),earlier=architectureHarness(AUTUMN_COURT);
  try{
    // Roofs away from the revised tower joints, compared at 120 Hz.
    let roofs=0;
    for(const [carriageMode,yaw,elevation,charge] of [['approach',0,18,.84],['approach',4,24,.7],['grove',-10,24,.65],['grove',6,24,.5],['grove',6,24,.85],['approach',-3,30,.62]]){
      const setup={carriageMode,railIndex:1,yaw,elevation,charge};
      const a=now.shoot(setup,{fullPath:true}),b=earlier.shoot(setup,{fullPath:true});
      roofs+=a.record.contacts.some(c=>/roof|coping|tiles/.test(c.body));
      assert.deepEqual(a.path,b.path);assert.deepEqual(a.impacts,b.impacts);
    }
    assert.ok(roofs>0,'the grid should reach a roof');
    // Nothing drawn stands in the way of the launch track on the gallery.
    const mesh=now.world.meshes.find(m=>m.name==='court-paint'),p=mesh.getVerticesData('position');
    for(let i=0;i<p.length;i+=3)if(Math.abs(p[i]-26)<.6&&Math.abs(p[i+2]-52)<5)assert.ok(p[i+1]<12.35);
    assert.ok(now.resources().triangles<120000);
  }finally{now.dispose();earlier.dispose();}
});

test('The inn wears all six coverings',()=>{
  for(const roof of Object.keys(SKINS)){
    const {parts}=buildInn({roof});
    for(const part of parts)assert.ok(part.paint.positions.every(Number.isFinite)&&part.solid.positions.every(Number.isFinite),roof);
  }
  assert.throws(()=>buildInn({roof:'tin'}),RangeError);
});

test('Stone path clears the painted gate as well as its collision shell',()=>{
  const now=architectureHarness(AUTUMN_V3);
  try{
    const shot=now.shoot({carriageMode:'approach',railIndex:1,yaw:0,elevation:35,charge:.62},{fullPath:true});
    const [t,x,y,z]=shot.path[109]; // frame 110 at 120 Hz
    assert.ok(Math.abs(t-110/120)<1e-6&&Math.abs(x)<.01&&Math.abs(z-26)<.05);
    assert.ok(shot.impacts.every(impact=>impact.time>t));
    const [name,X,Y,Z,w,d,rise,kick,thickness]=ROOFS[0];
    const skin=courtSkin(name),paint=new Fold();
    const slopes=hipRoof(new Fold(),paint,X,Y,Z,w,d,rise,kick,thickness,undefined,skin);
    coverRoof(paint,slopes,skin,{x:X,y:Y+rise,z:Z,w,d});
    // Even the highest painted point on this roof must stay below the ball.
    const peak=Math.max(...paint.positions.filter((_,i)=>i%3===1));
    assert.ok(peak>Y+rise+.06&&peak<y-RAIL_RULES.projectileRadius);
  }finally{now.dispose();}
});

test('Tower and wall ribs run straight from eave to hip and stay low',()=>{
  const tower=[['lower tower tiles',-21,10.3,52,21,21,5,1.24,.62,{width:8.6,y:12.88}],['middle tower tiles',-21,18.3,52,17.8,17.8,4.4,1.15,.62,{width:6.4,y:20.7}]];
  for(const [name,x,y,z,w,d,rise,kick,thickness,seat] of [...tower,ROOFS.find(r=>r[0]==='north coping'),ROOFS.find(r=>r[0]==='upper tower tiles')]){
    const paint=new Fold(),skin=courtSkin(name),slopes=hipRoof(new Fold(),paint,x,y,z,w,d,rise,kick,thickness,seat,skin);
    const start=paint.positions.length/3;coverRoof(paint,slopes,skin);
    let top=0;
    for(let i=start;i<paint.positions.length/3;i++){
      const [px,py,pz]=paint.positions.slice(3*i,3*i+3);
      const s=slopes.reduce((a,b)=>{const S=q=>(q.n[0]?w:d)/2-((px-x)*q.n[0]+(pz-z)*q.n[2]);return S(a)<=S(b)?a:b;});
      const X=(px-x)*s.u[0]+(pz-z)*s.u[2],S=(s.n[0]?w:d)/2-((px-x)*s.n[0]+(pz-z)*s.n[2]);
      // Leave out the eave, the hips and the rafters below.
      if(S<.05||S>s.end(X)-.4||py<s.under(X,S)[1])continue;
      const lift=py-s.at(X,S)[1];
      assert.ok(lift>-.09,name+' sinks '+lift);
      top=Math.max(top,lift);
    }
    // A ball is .43 m in radius. Drawn ribs may reach a third of that.
    assert.ok(top>.04&&top<.145,name+' '+top);
    // Both sides of the slope agree with the shell, so nothing floats or sinks.
    // A skirt under another storey stops early at its wall plate.
    for(const s of slopes)for(const t of s.sections)for(let i=0;i<=12;i++){
      const p=s.run(t,i/12),q=s.at(...s.place(t,i/12));
      p.forEach((v,k)=>assert.ok(Math.abs(v-q[k])<1e-6,name));
    }
    for(const s of slopes)for(const t of s.sections)for(let i=0;i<=12;i++){
      const p=s.run(t,i/12,-thickness),q=s.under(...s.place(t,i/12));
      p.forEach((v,k)=>assert.ok(Math.abs(v-q[k])<1e-6,name));
    }
  }
});
