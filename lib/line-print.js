// Paint once per scene. Atlas coordinates stay separate from physical positions.
import {Color3,DynamicTexture,StandardMaterial,VertexBuffer} from '@babylonjs/core';
import {seeded} from './line-landscape.js';

export function printShop(scene,edition) {
  const material=new StandardMaterial('line-print-'+edition,scene);
  material.specularColor=new Color3(.04,.045,.05);
  const side=2048,tiles={};
  const texture=typeof document==='undefined'?null:new DynamicTexture('line-atlas-'+edition,side,scene,true);
  const c=texture?.getContext(),rand=seeded(761);
  if(texture){
    texture.anisotropicFilteringLevel=4;
    material.diffuseTexture=texture;
  }
  function block(id,x,y,w,h,base,paint){
    tiles[id]=[x,y,w,h];
    if(!c)return;
    c.save();c.translate(x,y);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    const rect=(colour,x,y,w,h)=>{c.fillStyle=colour;c.fillRect(x,y,w,h);};
    const circle=(colour,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=colour;c.fill();};
    const line=(colour,width,...points)=>{
      c.strokeStyle=colour;c.lineWidth=width;
      c.beginPath();for(const [u,v] of points)c.lineTo(u,v);c.stroke();
    };
    const type=(colour,label,x,y,px,family='sans-serif')=>{
      c.fillStyle=colour;c.font='900 '+px+'px '+family;
      c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y);
    };
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#13182155');shade.addColorStop(.115,'#21181300');
    shade.addColorStop(.78,'#21181300');shade.addColorStop(1,'#140d155e');
    const grain=(density=2800)=>{
      c.fillStyle='#411e0f25';
      for(let i=0;i<density;i++)c.fillRect(rand()*w,rand()*h,1+rand()*4,rand()*3);
    };
    const brick=(pitch,bh,colours)=>{
      for(let j=0;j<h/bh;j++)for(let i=-1;i<w/pitch;i++){
        const X=i*pitch+(j%2)*pitch/2,Y=j*bh;
        rect(colours[Math.floor(rand()*colours.length)],X,Y,pitch-1.4,bh-1.4);
        rect('#ffffeb32',X,Y,pitch-2,1.4);
        rect('#19283627',X,Y+bh-3,pitch-1.4,2);
      }
    };
    rect(base,0,0,w,h);
    paint({c,w,h,rect,line,type,circle,grain,brick,shade,rand});
    c.restore();
  }
  function finish(){
    texture?.update(false);
    return function coat(mesh,select){
      const pos=mesh.getVerticesData(VertexBuffer.PositionKind),n=mesh.getVerticesData(VertexBuffer.NormalKind);
      if(!pos||!n)return;
      const {minimum:lo,maximum:hi}=mesh.getBoundingInfo().boundingBox;
      const uv=[];
      for(let i=0;i<pos.length;i+=3){
        const x=(pos[i]-lo.x)/(hi.x-lo.x||1),y=(pos[i+1]-lo.y)/(hi.y-lo.y||1),z=(pos[i+2]-lo.z)/(hi.z-lo.z||1);
        const ax=Math.abs(n[i]),ay=Math.abs(n[i+1]),az=Math.abs(n[i+2]);
        const face=ay>=Math.max(ax,az)?(n[i+1]>0?'top':'base'):ax>az?'side':'end';
        const entry=typeof select==='function'?select(face,n[i+1],x,y,z,n[i]):select;
        const [name,map]=Array.isArray(entry)?entry:[entry,null];
        const [l,t,w,h]=tiles[name];
        let u=face==='side'?(n[i]<0?1-z:z):face==='end'&&n[i+2]>0?1-x:x;
        let v=face==='top'||face==='base'?1-z:1-y;
        if(map)[u,v]=map(u,v);
        uv.push((l+2+u*(w-4))/side,(t+2+v*(h-4))/side);
      }
      mesh.setVerticesData(VertexBuffer.UVKind,uv);
      mesh.material=material;
    };
  }
  return {block,finish};
}
