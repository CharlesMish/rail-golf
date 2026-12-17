import {Mesh,VertexData,MeshBuilder,PhysicsAggregate,PhysicsShapeType,Color3,StandardMaterial} from '@babylonjs/core';
import {barrelProfile} from './architectural-forms.js';
import {createResonanceEar,contactStrike,WORLDCRAFT_SCALE} from './worldcraft-resonance.js';
import {WORLDCRAFT_CATALOG} from './worldcraft-model.js';
import {WORLDCRAFT_CONTACTS} from './worldcraft-scene.js';
import {exchangeSegment} from './places-architecture.js';
import {RAIL_RULES} from './rail-golf-v02.js';

// Separately versioned geometry. Not a Worldcraft prefab and not an Instrument
// Foundry v1 kind. Ten facets, the canopy's circular-segment profile, and the
// bank's or the block's existing coefficients. No author-supplied mesh or
// restitution. The visible triangles are the collision triangles.
export const RECEIVING_ARC_FORMAT='rail-golf-receiving-arc';
export const RECEIVING_ARC_VERSION=1;
export const RECEIVING_ARC=Object.freeze({
  segments:10,chord:12,height:7,sagitta:2.5,back:1,zChord:28,
});
const SHAPES=['bulge','flat','cup','damped'];
const profileOf=()=>barrelProfile({w:RECEIVING_ARC.chord,h:RECEIVING_ARC.sagitta,segments:RECEIVING_ARC.segments});
const radiusOf=()=>{const {chord:w,sagitta:h}=RECEIVING_ARC;return (w*w/4+h*h)/(2*h);};

function orientOutward(positions,indices,centre){
  for(let k=0;k<indices.length;k+=3){
    const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
    const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2];
    const vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
    const cx=(positions[a]+positions[b]+positions[c])/3-centre[0],cy=(positions[a+1]+positions[b+1]+positions[c+1])/3-centre[1],cz=(positions[a+2]+positions[b+2]+positions[c+2])/3-centre[2];
    if(-(uy*vz-uz*vy)*cx-(uz*vx-ux*vz)*cy-(ux*vy-uy*vx)*cz<0)[indices[k+1],indices[k+2]]=[indices[k+2],indices[k+1]];
  }
}
function finishMesh(name,positions,indices,centre,scene){
  orientOutward(positions,indices,centre);
  const normals=[];VertexData.ComputeNormals(positions,indices,normals);
  const mesh=new Mesh(name,scene),data=new VertexData();
  data.positions=positions;data.indices=indices;data.normals=normals;data.applyToMesh(mesh);
  mesh.convertToFlatShadedMesh();return mesh;
}

/** Local bulge: chord on z=0, crown toward -z, extruded from y=0 to height. */
export function bulgeGeometry(){
  const profile=profileOf(),n=profile.length,{height}=RECEIVING_ARC,positions=[],indices=[];
  for(const y of [0,height])for(const [x,rise] of profile)positions.push(x,y,-rise);
  for(let i=1;i<n-1;i++){indices.push(0,i,i+1);indices.push(n,n+i+1,n+i);}
  for(let i=0;i<n-1;i++)indices.push(i,i+1,n+i+1,i,n+i+1,n+i);
  indices.push(0,n-1,2*n-1,0,2*n-1,n);
  return {positions,indices,centre:[0,height/2,-RECEIVING_ARC.sagitta/3]};
}
/** Local cup: wings toward -z, center recessed to z=0, solid back at +back. Concave. */
export function cupGeometry(){
  const profile=profileOf(),n=profile.length,{height,sagitta,back}=RECEIVING_ARC,positions=[],indices=[];
  const left=profile[0][0],right=profile[n-1][0];
  for(const y of [0,height])for(const [x,rise] of profile)positions.push(x,y,-sagitta+rise);
  const base=positions.length/3;
  positions.push(left,0,back,right,0,back,right,height,back,left,height,back);
  for(let i=0;i<n-1;i++)indices.push(i,n+i,i+1,i+1,n+i,n+i+1);
  indices.push(base,base+3,base+2,base,base+2,base+1);
  for(let i=1;i<n-1;i++)indices.push(0,i,i+1);
  indices.push(0,n-1,base+1,0,base+1,base);
  for(let i=1;i<n-1;i++)indices.push(n,n+i+1,n+i);
  indices.push(n,2*n-1,base+2,n,base+2,base+3);
  indices.push(0,n,base+3,0,base+3,base);
  indices.push(n-1,base+1,base+2,n-1,base+2,2*n-1);
  return {positions,indices,centre:[0,height/2,back/2]};
}
export function arcBounds(shape){
  if(!SHAPES.includes(shape))throw Error('Unknown receiving arc');
  const {chord,height,sagitta,back,zChord}=RECEIVING_ARC;
  const depth=shape==='cup'?sagitta+back:sagitta;
  const minZ=zChord-sagitta,maxZ=shape==='cup'?zChord+back:zChord;
  return {chord,height,depth,minZ,maxZ,centerZ:(minZ+maxZ)/2};
}
export function arcPlanes(shape){
  const {chord,height,sagitta}=RECEIVING_ARC,profile=profileOf();
  if(shape==='flat'||shape==='damped'){
    const b=arcBounds(shape);
    return [[1,0,0,chord/2],[-1,0,0,chord/2],[0,1,0,height],[0,-1,0,0],[0,0,1,b.maxZ],[0,0,-1,-b.minZ]];
  }
  if(shape==='bulge'){
    const planes=[[0,-1,0,0],[0,1,0,height],[0,0,1,RECEIVING_ARC.zChord]];
    for(let i=0;i<profile.length-1;i++){
      const [x,rise]=profile[i],[xx,rr]=profile[i+1];
      const z=-rise+RECEIVING_ARC.zChord,zz=-rr+RECEIVING_ARC.zChord;
      const ex=xx-x,ez=zz-z,len=Math.hypot(ex,ez)||1;
      // Outward is away from the circle center, which sits behind the chord.
      const nx=ez/len,nz=-ex/len,midX=(x+xx)/2,midZ=(z+zz)/2;
      const centerZ=-sagitta+radiusOf()+RECEIVING_ARC.zChord;
      const sign=nx*(midX-0)+nz*(midZ-centerZ)>=0?1:-1;
      planes.push([sign*nx,0,sign*nz,sign*nx*midX+sign*nz*midZ]);
    }
    return planes;
  }
  const b=arcBounds('cup'),planes=[[0,-1,0,0],[0,1,0,height],[0,0,1,b.maxZ],[-1,0,0,chord/2],[1,0,0,chord/2]];
  for(let i=0;i<profile.length-1;i++){
    const [x,rise]=profile[i],[xx,rr]=profile[i+1];
    const z=-sagitta+rise+RECEIVING_ARC.zChord,zz=-sagitta+rr+RECEIVING_ARC.zChord;
    const ex=xx-x,ez=zz-z,len=Math.hypot(ex,ez)||1,nx=ez/len,nz=-ex/len,midX=(x+xx)/2,midZ=(z+zz)/2;
    // The cup's material is behind the front. Outward points toward the tee, away from the interior.
    const interiorZ=RECEIVING_ARC.zChord+RECEIVING_ARC.back/2;
    const sign=nx*midX+nz*(midZ-interiorZ)>=0?1:-1;
    planes.push([sign*nx,0,sign*nz,sign*nx*midX+sign*nz*midZ]);
  }
  return planes;
}
export function arcMeshData(shape){
  if(shape!=='bulge'&&shape!=='cup')throw Error('Unknown receiving prism');
  const made=shape==='cup'?cupGeometry():bulgeGeometry();
  const indices=made.indices.slice();
  orientOutward(made.positions,indices,made.centre);
  return {positions:made.positions,indices,centre:made.centre};
}
function buildPrism(shape,scene){
  const made=arcMeshData(shape);
  const mesh=finishMesh('worldcraft-object-bend',made.positions,made.indices,made.centre,scene);
  mesh.position.z=RECEIVING_ARC.zChord;
  if(mesh.material)mesh.material.backFaceCulling=true;
  return mesh;
}

// Catalog plates, not a new width. They sit on the return, clear of the wall by many ball diameters.
export const BEND_PLATES=Object.freeze([
  Object.freeze({id:'west',x:-7,z:14,degree:0,material:'metal'}),
  Object.freeze({id:'east',x:7,z:14,degree:4,material:'metal'}),
]);
const ACOUSTIC={objects:[
  {id:'bend',kind:'bank',voice:{material:'timber',degree:1}},
  ...BEND_PLATES.map(plate=>({id:plate.id,kind:'plate',voice:{material:plate.material,degree:plate.degree}})),
]};
export function bendLayout(shape){
  if(!SHAPES.includes(shape))throw Error('Unknown receiving arc');
  return `playgrounds-receiving-arc-${shape}-v1`;
}
function paint(scene,name,rgb){
  const material=new StandardMaterial(`receiving-${name}`,scene);
  material.diffuseColor=Color3.FromArray(rgb);material.specularColor=new Color3(.05,.04,.03);material.backFaceCulling=true;
  return material;
}
export function buildReceivingArc(scene,root,_materials,shadows,{shape='bulge',plates=BEND_PLATES}={}){
  if(!SHAPES.includes(shape))throw Error('Unknown receiving arc');
  const bodies=[],meshes=[],casters=[],materials=[],ear=createResonanceEar();
  let incoming=null,disposed=false;
  const owned=paint(scene,shape,shape==='damped'?[.25,.13,.07]:shape==='flat'?[.55,.58,.6]:shape==='cup'?[.72,.5,.32]:[.64,.43,.25]);
  materials.push(owned);
  const groundMat=paint(scene,'ground',[.16,.2,.22]);materials.push(groundMat);
  const addBox=(id,size,position,mat,physics,metadata)=>{
    const mesh=MeshBuilder.CreateBox(id,size,scene);
    mesh.position.set(...position);mesh.parent=root;mesh.material=mat;mesh.receiveShadows=true;mesh.metadata=metadata;
    bodies.push(new PhysicsAggregate(mesh,PhysicsShapeType.BOX,physics,scene));meshes.push(mesh);
    if(!metadata?.rangeGround){shadows?.addShadowCaster(mesh);casters.push(mesh);}
    return mesh;
  };
  addBox('receiving-ground',{width:80,height:1,depth:120},[0,-.5,40],groundMat,WORLDCRAFT_CONTACTS.ground,{rangeGround:true});
  const bounds=arcBounds(shape),contact=shape==='damped'?WORLDCRAFT_CONTACTS.block:WORLDCRAFT_CONTACTS.bank;
  let bend;
  if(shape==='flat'||shape==='damped')bend=addBox('worldcraft-object-bend',{width:bounds.chord,height:bounds.height,depth:bounds.depth},[0,bounds.height/2,bounds.centerZ],owned,contact,{lineFeature:{id:'bend',kind:'range-timber',label:'BEND'}});
  else{
    bend=buildPrism(shape,scene);bend.parent=root;bend.material=owned;bend.receiveShadows=true;bend.material.backFaceCulling=true;
    bend.metadata={lineFeature:{id:'bend',kind:'range-timber',label:shape==='cup'?'CUP':'BEND'}};
    bodies.push(new PhysicsAggregate(bend,shape==='cup'?PhysicsShapeType.MESH:PhysicsShapeType.CONVEX_HULL,contact,scene));
    meshes.push(bend);shadows?.addShadowCaster(bend);casters.push(bend);
  }
  const plateMat=paint(scene,'plate',[.74,.78,.81]);materials.push(plateMat);
  const plate=WORLDCRAFT_CATALOG.plate;
  for(const side of plates)addBox(`worldcraft-object-${side.id}`,{width:plate.width,height:plate.height,depth:plate.depth},[side.x,plate.centerY,side.z],plateMat,WORLDCRAFT_CONTACTS.plate,{lineFeature:{id:side.id,kind:'range-metal',label:side.id.toUpperCase()}});
  const layout=bendLayout(shape);
  return {meshes,bodies,bend,shape,ear,
    environment:{snapshot:()=>({layout}),restore(state){if(!state||Object.keys(state).length!==1||state.layout!==layout)throw Error('Different receiving-arc geometry.');},reset(){}},
    onLaunch(){ear.begin();incoming=null;},
    beforeStep(flight){const v=flight?.aggregate.body.getLinearVelocity();incoming=v?{x:v.x,y:v.y,z:v.z}:null;},
    contact(other,_point,flight,event){const velocity=flight?.aggregate.body.getLinearVelocity(),strike=contactStrike(event,incoming);ear.hear({body:other?.transformNode.name,time:flight.elapsed,speed:velocity?.length()??0,...strike,world:ACOUSTIC,dynamics:'normal-speed'});return null;},
    resonance:()=>ear.snapshot(),
    diagnostics(){return {shape,staticBodies:bodies.length,worldMeshes:meshes.length,shadowCasters:casters.length,physicalOnsets:ear.snapshot().sounds,contract:`${RECEIVING_ARC_FORMAT}-v${RECEIVING_ARC_VERSION}`};},
    dispose(){if(disposed)return;disposed=true;for(const b of bodies)b.dispose();for(const m of casters)shadows?.removeShadowCaster(m);for(const m of meshes)m.dispose();for(const m of materials)m.dispose();},
  };
}
export function bendSolids(shape){
  const b=arcBounds(shape),plate=WORLDCRAFT_CATALOG.plate;
  return [
    {shape:'box',x:0,y:b.height/2,z:b.centerZ,w:b.chord,h:b.height,d:b.depth},
    ...BEND_PLATES.map(side=>({shape:'box',x:side.x,y:plate.centerY,z:side.z,w:plate.width,h:plate.height,d:plate.depth})),
  ];
}
export function bendViewClear(ball,camera,shape){
  return bendSolids(shape).every(solid=>exchangeSegment(ball,camera,solid,.08)===null);
}
export function bendFlightFrame(frame,ball,shape){
  if(bendViewClear(ball,frame.position,shape))return {...frame,target:{x:ball.x,y:ball.y,z:ball.z}};
  let chosen=null,best=Infinity;
  for(const height of [6,12,18])for(let i=0;i<12;i++){
    const a=i*Math.PI/6,p={x:ball.x+Math.cos(a)*12,y:ball.y+height,z:ball.z+Math.sin(a)*12};
    if(!bendViewClear(ball,p,shape))continue;
    const cost=Math.hypot(p.x-frame.position.x,p.y-frame.position.y,p.z-frame.position.z);
    if(cost<best){chosen=p;best=cost;}
  }
  return {...frame,position:chosen??{x:ball.x,y:ball.y+12,z:ball.z-8},target:{x:ball.x,y:ball.y,z:ball.z}};
}
function configFor(shape){
  const noun=shape==='flat'?'Flat wall':shape==='cup'?'Recessed cup':shape==='damped'?'Dull flat wall':'Faceted bow';
  return {id:`receiving-arc-${shape}`,title:'The receiving bow',subtitle:noun,
    brief:'One upright receiving wall stands across the apron. Its facets are the collision surface. Try a direct strike, then a shot toward either edge. Dark ground ends the flight. This study keeps its own physical lines. It is not an Instrument Foundry import, and it does not play a recorded Performance Film.',
    defaultSetup:{railIndex:1,yaw:4,elevation:16,charge:.55},defaultPowerMode:'set',openInSurvey:false,overviewFlight:false,
    playground:{layout:bendLayout(shape),validateEnvironment:state=>Boolean(state&&Object.keys(state).length===1&&state.layout===bendLayout(shape))},
    station:()=>({id:'gate',label:'Receiving apron',x:0,y:0,z:0,yaw:0}),
    bounds:{minX:-36,maxX:36,minZ:-16,maxZ:80,minY:-8,maxY:48},
    survey:{position:[-24,22,-6],target:[0,3,24]},
    flightPresentation:{
      desired:ball=>({position:{x:ball.x-8,y:ball.y+6,z:ball.z-10},target:{x:ball.x,y:ball.y,z:ball.z}}),
      constrain:(frame,ball)=>bendFlightFrame(frame,ball,shape),
      terminalLabel:r=>!r?'':r.reason==='first-ground-contact'?`Reached the dark ground at ${r.elapsed.toFixed(2)} s.`:`${r.reason.replaceAll('-',' ')} at ${r.elapsed.toFixed(2)} s.`,
      indexHref:'/lab/instrument-foundry',
    },
    buildWorld:(...args)=>buildReceivingArc(...args,{shape}),
  };
}
export const RECEIVING_ARC_BULGE=Object.freeze(configFor('bulge'));
export const RECEIVING_ARC_FLAT=Object.freeze(configFor('flat'));
export const RECEIVING_ARC_CUP=Object.freeze(configFor('cup'));
export const RECEIVING_ARC_DAMPED=Object.freeze(configFor('damped'));
export const RECEIVING_ARC_CONFIGS=Object.freeze({bulge:RECEIVING_ARC_BULGE,flat:RECEIVING_ARC_FLAT,cup:RECEIVING_ARC_CUP,damped:RECEIVING_ARC_DAMPED});

// Ball-scale description of one facet. Not a claim that contact follows the circle.
export function facetClearance(){
  const {chord,segments,height}=RECEIVING_ARC,radius=radiusOf();
  const span=2*Math.asin(Math.min(1,(chord/2)/radius)),step=span/segments;
  const facetChord=2*radius*Math.sin(step/2),facetSagitta=facetChord*facetChord/(8*radius);
  return {radius,spanDegrees:span*180/Math.PI,stepDegrees:step*180/Math.PI,facetChord,facetSagitta,height,ballRadius:RAIL_RULES.projectileRadius,ballFitsOnFacet:facetChord/2>RAIL_RULES.projectileRadius,noteScale:WORLDCRAFT_SCALE[1].name,bankRestitution:WORLDCRAFT_CATALOG.bank.restitution,blockRestitution:WORLDCRAFT_CATALOG.block.restitution};
}
