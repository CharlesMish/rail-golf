import {Color3, MeshBuilder, StandardMaterial, TransformNode} from '@babylonjs/core';
import {RAIL_RULES} from './rail-golf-v02.js';
import {batch} from './line-casting.js';

const ink='#102330', enamel='#165363', edge='#507684', rubber='#0b1721',
  brass='#d58742', gold='#ffb957', porcelain='#fff4d8', orange='#fa5c21', white='#ffffff';
const tau=2*Math.PI;

// Chamfered sliders, circular journals and turned enamel profiles. Each part
// moves with the existing anchor, pan or tilt pivot. Dimensions here are visual.
function tooling(scene){
  const {face,finish}=batch(scene);
  function box(x,y,z,w,h,d,colour,chamfer=.04){
    const a=w/2,b=h/2,c=Math.min(chamfer,a*.8,b*.8);
    const end=t=>[[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]]
      .map(([u,v])=>[x+u,y+v,z+t*d/2]);
    const l=end(-1),r=end(1),inside=[x,y,z];
    face(l,colour,inside);face(r,colour,inside);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      face([l[i],l[j],r[j],r[i]],colour,inside);
    }
  }
  function turn(axis,x,y,z,profile,n=24){
    const point=(r,t,a)=>axis==='x'?[x+t,y+Math.cos(a)*r,z+Math.sin(a)*r]:
      axis==='y'?[x+Math.cos(a)*r,y+t,z+Math.sin(a)*r]:[x+Math.cos(a)*r,y+Math.sin(a)*r,z+t];
    for(let k=1;k<profile.length;k++){
      const [r0,t0]=profile[k-1], [r1,t1,c]=profile[k];
      const normal=Math.atan2(r0-r1,t1-t0)+(axis==='x'&&profile[0][1]<0?Math.PI:0);
      const r=(r0+r1)/2-Math.cos(normal)*.3,t=(t0+t1)/2-Math.sin(normal)*.3;
      for(let i=0;i<n;i++){
        const a=tau*i/n,b=tau*(i+1)/n;
        const p=point(r0,t0,a),q=point(r0,t0,b),s=point(r1,t1,b),v=point(r1,t1,a);
        const col=typeof c==='function'?c(i):c;
        face(!r0?[p,s,v]:!r1?[p,q,s]:[p,q,s,v],col,point(r,t,(a+b)/2));
      }
    }
  }
  return {box,turn,finish};
}

// The carrier remains an invisible Havok sphere. These latitudes, including
// the rear lens and brass bezel, all lie inside the measured contact radius.
function ball(scene,parent,paint,lamp,shadows){
  const shell=tooling(scene), glass=tooling(scene);
  const point=(angle,c)=>[Math.cos(angle)*RAIL_RULES.projectileRadius,
    Math.sin(angle)*RAIL_RULES.projectileRadius,c];
  const sector=i=>[ink,orange,porcelain,porcelain,porcelain,porcelain,porcelain,orange][i%8];
  const band=i=>i%8===0?ink:orange;
  shell.turn('z',0,0,0,[
    [0,-.4],[.112,-.4,porcelain],[.128,-.383,brass],[.16,-.37,ink],[.24,-.34,ink],
    point(-.79,gold),point(-.68,ink),point(-.48,sector),point(-.21,sector),
    point(-.145,ink),point(.12,band),point(.18,brass),point(.4,porcelain),
    point(.67,porcelain),point(.85,porcelain),point(.94,ink),point(1.14,orange),
    point(1.33,gold),[0,.43,porcelain],
  ],32);
  glass.turn('z',0,0,0,[[.13,-.393],[.208,-.373,white],[.238,-.353,white]],32);
  glass.turn('z',0,0,0,[[0,-.427],[.071,-.416,white],[.092,-.402,white]],20);
  const mesh=shell.finish('line-pearl',paint,parent,shadows);
  glass.finish('line-lens',lamp,parent);
  return mesh;
}

export function equipment(scene,shadows){
  const paint=new StandardMaterial('line-enamel',scene);
  paint.specularPower=46;paint.specularColor=new Color3(.31,.32,.28);
  paint.emissiveColor=new Color3(.016,.025,.03);
  const lamp=new StandardMaterial('line-phosphor',scene);
  lamp.disableLighting=true;lamp.emissiveColor=new Color3(.13,1.12,1.26);
  function launcher(){
    const launcher=new TransformNode('line-carriage',scene);
    const yaw=new TransformNode('line-turntable',scene),loft=new TransformNode('line-cradle',scene);
    yaw.parent=launcher;yaw.position.y=1.55;loft.parent=yaw;
    const base=tooling(scene),pivot=tooling(scene),slide=tooling(scene),dial=tooling(scene),fill=tooling(scene);
    base.box(0,.595,0,3.04,.46,2.48,ink,.15);
    base.box(0,.734,0,2.98,.092,2.51,brass);
    base.turn('y',0,0,0,[[1.18,.79],[1.18,.91,enamel],[1.1,.98,edge],[0,.98,rubber]],32);
    for(const sign of [-1,1]){
      base.box(sign*1.18,.455,0,.58,.32,2.62,rubber,.08);
      base.box(sign*1.18,.5,0,.39,.16,2.67,edge);
      base.box(sign*.79,.585,0,.14,.19,2.5,orange);
      // Split cheeks leave the measuring ball visible between the two rails.
      pivot.box(sign*.88,-.23,0,.44,1.06,1.18,enamel,.16);
      pivot.turn('x',0,0,0,[[.52,.72*sign],[.52,1.09*sign,porcelain],[.45,1.17*sign,brass],
        [.35,1.17*sign,ink],[.33,1.22*sign,edge],[.24,1.22*sign,ink],[.2,1.26*sign,orange],[0,1.26*sign,brass]]);
      slide.box(sign*.53,.025,2.19,.29,.66,5.16,enamel,.09);
      slide.box(sign*.538,.31,2.28,.30,.14,4.85,porcelain);
      slide.box(sign*.54,.386,2.22,.185,.031,4.4,ink);
      slide.box(sign*.688,.044,2.44,.043,.16,3.97,brass);
      for(let i=0;i<9;i++)slide.box(sign*.632,.415,.4+i*.465,.075,.027,.055,ink);
      for(const z of [.09,1,4.5])slide.box(sign*.535,.015,z,.377,.79,.12,z===1?orange:brass,.085);
      fill.box(sign*.53,.415,2.15,.11,.035,4.3,white);
      dial.box(sign*.53,.416,.136,.117,.047,.25,white);
      dial.box(sign*.88,-.115,-.6,.20,.07,.024,white);
    }
    slide.box(0,-.3,2.21,.96,.22,5.08,ink);
    slide.box(0,-.174,2.36,.21,.04,4.67,edge);
    slide.turn('z',0,0,0,[[0,-.93],[.235,-.93,brass],[.32,-.886,ink],[.44,-.83,brass],
      [.545,-.7,porcelain],[.545,-.43,porcelain],[.586,-.39,ink],[.586,-.28,enamel],[.51,-.19,edge],[0,-.19,ink]]);
    dial.turn('z',0,0,0,[[0,-.952],[.121,-.952,white],[.165,-.941,white]]);
    const lip=RAIL_RULES.muzzleLength;
    slide.turn('z',0,0,lip,[[.472,-.52],[.69,-.52,ink],[.756,-.41,brass],
      [.756,-.26,orange],[.705,-.17,porcelain],[.705,-.01,porcelain],[.62,.05,brass],
      [.472,.05,ink],[.472,-.52,ink]],32);
    dial.turn('z',0,0,lip,[[.49,-.532],[.59,-.532,white]],32);
    for(const [name,part,parent] of [['base',base,launcher],['pivot',pivot,yaw],['slide',slide,loft]]){
      part.finish('line-'+name,paint,parent,shadows);
    }
    dial.finish('line-gauges',lamp,loft);
    const meter=fill.finish('line-charge',lamp,loft);
    meter.position.z=.15;meter.isVisible=false;
    return {launcher,yaw,loft,charge(value){
      meter.isVisible=value>.001;
      meter.scaling.z=Math.max(.001,Math.min(1,value));
    }};
  }
  function projectile(body){
    const root=new TransformNode('line-orb',scene);
    root.position.copyFrom(body.position);
    const shell=ball(scene,root,paint,lamp,shadows);
    body.isVisible=false;
    let plain=null;
    const lens=root.getChildMeshes().find(m=>m!==shell);
    return {root,select(mode){
      const alternate=mode==='ball';
      if(alternate&&!plain){
        plain=MeshBuilder.CreateSphere('line-reference-ball',{diameter:2*RAIL_RULES.projectileRadius,segments:16},scene);
        plain.parent=root;plain.material=lamp;plain.isPickable=false;
        shadows?.addShadowCaster(plain);
      }
      if(plain)plain.isVisible=alternate;
      shell.isVisible=lens.isVisible=!alternate;
    },sync(v){
      root.position.copyFrom(body.position);
      if(v.lengthSquared()>.05){
        root.rotation.y=Math.atan2(v.x,v.z);
        root.rotation.x=-Math.atan2(v.y,Math.hypot(v.x,v.z));
      }
    },dispose(){
      shadows?.removeShadowCaster?.(shell);
      if(plain)shadows?.removeShadowCaster?.(plain);
      root.dispose();
    }};
  }
  return {launcher,projectile};
}
