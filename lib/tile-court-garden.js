import {Fold,tint,randomSource,UP,plus,diff,mix} from './tile-court-shapes.js';

// Low, scalloped masses of colour on forked branches. In the court these are
// real physical volumes. Only the tree line beyond the boundaries is scenery.
function crown(batch,x,y,z,r,depth,height,paint,rng,sides=9){
  const turn=rng()*Math.PI;
  const top=[x+r*.14,y+height,z],bottom=[x,y-height*.7,z];
  const ring=Array.from({length:sides},(_,i)=>{
    const theta=turn+i*Math.PI*2/sides,k=.88+rng()*.23;
    return [x+Math.cos(theta)*r*k,y+(rng()-.65)*height*.5,z+Math.sin(theta)*depth*k];
  });
  const shoulder=ring.map(p=>mix(top,p,.7)).map(p=>plus(p,[0,height*.36,0]));
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides,k=.83+rng()*.22;
    const near=diff(ring[i],[x,y,z]);
    batch.face([ring[i],ring[j],bottom],[0,-1,0],tint(paint,k*.52));
    batch.face([ring[i],shoulder[i],shoulder[j],ring[j]],near,tint(paint,k*.86));
    batch.face([shoulder[i],top,shoulder[j]],UP,tint(paint,k*1.10));
  }
}

export function maple(x,z,h,flip,seed,hues=['b63224','cd3b19','ec6e24','d94921']){
  const batch=new Fold(),rng=randomSource(seed);
  const P=(a,b,c)=>[x+flip*a*h,b*h,z+c*h];
  const base=P(0,0,0),elbow=P(-.06,.27,0),fork=P(.06,.5,.015);
  const bark='472625';
  batch.beam(base,elbow,h*.054,h*.038,bark,7);
  batch.beam(elbow,fork,h*.042,h*.033,bark,7);
  const branches=[
    [elbow,P(.14,.41,.02),P(.39,.55,0),.23],
    [fork,P(-.12,.53,0),P(-.34,.65,-.02),.27],
    [fork,P(.24,.64,.02),P(.24,.77,.14),.29],
    [fork,P(.1,.68,-.07),P(-.08,.78,-.18),.26],
    [fork,P(0,.73,0),P(-.1,.95,.07),.29],
  ];
  branches.forEach(([root,joint,end,r],i)=>{
    batch.beam(root,joint,h*.027,h*.018,bark,6);
    batch.beam(joint,end,h*.021,h*.008,bark,6);
    crown(batch,...end,r*h,r*h*.88,h*.14,hues[(i+2)%4],rng);
    for(let j=0;j<5;j++){
      const a=rng()*Math.PI*2;
      const p=plus(end,[Math.cos(a)*r*h*.72,rng()*.14*h-.05*h,Math.sin(a)*r*h*.68]);
      crown(batch,...p,r*h*.55,r*h*.50,h*.083,hues[Math.floor(rng()*4)],rng,7);
    }
  });
  return batch;
}

export function gardenPainting(paint,joined=false){
  const rng=randomSource(428);
  const floor=(x,z,w,d,c,y=.01)=>paint.face([[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]],UP,c);
  const path=(x,z,w,d,n,m)=>{
    floor(x,z,w,d,'69635a');
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const W=w/n,D=d/m;
      floor(x+W*i+.025,z+D*j+.025,W-.05,D-.05,tint('b9b19e',.84+.17*rng()),.022);
    }
  };
  path(-4,-8,8,66,4,33);
  path(-13,38,9,5,5,3);
  path(4,38,17,5,9,3);
  for(const x of [-1,1]) {
    const a=x>0?4.06:-19;
    for(const [start,end] of [[-5,24],[28,37],[44,58]]){
      const width=14.94;
      floor(a,start,width,end-start,'c5ad86');
      for(let k=0;k<width;k+=.47){
        const n=1+Math.floor(rng()*3);
        floor(a+k,start,.024*n,end-start,'988666',.018);
      }
    }
    for(let j=0;j<34;j++){
      if(j>=23&&j<=25)continue;
      floor(x===1?4.04:-4.36,-8+2*j,.32,1.94,'6c685f',.026);
    }
    for(let j=0;j<2;j++){
      if(joined&&x<0&&j===1)continue; // west stones were inside the plinth
      const cx=x*(j===0?12:15),cz=j===0?14:51;
      for(let k=0;k<5;k++){
        const ring=i=>[cx+Math.sin(i*Math.PI/12)*(2+k*.51),.028,cz+Math.cos(i*Math.PI/12)*(2+k*.51)*1.25];
        for(let i=0;i<24;i++)paint.mark(ring(i),ring(i+1),.07,UP,'f0d3a5');
      }
    }
  }
  // Uneven edges of moss slip into gravel at the borders. Flat pigments
  // sit under the paving and the raked lines, never above the floor as steps.
  for(const side of [-1,1]){
    for(const [x,z,length] of [[19,-4,27],[19,44,13],[32.9,27,60],[22.4,48,36]]){
      for(let i=0;i<length;i++){
        const w=.55+rng()*1.35;
        const o=side*x,delta=side*w,k=z+i;
        paint.face([[o,k*.00001+.014,k-1],[o-delta,.014,k+.7],[o-delta*.76,.014,k+1.2],[o,.014,k+2]],UP,tint('919540',.83+rng()*.16));
      }
    }
  }
  for(let i=0;i<580;i++){
    const angle=rng()*Math.PI*2,r=9*Math.sqrt(rng()),x=(rng()>.5?1:-1)*14+Math.sin(angle)*r,z=14+Math.cos(angle)*r;
    const q=[x,.04,z];
    paint.face([q,plus(q,[.16,0,.04]),plus(q,[.09,0,.24])],UP,['cf6129','a32e22','e6ac3d'][i%3]);
  }
  for(const x of [0,20]){
    for(const z of [0,1.45])paint.mark([x-6,.036,z],[x+6,.036,z],.12,UP,'554d41');
    for(let i=-5;i<=5;i++)paint.mark([x+i,.034,-.35],[x+i,.034,1.78],.26,UP,'815637');
  }
}

export function stoneGroup(x,z,size,seed){
  const group=new Fold(),rng=randomSource(seed);
  for(const [dx,dz,r,h] of [[0,0,1,.77],[-1,.7,.53,.28],[.65,1,.62,.39]]){
    crown(group,x+dx*size,.28*size,z+dz*size,r*size,r*size*.88,h*size,'666d60',rng,7);
  }
  return group;
}

// Atmospheric scenery starts outside every playable edge. The underpainting
// sits below the ground. A flat-colour sky has low haze painted at the horizon.
export function backdrop(){
  const ridge=new Fold(),rng=randomSource(930);
  const around=(r,y,t)=>[r*Math.cos(t),y,37+r*Math.sin(t)];
  const range=(r,y,amp,c0,c1,seed)=>{
    const n=128;
    const high=i=>{
      const a=2*Math.PI*i/n;
      const dy=.40*Math.sin(7*a+seed)+.32*Math.sin(11*a-seed)+.1*Math.cos(19*a+seed)+.15*Math.cos(47*a-seed);
      return around(r,y+dy*amp,a);
    };
    for(let i=0;i<n;i++){
      const a=high(i),b=high(i+1),p=[a[0],-16,a[2]],q=[b[0],-16,b[2]];
      ridge.face([p,q,b,a],[-p[0],0,37-p[2]],[tint(c0),tint(c0),tint(c1),tint(c1)]);
    }
  };
  // A continuous ink wash fades above the ridges.
  const stops=[[-50,'fbe5ba'],[72,'f9dbac'],[176,'ecbe8c'],[335,'afadb1'],[720,'698696']];
  for(let i=0;i<48;i++)for(let k=1;k<stops.length;k++){
    const [y0,c0]=stops[k-1],[y1,c1]=stops[k],a=Math.PI*i/24,b=Math.PI*(i+1)/24;
    const v=around(425,0,a);
    ridge.face([around(425,y0,a),around(425,y0,b),around(425,y1,b),around(425,y1,a)],
      [-v[0],0,37-v[2]],[tint(c0),tint(c0),tint(c1),tint(c1)]);
  }
  range(355,88,40,'fff0cc','a5bdc1',7);
  range(274,48,33,'ffdca4','7396a1',3.2);
  range(186,28,23,'eac589','527880',-.6);
  range(130,17,11,'e9bc80','466868',-.1);
  // Soft morning disc above the roofs, angled to camera's east.
  const centre=[116,100,383],out=[-116,0,-383],r=16;
  const edge=i=>plus(centre,[Math.cos(i*Math.PI/24)*r,Math.sin(i*Math.PI/24)*r,0]);
  for(let i=0;i<48;i++)ridge.face([centre,edge(i),edge(i+1)],out,'fff2c4');
  const hedge=new Fold();
  hedge.box(0,-4,40,380,3.9,380,'7a8154');
  for(let i=0;i<256;i++){
    const a=Math.PI*2*i/256,r=79+26*rng(),p=around(r,-.2,a),h=8+18*rng(),color=['374f46','536748','2c5350','3f5653'][i%4];
    hedge.beam(p,plus(p,[0,h,0]),h*.24,.2,color,5);
    hedge.beam(plus(p,[0,h*.36,0]),plus(p,[0,h*1.08,0]),h*.184,.1,tint(color,1.08),5);
  }
  for(let i=0;i<170;i++){
    const east=i%2?1:-1,h=4+rng()*7;
    const p=i<114?[east*(45+rng()*15),1,-20+rng()*125]:[rng()*90-45,1,(i%3===0?-34:107)+rng()*6];
    crown(hedge,...p,h*.68,h*.73,h*.85,['adb74f','df7122','a52d1b','415c52','705837'][i%5],rng,7);
  }
  return {ridge,hedge};
}
