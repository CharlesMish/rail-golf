// Draw a collection of flat-shaded faces as one mesh per moving part. No
// picking, physics, camera targets or contact metadata on these surfaces.
import { Mesh, VertexData, Color3 } from '@babylonjs/core';

export function batch(scene) {
  const positions=[],colors=[],indices=[],normals=[],swatches=new Map();
  // Front faces are clockwise in the left-handed Babylon scene. Supply a
  // point on the inside, so all axes (including reflected pairs) work.
  function face(points,colour,inside){
    const [a,b,c]=points;
    const u=b.map((v,i)=>v-a[i]), v=c.map((n,i)=>n-a[i]);
    let x=u[1]*v[2]-u[2]*v[1], y=u[2]*v[0]-u[0]*v[2], z=u[0]*v[1]-u[1]*v[0];
    const length=Math.hypot(x,y,z);
    if(length<1e-9)return;
    const flip=x*(inside[0]-a[0])+y*(inside[1]-a[1])+z*(inside[2]-a[2])>0;
    const scale=(flip?-1:1)/length;
    x*=scale;y*=scale;z*=scale;
    const first=positions.length/3;
    if(!swatches.has(colour))swatches.set(colour,Color3.FromHexString(colour));
    const rgb=swatches.get(colour);
    for(const p of points){
      positions.push(...p);colors.push(rgb.r,rgb.g,rgb.b,1);normals.push(x,y,z);
    }
    for(let i=1;i<points.length-1;i++){
      if(flip)indices.push(first,first+i,first+i+1);
      else indices.push(first,first+i+1,first+i);
    }
  }
  function finish(name,material,parent,shadows){
    const mesh=new Mesh(name,scene),data=new VertexData();
    Object.assign(data,{positions,indices,colors,normals});
    data.applyToMesh(mesh);
    mesh.material=material;
    mesh.parent=parent;
    mesh.isPickable=false;
    if(shadows)shadows.addShadowCaster(mesh);
    return mesh;
  }
  return {face,finish};
}
