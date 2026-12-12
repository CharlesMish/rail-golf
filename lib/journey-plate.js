// Once per camera or backing-size change, paint a small axonometric print.
// A depth buffer resolves overhangs and occluded track sections. No textures,
// WebGL engine, physics bodies or audio graph are created in this renderer.
const mod=(x,d)=>x-Math.floor(x/d)*d;
function railway(across,along){
  const rail=Math.abs(across);
  return rail>1.65&&rail<2.15?0xfde0a4:rail<3.2&&mod(along,2)<.69?0x986245:0x24383d;
}
function printColour(o,{x,y,z},top,side){
  const {id,kind,region,shape,voice}=o;
  if(id==='street'||id==='ground'){
    if(id==='street'&&Math.abs(x)<3.5&&z<50&&z>4)return railway(x,z);
    if(id==='street'&&Math.abs(x)<7.6&&Math.abs(z-1)<.25)return 0xffb16d;
    return mod(x,5)<.13||mod(z,5)<.13?0x364d52:0x273d42;
  }
  if(id==='tee')return 0x416268;
  if(kind)return voice?.material==='metal'?0x9fbac2:kind==='block'?0xa15b47:0xea9c58;
  const a=Math.abs(x-o.x),b=Math.abs(z-o.z);
  if(shape==='wedge'){
    return top&&(a>6.5||mod(z+a*.53,4)<.58&&a<3.4)?0xffefae:0xde904c;
  }
  if(shape==='barrel'||shape==='gable'){
    if(!side&&top)return shape==='barrel'&&a>10||mod(z,3)<.13?0xef9b58:
      mod(x,2)<.18?0x6db2a0:shape==='barrel'?0x509790:0x38847f;
    return 0xecaa6a;
  }
  if(region==='viaduct'){
    if(id==='viaduct-deck')return top?b<3.35?railway(z-o.z,x):b>5.9?0xffcf83:0x58696a:
      y>11||y<9.9?0xec9149:0x396071;
    if(y>9||y<1.12)return 0x396170;
    if(y>2&&y<3.65)return mod(x+z+y,2.3)<1.1?0xfbc361:0x353931;
    return 0xc2b197;
  }
  if(region==='hall'||region==='store'||region==='signal'){
    const h=y-o.y+o.h/2,u=side?x-o.x:z-o.z;
    if(h<.86||top)return 0x625747;
    if(h/o.h>.39&&h/o.h<.84&&mod(u+.95,3.4)<1.96&&mod(u+.95,3.4)>.17){
      return mod(u+.95,3.4)<.73||mod(h,2)<.28?0xeaa365:0x143c48;
    }
    return 0xc46948;
  }
  if(region==='wall')return top?0xb5b4a2:mod(x+z,9)<.67?0x9d9485:0x7a8583;
  if(id==='loading-crate')return mod(x+z,2)<.25?0xd09156:0xad603a;
  return top?Math.min(o.w/2-a,o.d/2-b)<.71?(mod(x+z,2.9)<1.6?0xf7b05d:0x454f4c):0xaaa089:0x846e58;
}
function lighting([a,b,c],ground){
  if(ground)return {top:true,side:false,light:1};
  const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,bx=c.x-a.x,by=c.y-a.y,bz=c.z-a.z;
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,len=Math.hypot(x,y,z);
  const light=.56+.38*Math.abs(y)/len+.28*Math.abs(z)/len;
  return {top:Math.abs(y)/len>.32,side:Math.abs(z)/len>.71,light};
}
export function paintJourneyPlate(panel,view,pixels){
  const {width:w,height:h}=view,n=w*h;
  if(w>1200||h>780||pixels.length!==4*n)throw Error('Journey canvas exceeds its budget.');
  const depth=new Float32Array(n).fill(-Infinity),owner=new Uint16Array(n);
  const faces=[null],shade=new Uint8Array(n);
  const objects=[panel.ground,...panel.objects];
  for(let pass=0;pass<2;pass++)for(const obj of objects){
    const ground=obj===panel.ground;
    if(ground&&pass===1)continue;
    const vertices=obj.vertices.map(p=>view.screen(pass?{x:p.x+.55*p.y,y:0,z:p.z-.33*p.y}:p));
    for(const tri of obj.triangles){
      const [a,b,c]=tri.map(i=>vertices[i]);
      const ab=b.x-a.x,ac=c.x-a.x,db=b.y-a.y,dc=c.y-a.y;
      const det=ab*dc-ac*db;
      if(Math.abs(det)<.000001)continue;
      const lo=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),hi=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x)));
      const top=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),bottom=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)));
      if(!pass)faces.push({obj,...lighting(tri.map(i=>obj.vertices[i]),ground)});
      for(let y=top;y<=bottom;y++)for(let x=lo;x<=hi;x++){
        const dx=x+.5-a.x,dy=y+.5-a.y;
        const f=(dx*dc-dy*ac)/det,g=(dy*ab-dx*db)/det;
        if(f<0||g<0||f+g>1)continue;
        const pos=y*w+x;
        if(pass){shade[pos]=1;continue;}
        const d=a.depth+f*(b.depth-a.depth)+g*(c.depth-a.depth);
        if(d>=depth[pos]){depth[pos]=d;owner[pos]=faces.length-1;}
      }
    }
  }
  for(let i=0;i<n;i++){
    const x=i%w,y=(i-x)/w,face=faces[owner[i]];
    if(!face)continue;
    const ground=face.obj===panel.ground;
    const p=view.world(x+.5,y+.5,depth[i]);
    const colour=printColour(face.obj.piece,p,face.top,face.side);
    const edge=!ground&&(depth[i]-depth[i-w]>1.3||depth[i]-depth[i-1]>1.3);
    const k=face.light*(ground&&shade[i]?.57:1)*(edge?1.34:1);
    const dx=x/w-.5,dy=y/h-.5,alpha=1-Math.min(.94,(dx*dx+dy*dy)*1.65);
    pixels[4*i]=k*(colour>>16);
    pixels[4*i+1]=k*(colour>>8&255);
    pixels[4*i+2]=k*(colour&255);
    pixels[4*i+3]=ground?alpha*255:255;
  }
  // The heavy bitmaps are never retained by a frame. Return one depth lookup
  // used immediately to classify the trajectory samples, then let it go.
  return p=>p.depth+.05<depth[Math.floor(p.y)*w+Math.floor(p.x)];
}
