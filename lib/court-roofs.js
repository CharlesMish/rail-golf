// Autumn Court V3. Low roof coverings for existing playable roofs.
//
// One family of blue slate, four ways of laying it: round tile on the hall and
// gate, wave tile on the inn, plates with rolled joints on the tower, and plain
// ribs along the walls. Nothing here changes what a ball can hit, so
// everything stays low against the shell.
import {merge,Batch,shade,hex,lerp,add,mul,UP,DOWN,disc} from './batch.js';
import {dress,shellColor,roofOptions,noise} from './roof-kit.js';

const slate={base:'415867',light:'80939a',dark:'233441',trim:'9daea9',accent:'829793'};
const BASE={hall:'3c505f',gate:'405969',gallery:'465c68',tower:'385a68',wall:'405969'};

export function courtSkin(name){
  const kind=name==='gallery roof'?'gallery':name==='great hall roof'?'hall':name==='gate roof'?'gate':name.includes('tower tiles')?'tower':'wall';
  const skin=kind==='gallery'?'pantile':'tile',light=kind==='tower'||kind==='wall';
  const options=roofOptions({name,skin,size:kind==='gallery'?1.62:kind==='hall'?1.96:1.72,age:0,tones:{...slate,base:BASE[kind]},detail:1});
  return {name,kind,options,crown:hex('344858'),color:(s,X,h)=>light?
    shade(options.c.base,.86+.1*noise(X*.35,h*.5,s.n[0]*3+s.n[2]*5)):shade(shellColor(options,s,X,h),skin==='tile'?1.23:1)};
}

// A straight rib from the eave to the ridge or hip. `profile` runs from one
// side to the other, so two faces make a tile and three make a flat joint.
// `few` bridges the last fold of the shell, with a deeper foot at the top to stay seated.
function rib(b,slope,x,w,h,profile,color,few){
  const all=slope.creases(x),skip=few&&all.length>4,cuts=skip?[...all.slice(0,3),all.at(-1)]:all;
  const ring=(s,foot=-.02)=>profile.map(([a,k])=>slope.at(x+a*w,Math.min(s,Math.max(0,slope.end(x+a*w))),k?k*h:foot));
  for(let i=1;i<cuts.length;i++){
    const A=ring(cuts[i-1]),B=ring(cuts[i],skip&&i===cuts.length-1?-.07:-.02);
    for(let j=1;j<A.length;j++){
      const m=(profile[j][0]+profile[j-1][0])/2;
      b.face([A[j-1],A[j],B[j],B[j-1]],add(UP,mul(slope.u,m*5)),shade(color,1.12-.5*Math.abs(m)));
    }
  }
}
const TILE=[[-.5,0],[0,1],[.5,0]],JOINT=[[-.5,0],[-.3,1],[.3,1],[.5,0]];

function ribs(b,slope,{pitch,w,h,profile,color,face,r,drop,few,min=.3}){
  const n=Math.round(2*slope.half/pitch),p=2*slope.half/n;
  for(let i=0;i<n;i++){
    const x=-slope.half+(i+.5)*p;
    if(slope.end(x)<min)continue;
    rib(b,slope,x,w,h,profile,shade(color,.95+.1*noise(x*3.1,1,slope.n[0]+2*slope.n[2])),few);
    disc(b,add(slope.at(x,0,-drop),mul(slope.n,.022)),slope.u,slope.n,r,face,6);
  }
}

// Level joints between the plates, one dark line per course.
function laps(b,slope,rows,color){
  const c=slope.columns;
  for(const s of rows)for(let i=1;i<c.length;i++){
    // Stop at the hips.
    const clip=v=>{
      if(slope.end(v)>=s+.09)return v;
      let lo=0,hi=1;
      for(let k=0;k<12;k++){const m=(lo+hi)/2;if(slope.end(v*m)>=s+.09)lo=m;else hi=m;}
      return v*lo;
    };
    const a=clip(c[i-1]),d=clip(c[i]);
    if(d-a<.02)continue;
    b.face([slope.at(a,s,.035),slope.at(d,s,.035),slope.at(d,s+.09,.035),slope.at(a,s+.09,.035)],UP,color);
  }
}

// Rafters under an eave, painted on the soffit.
function rafters(b,slope,inner,pitch){
  const n=Math.round(2*slope.half/pitch),p=2*slope.half/n;
  for(let i=0;i<n;i++){
    const x=-slope.half+(i+.5)*p,to=Math.min(inner,slope.end(x));
    if(to<.4)continue;
    const cuts=[.12,...slope.creases(x).filter(s=>s>.12&&s<to-.05),to];
    for(let j=1;j<cuts.length;j++){
      const q=(X,s)=>slope.under(X,Math.min(s,slope.end(X)),-.06),w=.11;
      b.face([q(x-w,cuts[j-1]),q(x+w,cuts[j-1]),q(x+w,cuts[j]),q(x-w,cuts[j])],DOWN,hex('a04a30'));
    }
  }
}

// Low bars on the diagonals, raised from the shell itself. A negative height
// passed to `run` would mean the soffit.
function hips(b,slope,w,h,base,cap){
  const cuts=slope.sections,line=lift=>cuts.map(t=>add(slope.run(t,0),[0,lift,0]));
  const d=add(slope.run(cuts.at(-1),0),mul(slope.run(0,0),-1)),l=Math.hypot(d[0],d[2]),side=[-d[2]/l,0,d[0]/l];
  b.bar(line(-.05),side,UP,w,h+.05,base,{taper:.8,ends:'a'});
  b.bar(line(h),side,UP,w*.5,h*.55,cap,{taper:.6,ends:'a'});
}

export function coverRoof(paint,slopes,style,crown){
  const {name,kind,options}=style,c=options.c,out={paint:new Batch()},b=out.paint;
  if(kind==='tower'){
    for(const s of slopes){
      ribs(b,s,{pitch:.86,w:.22,h:.085,profile:JOINT,color:lerp(c.base,hex('6f929d'),.34),face:hex('8aa2a8'),r:.115,drop:.09});
      laps(b,s,[1.25,2.5,3.75,5,6.25].filter(v=>v<s.depth-.5),shade(c.base,.62));
      hips(b,s,.36,.09,hex('2b4650'),hex('74909a'));
    }
  }else if(kind==='wall'){
    for(const s of slopes){
      ribs(b,s,{pitch:.88,w:.36,h:.095,few:true,profile:TILE,color:lerp(c.base,c.light,.3),face:c.light,r:.12,drop:.06});
      hips(b,s,.3,.075,hex('2d414e'),hex('788d94'));
    }
  }else{
    // Reduce the vertical rise of the tiles but retain the lap pattern.
    const laid=slopes.map((s,i)=>({...s,name:['south','east','north','west'][i],
      at:(x,d,h=0)=>s.at(x,d,h>0 ? .43*h:h)}));
    dress(out,{slopes:laid},options);
    if(options.skin==='tile')for(let i=0;i<b.colors.length;i+=4)for(let j=0;j<3;j++)b.colors[i+j]*=.91;
    for(const s of slopes)hips(b,s,.36,.05,hex('2d414e'),hex('788d94'));
  }
  const deep={tower:3.6,gate:3,hall:3,gallery:2.2}[kind];
  if(deep)for(const s of slopes)rafters(b,s,deep,kind==='tower'?.86:1);
  if(crown){
    const {x,y,z,w,d}=crown,alongX=w>d,span=Math.abs(w-d)/2+.34;
    if(span>1){
      const pieces=name==='gallery roof'?[[-span,46.4-z],[57.6-z,span]]:[[-span,span]];
      for(const [a,e] of pieces){
        const point=(v,h)=>alongX?[x+v,y+h,z]:[x,y+h,z+v];
        const across=alongX?[0,0,1]:[1,0,0];
        b.bar([point(a,0),point(e,0)],across,UP,.62,.038,hex('314653'),{taper:.78});
        b.bar([point(a,.038),point(e,.038)],across,UP,.28,.027,hex('748993'),{taper:.64});
      }
    }
  }
  const data=merge([out],'paint',{babylon:true}),start=paint.positions.length/3;
  for(const v of data.positions)paint.positions.push(v);
  for(const v of data.colors)paint.colors.push(v);
  for(const i of data.indices)paint.indices.push(start+i);
}
