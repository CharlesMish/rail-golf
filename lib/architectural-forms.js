import {Mesh,VertexData} from '@babylonjs/core';
// Code-owned circular-segment prism. The finite facets seen by the player are
// the very same convex hull used by Havok: no smooth skin over a flat receiver.
export function barrelProfile({w,h,segments=10}){
 const radius=(w*w/4+h*h)/(2*h);
 return Array.from({length:segments+1},(_,i)=>{const x=-w/2+w*i/segments;return [x,Math.sqrt(Math.max(0,radius*radius-x*x))-(radius-h)];});
}
export function barrelMesh(record,scene){
 const profile=barrelProfile(record),n=profile.length,positions=[],indices=[];
 for(const z of [-record.d/2,record.d/2])for(const [x,y]of profile)positions.push(x,y,z);
 for(let i=1;i<n-1;i++){indices.push(0,i,i+1);indices.push(n,n+i+1,n+i);}
 for(let i=0;i<n-1;i++){indices.push(i,n+i,i+1,i+1,n+i,n+i+1);}
 indices.push(0,n-1,n,n-1,2*n-1,n);
 const normals=[];
 // Correct each triangle toward the outside under Babylon's normal convention.
 const centre=[0,record.h/3,0];
 for(let k=0;k<indices.length;k+=3){const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
  const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
  const cx=(positions[a]+positions[b]+positions[c])/3-centre[0],cy=(positions[a+1]+positions[b+1]+positions[c+1])/3-centre[1],cz=(positions[a+2]+positions[b+2]+positions[c+2])/3-centre[2];
  // Babylon LH normal is -cross(edge1,edge2).
  if(-(uy*vz-uz*vy)*cx-(uz*vx-ux*vz)*cy-(ux*vy-uy*vx)*cz<0)[indices[k+1],indices[k+2]]=[indices[k+2],indices[k+1]];
 }
 VertexData.ComputeNormals(positions,indices,normals);
 const mesh=new Mesh('exchange-'+record.id,scene),data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.applyToMesh(mesh);mesh.convertToFlatShadedMesh();return mesh;
}
export function barrelPlanes(record){
 const profile=barrelProfile(record),planes=[[0,0,1,record.d/2],[0,0,-1,record.d/2],[0,-1,0,0]];
 for(let i=0;i<profile.length-1;i++){const [x,y]=profile[i],[xx,yy]=profile[i+1],slope=(yy-y)/(xx-x);planes.push([-slope,1,0,y-slope*x]);}
 return planes;
}

// Code-owned right-triangular prism: a solid incline (a loading ramp). The base
// sits at local y=0 and the top edge is h high on the side named by `rise`
// ('+z', '-z', '+x' or '-x'). Like the gable and the barrel it is one convex
// hull built from the rendered vertices: the visible slope is the physical slope.
const WEDGE_RISES=Object.freeze(['+z','-z','+x','-x']);
export function wedgeCorners({w,h,d,rise='+z'}){
 if(!WEDGE_RISES.includes(rise))throw Error('Unknown wedge rise');
 // Canonical: low edge at -z, high edge at +z. Other rises rotate the footprint.
 const along=rise.endsWith('z')?d:w,across=rise.endsWith('z')?w:d,sign=rise.startsWith('+')?1:-1;
 const canonical=[[-across/2,0,-along/2],[across/2,0,-along/2],[-across/2,0,along/2],[across/2,0,along/2],[-across/2,h,along/2],[across/2,h,along/2]];
 return canonical.map(([a,y,l])=>rise.endsWith('z')?[a,y,sign*l]:[sign*l,y,a]);
}
export function wedgePlanes(record){
 const {w,h,d,rise='+z'}=record,along=rise.endsWith('z')?d:w,sign=rise.startsWith('+')?1:-1,k=h/along;
 // Slope plane: y <= h/2 + k*sign*(coordinate along the rise).
 const slope=rise.endsWith('z')?[0,1,-sign*k,h/2]:[-sign*k,1,0,h/2];
 return [[1,0,0,w/2],[-1,0,0,w/2],[0,0,1,d/2],[0,0,-1,d/2],[0,-1,0,0],slope];
}
export function wedgeMesh(record,scene){
 const corners=wedgeCorners(record),faces=[[0,1,3,2],[2,3,5,4],[0,4,5,1],[0,2,4],[1,5,3]],positions=[],normals=[],indices=[];
 const centre=corners.reduce((sum,p)=>sum.map((v,i)=>v+p[i]/corners.length),[0,0,0]);
 for(const face of faces){
  const [a,b,c]=face.map(i=>corners[i]),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  // Geometric outward normal, independent of the listed corner order.
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const length=Math.hypot(...n);n=n.map(x=>x/length);
  if(n[0]*(a[0]-centre[0])+n[1]*(a[1]-centre[1])+n[2]*(a[2]-centre[2])<0)n=n.map(x=>-x);
  const start=positions.length/3;
  for(const i of face){positions.push(...corners[i]);normals.push(...n);}
  for(let i=1;i<face.length-1;i++){
   // Babylon's left-handed front face: -cross(edge1,edge2) must point outward.
   const p=corners[face[0]],q=corners[face[i]],r=corners[face[i+1]],e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],f=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];
   const cross=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],outward=-(cross[0]*n[0]+cross[1]*n[1]+cross[2]*n[2])>0;
   indices.push(start,outward?start+i:start+i+1,outward?start+i+1:start+i);
  }
 }
 // Flat faces are authored directly, so the draw stays indexed and no later
 // winding repair is needed (the gabled-roof defect came from repairing afterwards).
 const mesh=new Mesh('exchange-'+record.id,scene),data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.applyToMesh(mesh);return mesh;
}
