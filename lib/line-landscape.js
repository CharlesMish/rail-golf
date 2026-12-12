import {Color3, DynamicTexture, Mesh, StandardMaterial, VertexData} from '@babylonjs/core';
import {batch} from './line-casting.js';

export function seeded(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}

// One wraparound painting. Distances are visual only, and the backdrop
// follows the eye so the ridges cannot appear to enter the playable space.
function mountains(c,timber){
  const rand=seeded(7501),w=4096,h=768;
  const sky=c.createLinearGradient(0,0,0,h);
  for(const [at,colour] of [[0,'#5294b5'],[.29,'#94c7d4'],[.47,'#f7dfb7'],[.55,'#b7c6b1'],[1,'#608887']])sky.addColorStop(at,colour);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  function path(points,col){
    c.fillStyle=col;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill();
  }
  for(let i=0;i<72;i++){
    const x=rand()*w,y=110+rand()*181,s=24+rand()*97;
    for(const X of [x,x-w,x+w]){
      c.fillStyle='rgba(255,245,221,.27)';
      c.beginPath();
      c.ellipse(X,y,s,s*.071,0,0,2*Math.PI);
      c.ellipse(X+s*.29,y-s*.06,s*.43,s*.11,0,0,2*Math.PI);
      c.fill();
    }
  }
  for(let tier=0;tier<3;tier++){
    const step=[40,24,13][tier],count=Math.ceil(w/step),ridge=[];
    for(let i=0;i<count;i++){
      const a=i/count*2*Math.PI;
      ridge.push([i*w/count,260+47*tier+(33-7*tier)*Math.sin((9+tier)*a+1.2*tier)+
        (26-6*tier)*Math.cos((4+tier)*a)+rand()*25]);
    }
    ridge.push([w,ridge[0][1]]);
    path([...ridge,[w,h],[0,h]],['#a2b6ba','#819fa3','#607f7e'][tier]);
    for(let i=0;i<count;i++){
      const [x,y]=ridge[i],[X,Y]=ridge[i+1];
      if(i>0&&y<Y&&y<ridge[i-1][1]&&tier<2){
        path([[x,y],[X,Y],[X+rand()*44,Y+50],[x+7,y+21],[x-3,y+28]],
          tier?'#91abac':'#c8c9be');
      }
      if(tier===2)for(let j=0;j<5;j++){
        const p=x+(X-x)*j/5,q=y+(Y-y)*j/5;
        const a=3+rand()*12;
        path([[p-2,q+2],[p,q-a],[p+2,q+3]],'#607f7e');
      }
    }
  }
  const water=c.createLinearGradient(0,387,0,595);
  water.addColorStop(0,'#acc2b4');water.addColorStop(1,timber?'#617f77':'#4d8586');
  c.fillStyle=water;c.fillRect(0,387,w,h);
  for(let i=0;i<880;i++){
    c.fillStyle=rand()<.5?'#f2e9ca50':'#246d7c33';
    c.fillRect(rand()*w,390+rand()*120,5+rand()*48,1.4);
  }
}

function panorama(scene,timber){
  if(typeof document==='undefined')return;
  const texture=new DynamicTexture('line-ridges',{width:4096,height:768},scene,true);
  mountains(texture.getContext(),timber);
  texture.update(false);
  const mat=new StandardMaterial('line-sky',scene);
  mat.disableLighting=true;mat.emissiveTexture=texture;mat.backFaceCulling=false;
  const sky=new Mesh('line-panoramic-valley',scene),data=new VertexData();
  const positions=[],uvs=[],indices=[];
  for(let i=0;i<=80;i++){
    const a=i/80*2*Math.PI;
    for(const [y,r,v] of [[-340,0,1],[-181,309,1],[181,309,0],[340,0,0]]){
      positions.push(r*Math.sin(a),y,r*Math.cos(a));uvs.push(i/80,v);
    }
    if(i<80)for(let j=i*4;j<i*4+3;j++)indices.push(j,j+1,j+4,j+4,j+1,j+5);
  }
  Object.assign(data,{positions,indices,uvs});
  data.applyToMesh(sky);
  sky.infiniteDistance=true;sky.applyFog=false;sky.isPickable=false;sky.material=mat;
  if(scene.activeCamera)scene.activeCamera.maxZ=Math.max(scene.activeCamera.maxZ,510);
}

// A low apron outside the course edge and two staggered belts of conifers.
// All scenery lies outside the authored world. No additional shadow pass.
export function landscape(scene,timber){
  panorama(scene,timber);
  const rand=seeded(931),m=batch(scene);
  const mat=new StandardMaterial('line-valley',scene);
  mat.specularColor=Color3.Black();
  const z0=timber?91:45,hx=timber?50:64,hz=timber?108:71;
  const point=(x,z)=>[x,-2.8,z0+z];
  m.face([point(-235,-222),point(-235,222),point(235,222),point(235,-222)],'#50858a',[0,-5,0]);
  function fir(x,z,sz){
    const sides=5,colour=rand();
    const tone=colour<.16?'#c68239':colour<.27?'#99412a':colour<.51?'#39675a':colour<.8?'#255656':'#48715b';
    for(const [y,r,k] of [[-.75,.23,.73],[.31,.17,1]]){
      const surround=t=>[x+r*sz*Math.cos(t),y<0?y:y*sz,z+r*sz*Math.sin(t)];
      for(let j=0;j<sides;j++){
        m.face([surround(j*2*Math.PI/sides),[x,sz*k,z],surround((j+1)*2*Math.PI/sides)],tone,[x,sz*.43,z]);
      }
    }
  }
  for(const side of [-1,1])for(const horizontal of [false,true]){
    const span=horizontal?hx:hz;
    const coords=(u,d,y)=>horizontal?[u,y,z0+side*(hz+d)]:[side*(hx+d),y,z0+u];
    let last=coords(-span-12,18,-2.9);
    for(let u=-span-12;u<span+12;u+=6){
      const next=coords(u+6,14+rand()*25,-3.5);
      m.face([coords(u,0,-.32),coords(u+6,0,-.32),next,last],
        rand()>.46?'#62774d':'#778154',[0,-30,z0]);
      last=next;
      const [x,,z]=coords(u+rand()*4,5+rand()*7,0);
      if(rand()>.21)fir(x,z,3+rand()*(timber?14:10));
    }
  }
  m.finish('line-riverbank',mat,null);
}
