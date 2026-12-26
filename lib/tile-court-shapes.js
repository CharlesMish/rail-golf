// A folded roof is never approximated by a box, convex hull or smooth proxy.
// All triangles are in metres. The same indexed triangles supply both render
// geometry and the static Havok MESH, including the undersides and fascia.
import {Mesh,VertexData} from '@babylonjs/core';

export function randomSource(seed) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
export const tint=(hex,k=1)=>{
  const rgb=typeof hex==='string'?[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255):hex;
  return rgb.map(c=>c*k);
};
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export const plus=(a,b)=>a.map((v,i)=>v+b[i]);
export const diff=(a,b)=>a.map((v,i)=>v-b[i]);
export const mul=(a,b)=>a.map(v=>v*b);
export const unit=a=>mul(a,1/Math.max(.00001,Math.hypot(...a)));
export const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
export const UP=[0,1,0],DOWN=[0,-1,0];

// Opaque vertex colour batches keep all fine architectural painting off the
// shadow map. Colour is varied on the vertices, not by one material per tile.
export class Fold {
  positions=[];indices=[];colors=[];
  face(vertices,normal,color){
    const start=this.positions.length/3;
    const [a,b,c]=vertices;
    const back=cross(diff(c,a),diff(b,a)).reduce((d,n,i)=>d+n*normal[i],0)<0;
    const flat=typeof color==='string'?tint(color):color;
    vertices.forEach((v,i)=>{
      this.positions.push(...v);
      this.colors.push(...(Array.isArray(flat[0])?flat[i]:flat),1);
      if(i>1)this.indices.push(start,start+(back?i:i-1),start+(back?i-1:i));
    });
  }
  mesh(scene,name,material){
    const mesh=new Mesh(name,scene),data=new VertexData();
    data.indices=this.indices;data.positions=this.positions;data.colors=this.colors;data.normals=[];
    VertexData.ComputeNormals(data.positions,data.indices,data.normals);
    data.applyToMesh(mesh);mesh.material=material;mesh.isPickable=false;
    return mesh;
  }
  box(x,y,z,w,h,d,color){
    // y is base height. Give the corners their correct flat face normals.
    for(const s of [-1,1]){
      const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,X=x+w/2*s,Z=z+d/2*s,Y=y+(s>0?h:0);
      this.face([[X,y,z0],[X,y+h,z0],[X,y+h,z1],[X,y,z1]],[s,0,0],color);
      this.face([[x0,y,Z],[x0,y+h,Z],[x1,y+h,Z],[x1,y,Z]],[0,0,s],color);
      this.face([[x0,Y,z0],[x0,Y,z1],[x1,Y,z1],[x1,Y,z0]],[0,s,0],color);
    }
  }
  beam(a,b,r,R,color,n=8){
    const axis=unit(diff(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.97?[1,0,0]:UP)),v=unit(cross(u,axis));
    const ring=Array.from({length:n},(_,i)=>plus(mul(u,Math.cos(i*Math.PI*2/n)),mul(v,Math.sin(i*Math.PI*2/n))));
    const base=ring.map(p=>plus(a,mul(p,r))),cap=ring.map(p=>plus(b,mul(p,R)));
    ring.forEach((p,i)=>{const j=(i+1)%n;this.face([base[i],base[j],cap[j],cap[i]],p,color);});
    this.face(base,mul(axis,-1),color);this.face(cap,axis,color);
  }
  // A narrow two-dimensional stripe for writing on a surface.
  mark(a,b,width,normal,color){
    const v=mul(unit(cross(diff(b,a),normal)),width/2);
    this.face([plus(a,v),diff(a,v),diff(b,v),plus(b,v)],normal,color);
  }
}

export const edgeFaces=(x,z,w,d)=>[
  [[x-w/2,0,z-d/2],[x+w/2,0,z-d/2],[0,0,-1]],
  [[x+w/2,0,z-d/2],[x+w/2,0,z+d/2],[1,0,0]],
  [[x+w/2,0,z+d/2],[x-w/2,0,z+d/2],[0,0,1]],
  [[x-w/2,0,z+d/2],[x-w/2,0,z-d/2],[-1,0,0]],
];

// A bowed ridge-to-eave section swept across four mitred faces. Each side
// ends at exactly the same hip coordinates as its neighbour. A narrow flat
// ridge closes the top, even when all four faces are equally long.
// `skin` colours the shell and leaves the painted tile lines to a covering
// from the roof kit. Returns the slopes, so the covering can follow them.
export function hipRoof(shape,paint,x,y,z,w,d,rise,kick,thickness,seat,skin){
  const inset=Math.min(w,d)/2-.34;
  const ends=edgeFaces(x,z,w-inset*2,d-inset*2);
  // For a roof supporting another storey, carry the existing curved
  // outer bands into a short, mitred skirt around a square wall plate.
  const plate=seat&&edgeFaces(x,z,seat.width,seat.width);
  return edgeFaces(x,z,w,d).map(([a,b,out],side)=>{
    const run=(t,u,dy=0)=>{
      if(plate&&t===1){
        const p=mix(plate[side][0],plate[side][1],u);
        p[1]=(dy<0?y:seat.y)+dy;
        return p;
      }
      const eave=mix(a,b,u),crown=mix(ends[side][0],ends[side][1],u);
      const p=mix(eave,crown,t);
      // A solid timber soffit bears on the walls, rising only at corners.
      const profile=dy<0?0:rise*(.18*t+.82*t*t);
      p[1]=y+profile+kick*Math.pow(Math.abs(2*u-1),4)*Math.pow(1-t,2)+dy;
      return p;
    };
    const count=Math.ceil(Math.hypot(...diff(a,b))/.77);
    const section=seat?[0,.29,.55,1]:[0,.29,.55,.78,1];
    const cols=12;
    const slope=roofSlope(a,b,out,run,section,cols,thickness,seat?.y??y+rise);
    for(let i=0;i<cols;i++){
      const u=i/cols,v=(i+1)/cols;
      for(let j=1;j<section.length;j++){
        const f=section[j-1],t=section[j];
        const surface=h=>[run(f,u,h),run(f,v,h),run(t,v,h),run(t,u,h)];
        shape.face(surface(0),UP,skin?[[f,u],[f,v],[t,v],[t,u]].map(([g,q])=>skin.color(slope,...slope.place(g,q))):tint('344c58',1.08-.05*j));
        shape.face(surface(-thickness),DOWN,'5d3028');
        if(skin)continue;
        const [p,q,s,l]=surface(.012);
        if(!i)paint.mark(p,l,.16,UP,'91a3a5');
        // Follow the triangle diagonal exactly rather than bridging the curve.
        for(let k=1;k<count;k++){
          const m=k/count;
          if(m<u||m>=v)continue;
          const t=(m-u)*cols;
          const start=mix(p,q,t),corner=mix(p,s,t),end=mix(l,s,t);
          if(t>.0001)paint.mark(start,corner,.038,UP,'81969a');
          if(t<.9999)paint.mark(corner,end,.038,UP,'81969a');
        }
      }
      // Give each ridge endpoint its own cap edge so the indexed solid
      // has no T junction at the top or the flat soffit.
      shape.face([[x,seat?.y??y+rise,z],run(1,u),run(1,v)],UP,skin?.crown??'40545b');
      shape.face([[x,y-thickness,z],run(1,u,-thickness),run(1,v,-thickness)],DOWN,'5d3028');
      const rim=[run(0,u),run(0,v),run(0,v,-thickness),run(0,u,-thickness)];
      shape.face(rim,out,'222e3b');
      const offset=mul(out,.016);
      if(!skin?.edge)for(const [h,width,color] of [[.14,.09,'819698'],[.81,.07,'ecb169']]){
        paint.mark(plus(run(0,u,-thickness*h),offset),plus(run(0,v,-thickness*h),offset),width,out,color);
      }
    }
    return slope;
  });
}

// One face of a hip roof as the roof kit wants it. Distances are in metres:
// X along the eave from its middle, s inward. Heights come from the very
// triangles the ball meets, so a covering can neither float nor sink.
function roofSlope(a,b,out,run,section,cols,thickness,top){
  const along=unit(diff(b,a)),mid=mix(a,b,.5);
  // Where each section really lies. A skirt that carries another storey ends
  // early on its wall plate, so sections are not evenly spread from eave to top.
  const S=section.map(t=>{const p=run(t,0);return (mid[0]-p[0])*out[0]+(mid[2]-p[2])*out[2];});
  const W=section.map(t=>{const p=run(t,0),q=run(t,1);return Math.hypot(q[0]-p[0],q[2]-p[2])/2;});
  const half=W[0],depth=S.at(-1),last=section.length-1;
  const between=(j,k,A,B)=>B[j-1]+(B[j]-B[j-1])*(k-A[j-1])/(A[j]-A[j-1]);
  const facet=(j,i,dy)=>[run(section[j-1],i/cols,dy),run(section[j-1],(i+1)/cols,dy),run(section[j],(i+1)/cols,dy),run(section[j],i/cols,dy)];
  const sheet=(dy,top)=>{const cache=new Map();return (X,s,h=0)=>{
    const v=Math.min(depth,Math.max(0,s));
    let j=1;while(j<last&&v>S[j]+1e-9)j++;
    const u=Math.min(1,Math.max(0,(X/between(j,v,S,W)+1)/2));
    const px=mid[0]+along[0]*X-out[0]*s,pz=mid[2]+along[2]*X-out[2]*s;
    const i=Math.min(cols-1,Math.floor(u*cols)),key=j*100+i;
    if(!cache.has(key))cache.set(key,facet(j,i,dy));
    const [p,q,r,l]=cache.get(key);
    // Each quad is split from its first corner to its third.
    const beyond=(r[0]-p[0])*(pz-p[2])-(r[2]-p[2])*(px-p[0]),other=(r[0]-p[0])*(l[2]-p[2])-(r[2]-p[2])*(l[0]-p[0]);
    const k=beyond*other>0?l:q,det=(r[0]-p[0])*(k[2]-p[2])-(r[2]-p[2])*(k[0]-p[0]);
    if(Math.abs(det)<1e-9)return [px,top+h,pz];
    const m=((px-p[0])*(k[2]-p[2])-(pz-p[2])*(k[0]-p[0]))/det,n=((r[0]-p[0])*(pz-p[2])-(r[2]-p[2])*(px-p[0]))/det;
    return [px,p[1]+m*(r[1]-p[1])+n*(k[1]-p[1])+h,pz];
  };};
  // The tiled side, and the soffit that shows from below.
  const at=sheet(0,top),under=sheet(-thickness,run(1,.5,-thickness)[1]);
  const end=X=>{
    const x=Math.abs(X);
    if(x>=half)return 0;
    if(x<=W[last])return depth;
    let j=1;while(x<W[j])j++;
    return between(j,x,W,S);
  };
  return {u:along,n:out,half,depth,lip:thickness,mitre:true,at,under,end,run,
    sections:section,columns:Array.from({length:cols+1},(_,i)=>half*(2*i/cols-1)),
    creases:X=>{const e=end(X);return [0,...S.filter(v=>v>1e-6&&v<e-1e-6),e];},
    place:(t,u)=>{let j=1;while(j<last&&t>section[j])j++;return [between(j,t,section,W)*(2*u-1),between(j,t,section,S)];}};
}
