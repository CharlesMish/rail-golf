import {Color3, RawTexture, Texture, VertexBuffer, VertexData} from '@babylonjs/core';
import {equipment} from './line-equipment.js';

// Dusk in a mountain clearing. All the silhouette work lives in the workshop's
// existing unlit scenery batch, outside the 64 × 116 metre playing floor.
function dusk(meshes){
  const layer=role=>meshes.find(mesh=>mesh.metadata.role===role);
  const sky=layer('sky'), positions=sky.getVerticesData(VertexBuffer.PositionKind);
  const colors=[];
  for(let i=0;i<positions.length;i+=3){
    const height=positions[i+1]/300, blush=Math.max(0,(positions[i]*.3+positions[i+2])/315);
    const horizon=[.74+.24*blush,.804-.086*blush,.78-.23*blush];
    const t=Math.min(1,Math.abs(height)*2.7);
    colors.push(...horizon.map((c,k)=>c*(1-t)+[.15,.315,.47][k]*t),1);
  }
  sky.setVerticesData(VertexBuffer.ColorKind,colors);
  const tint=(role,color)=>{
    const layerMesh=layer(role), data=layerMesh.getVerticesData(VertexBuffer.ColorKind);
    for(let i=0;i<data.length;i+=4){
      const shade=.82+data[i+1]*.9;
      color.forEach((c,k)=>data[i+k]=c*shade);
    }
    layerMesh.setVerticesData(VertexBuffer.ColorKind,data);
  };
  tint('apron',[.156,.265,.289]);
  tint('forest',[.116,.233,.267]);

  const d=new VertexData();
  d.positions=[];d.colors=[];d.indices=[];d.normals=[];
  const face=(points,shade)=>{
    const start=d.positions.length/3;
    for(const point of points){d.positions.push(...point);d.colors.push(...shade,1);}
    for(let i=2;i<points.length;i++)d.indices.push(start,start+i-1,start+i);
  };
  const polar=(a,r,y)=>[Math.sin(a)*r,y,50+Math.cos(a)*r];
  const tau=2*Math.PI;
  const hills=[[186,35,[.588,.536,.554]],[155,21,[.341,.407,.483]],[127,11,[.21,.335,.393]]];
  for(const [radius,height,paint] of hills){
    const ridge=a=>polar(a,radius,height*(.92+.20*Math.sin(5*a+height)+.13*Math.cos(13*a)+.09*Math.sin(29*a+height)+.04*Math.cos(69*a)));
    for(let i=0;i<180;i++){
      const a=tau*i/180,b=tau*(i+1)/180;
      face([polar(a,radius,-4),polar(b,radius,-4),ridge(b),ridge(a)],paint);
    }
  }
  const disc=(x,y,z,r)=>{
    const rim=a=>[x+Math.sin(a)*r,y+Math.cos(a)*r,z];
    for(let i=0;i<40;i++)face([[x,y,z],rim(tau*i/40),rim(tau*(i+1)/40)],[1,.932,.722]);
  };
  disc(79,48,249,12);
  // Lit panes on the distant mill annex. The perimeter fence still marks
  // the end of the yard and every pane lies outside the playing floor.
  const glass=[1,.739,.411],sill=[.41,.28,.18];
  for(let j=0;j<3;j++){
    const x=-62+j*5,z=64.45;
    face([[x-.35,2,z],[x+2.75,2,z],[x+2.75,5.4,z],[x-.35,5.4,z]],sill);
    for(let i=0;i<2;i++){
      const left=x+i*1.35;
      face([[left,2.4,z-.04],[left+1.04,2.4,z-.04],[left+1.04,5,z-.04],[left,5,z-.04]],glass);
    }
  }
  for(const z of [67,70,80,83,86]){
    face([[-47.42,2,z],[-47.42,2,z+2],[-47.42,5.4,z+2],[-47.42,5.4,z]],sill);
    face([[-47.38,2.4,z+.27],[-47.38,2.4,z+1.73],[-47.38,5,z+1.73],[-47.38,5,z+.27]],glass);
  }
  // Fine lines of light across the water-colour sky.
  for(let i=0;i<32;i++){
    const x=205*Math.sin(i*17),y=41+15*Math.sin(i*9),w=12+7*Math.cos(i*7);
    face([[x-w,y,226],[x,y+.5,226],[x+w,y,226],[x,y-.24,226]],[.93,.81,.678]);
  }
  for(let i=0;i<260;i++){
    const a=i*tau/260, r=85+14*Math.cos(i*1.7), h=5+8*(1+Math.sin(i*9))*.5;
    const color=i%3?[.125,.248,.279]:[.16,.283,.307];
    for(let j=0;j<3;j++){
      const half=h*(.20-j*.033)/r;
      face([polar(a-half,r,j*h*.21),polar(a,r,h*(.55+j*.225)),polar(a+half,r,j*h*.21)],color);
    }
  }
  VertexData.ComputeNormals(d.positions,d.indices,d.normals);
  d.applyToMesh(layer('ridge'));
}

// Small, deterministic lacquer and inlay maps. The curved receiver prisms
// have no UVs, so the corners use the base finish, clear of inlays.
function finishMap(scene,width,height,paint){
  const pixels=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4;
    pixels.set(paint(x,y),i);pixels[i+3]=255;
  }
  const map=RawTexture.CreateRGBATexture(new Uint8Array(pixels.buffer),width,height,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE);
  map.anisotropicFilteringLevel=2;
  return map;
}
function resonator(metal){
  return (x,y)=>{
    const u=Math.min(x,127-x),v=Math.min(y,127-y),edge=Math.min(u,v);
    if(edge>0&&edge<4)return [56,56,60];
    if(edge===4||edge===7||Math.hypot(u-12,v-12)<2.5)return [244,197,122];
    const wave=Math.sin(y*2.7+Math.sin(x*.067+y*.22));
    const shade=.94+.025*Math.sin(y*5+x*4)+.05*wave-.12*Number(v===31||v===63);
    return (metal?[83,157,172]:[211,126,74]).map(value=>value*shade);
  };
}
function floor(x,y){
  const side=Math.min(x,255-x);
  if(side===6||side===25||side===27)return [166,138,91];
  if(side===5||side===7||side===26)return [24,43,58];
  if((side>7&&side<24)&&(y%16===0||(y%64<3&&side<22)))return [146,124,83];
  const seam=(x+16*Math.floor(y/32))%32===0||y%32===0;
  const grain=Math.sin(y*34+x*13)*2.2+Math.sin(x*7)*1.5;
  const light=grain+(side<25?-15:0)+(seam?-13:0);
  return [65+light,83+light,89+light];
}

export function counterlineFinish(scene,presentation,shadows,sky,sun){
  const {materials:m,meshes}=presentation;
  dusk(meshes);
  sky.intensity=.81;sky.diffuse=new Color3(.77,.88,1);sky.groundColor=new Color3(.28,.20,.21);
  sun.intensity=1.12;sun.diffuse=new Color3(1,.85,.69);
  let textureBytes=0;
  const paint=(material,map)=>{
    const {width,height}=map.getSize();
    textureBytes+=width*height*4;
    material.onDisposeObservable.addOnce(()=>map.dispose());
    material.diffuseColor=new Color3(.78,.77,.81);
    material.diffuseTexture=map;
  };
  paint(m.ground,finishMap(scene,256,512,floor));
  paint(m.bank,finishMap(scene,128,128,resonator(false)));
  paint(m.steel,finishMap(scene,128,128,resonator(true)));
  m.steel.diffuseColor=new Color3(.91,.95,.96);
  m.steel.emissiveColor=new Color3(.035,.104,.115);
  m.bank.emissiveColor=new Color3(.041,.018,.01);
  m.ramp.diffuseColor=new Color3(.68,.423,.23);
  m.machine.diffuseColor=new Color3(.066,.118,.16);
  // The presentation reports base-level texture bytes. The machine has
  // its own two materials, outside this scenery inventory.
  presentation.stats=Object.freeze({...presentation.stats,textureBytes,
    triangles:meshes.reduce((sum,m)=>sum+m.getTotalIndices()/3,0),
    vertices:meshes.reduce((sum,m)=>sum+m.getTotalVertices(),0),
  });
  return equipment(scene,shadows);
}
