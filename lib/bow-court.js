import {Mesh,VertexData,MeshBuilder,PhysicsAggregate,PhysicsShapeType,Color3,StandardMaterial} from '@babylonjs/core';
import {RECEIVING_ARC,arcMeshData,arcBounds} from './receiving-arc.js';
import {createResonanceEar,contactStrike,scheduleImpact} from './worldcraft-resonance.js';
import {WORLDCRAFT_CATALOG,worldcraftPose,worldcraftBox} from './worldcraft-model.js';
import {WORLDCRAFT_CONTACTS} from './worldcraft-scene.js';
import {exchangeSegment} from './places-architecture.js';

// Bow Court: a separately versioned geometry study built around the Receiving Bow.
// Not a Worldcraft prefab, not an Instrument Foundry v1 kind, and not a Performance
// Film source. The bow is the receiving-arc contract's code-owned ten-facet convex
// hull, unchanged. Every other piece is an existing catalog box with catalog
// coefficients. Nothing here is an author mesh or an author restitution.
export const BOW_COURT_FORMAT='rail-golf-bow-court';
export const BOW_COURT_VERSION=1;

const piece=(id,kind,x,z,yaw,material,degree,extra={})=>Object.freeze({id,kind,x,z,yaw,voice:Object.freeze({material,degree}),...extra});
// The bow keeps the receiving-arc study's voice and the two plates keep theirs,
// so the owner-positive D then A answer is the same first relationship.
export const BOW_COURT_LAYOUTS=Object.freeze({
 // Grok's study, as a control: bow and two near plates.
 study:Object.freeze([
  piece('west','plate',-7,14,0,'metal',0),
  piece('east','plate',7,14,0,'metal',4),
 ]),
 // The court: a timber bank on each side, turned toward the bow, catches the
 // returns the outer facets throw wide. Which facet the ball strikes decides
 // which of four receivers answers. A floor in front of the crown was measured
 // and rejected: it intercepted the approach and halved the other answers.
 court:Object.freeze([
  piece('west','plate',-7,14,0,'metal',0),
  piece('east','plate',7,14,0,'metal',4),
  piece('west-outer','bank',-17,17,60,'timber',2),
  piece('east-outer','bank',17,17,-60,'timber',3),
 ]),
});
export const BOW_COURT_BOW=Object.freeze({id:'bend',kind:'bank',voice:Object.freeze({material:'timber',degree:1})});

export function bowCourtLayout(layout){
 const pieces=BOW_COURT_LAYOUTS[layout];
 if(!pieces)throw Error('Unknown bow court layout');
 return `bow-court-${layout}-v${BOW_COURT_VERSION}`;
}
export function bowCourtAcoustics(layout){
 return {objects:[BOW_COURT_BOW,...BOW_COURT_LAYOUTS[layout]].map(p=>({id:p.id,kind:p.kind,voice:p.voice}))};
}

/** Pitched live voice through the existing impact synthesis. Implements the
 * playground audio interface so SpatialLab can unlock and mute it. */
export function createBowCourtVoice({Context=globalThis.AudioContext??globalThis.webkitAudioContext}={}){
 let ctx=null,enabled=true,disposed=false,played=0;
 return {
  setEnabled(value){enabled=Boolean(value);if(!enabled&&ctx?.state==='running')void ctx.suspend?.();if(enabled&&ctx?.state==='suspended')void ctx.resume?.();},
  unlock(){if(disposed||!Context)return false;try{ctx??=new Context();if(ctx.state==='suspended')void ctx.resume();return true;}catch{return false;}},
  chargeStart(){},chargeUpdate(){},chargeStop(){},launch(){},contact(){},terminal(){},
  note(impact){if(disposed||!enabled||!ctx||ctx.state!=='running'||!(impact?.gain>0))return false;scheduleImpact(ctx,ctx.currentTime+.005,impact);played++;return true;},
  played:()=>played,
  dispose(){if(disposed)return;disposed=true;const closing=ctx;ctx=null;if(closing&&closing.state!=='closed')void closing.close?.().catch?.(()=>{});},
 };
}

function paint(scene,name,rgb){
 const material=new StandardMaterial(`bow-court-${name}`,scene);
 material.diffuseColor=Color3.FromArray(rgb);material.specularColor=new Color3(.05,.04,.03);material.backFaceCulling=true;
 return material;
}
function bowMesh(scene){
 const made=arcMeshData('bulge'),mesh=new Mesh('worldcraft-object-bend',scene),data=new VertexData(),normals=[];
 VertexData.ComputeNormals(made.positions,made.indices,normals);
 data.positions=made.positions;data.indices=made.indices;data.normals=normals;data.applyToMesh(mesh);
 mesh.convertToFlatShadedMesh();mesh.position.z=RECEIVING_ARC.zChord;
 return mesh;
}

export function buildBowCourt(scene,root,_materials,shadows,{layout='court',voice=null,pieces:override=null}={}){
 // override is for the measurement script's candidate comparisons only.
 const pieces=override??BOW_COURT_LAYOUTS[layout];if(!pieces)throw Error('Unknown bow court layout');
 const bodies=[],meshes=[],casters=[],materials=[],ear=createResonanceEar(),layoutId=bowCourtLayout(layout);
 const world={objects:[BOW_COURT_BOW,...pieces].map(p=>({id:p.id,kind:p.kind,voice:p.voice}))};
 let incoming=null,disposed=false;
 const add=(mesh,physics,shape=PhysicsShapeType.BOX,shadow=true)=>{mesh.parent=root;mesh.receiveShadows=true;bodies.push(new PhysicsAggregate(mesh,shape,physics,scene));meshes.push(mesh);if(shadow){shadows?.addShadowCaster(mesh);casters.push(mesh);}return mesh;};
 const timber=paint(scene,'timber',[.64,.43,.25]),metal=paint(scene,'metal',[.74,.78,.81]),ramp=paint(scene,'ramp',[.72,.56,.36]),ground=paint(scene,'ground',[.16,.2,.22]);
 materials.push(timber,metal,ramp,ground);
 const floor=MeshBuilder.CreateBox('bow-court-ground',{width:80,height:1,depth:120},scene);floor.position.set(0,-.5,40);floor.material=ground;floor.metadata={rangeGround:true};
 add(floor,WORLDCRAFT_CONTACTS.ground,PhysicsShapeType.BOX,false);
 const bow=bowMesh(scene);bow.material=timber;bow.metadata={lineFeature:{id:'bend',kind:'range-timber',label:'BOW'}};
 add(bow,WORLDCRAFT_CONTACTS.bank,PhysicsShapeType.CONVEX_HULL);
 for(const record of pieces){
  const prefab=WORLDCRAFT_CATALOG[record.kind],pose=worldcraftPose(record);
  const mesh=MeshBuilder.CreateBox(`worldcraft-object-${record.id}`,{width:prefab.width,height:prefab.height,depth:prefab.depth},scene);
  mesh.position.set(record.x,pose.centerY,record.z);mesh.rotation.set(pose.pitch*Math.PI/180,record.yaw*Math.PI/180,0);
  mesh.material=record.kind==='ramp'?ramp:record.voice.material==='metal'?metal:timber;
  mesh.metadata={lineFeature:{id:record.id,kind:`range-${record.voice.material}`,label:record.id.toUpperCase()}};
  add(mesh,WORLDCRAFT_CONTACTS[record.kind]);
 }
 return {meshes,bodies,ear,layout,audio:voice,
  environment:{snapshot:()=>({layout:layoutId}),restore(state){if(!state||Object.keys(state).length!==1||state.layout!==layoutId)throw Error('Different bow court geometry.');},reset(){}},
  onLaunch(){ear.begin();incoming=null;},
  beforeStep(flight){const v=flight?.aggregate.body.getLinearVelocity();incoming=v?{x:v.x,y:v.y,z:v.z}:null;},
  contact(other,_point,flight,event){
   const velocity=flight?.aggregate.body.getLinearVelocity(),strike=contactStrike(event,incoming);
   const impact=ear.hear({body:other?.transformNode.name,time:flight.elapsed,speed:velocity?.length()??0,...strike,world,dynamics:'normal-speed'});
   if(impact)voice?.note(impact);
   return null;
  },
  resonance:()=>ear.snapshot(),
  diagnostics(){return {layout,staticBodies:bodies.length,worldMeshes:meshes.length,shadowCasters:casters.length,physicalOnsets:ear.snapshot().sounds,pitchedNotesPlayed:voice?.played?.()??0,contract:`${BOW_COURT_FORMAT}-v${BOW_COURT_VERSION}`};},
  dispose(){if(disposed)return;disposed=true;voice?.dispose();for(const b of bodies)b.dispose();for(const m of casters)shadows?.removeShadowCaster(m);for(const m of meshes)m.dispose();for(const m of materials)m.dispose();},
 };
}

// Camera occlusion solids: the bow's bounds box plus each catalog piece's real oriented box.
export function bowCourtSolids(layout){
 const b=arcBounds('bulge');
 const solids=[{shape:'box',x:0,y:b.height/2,z:b.centerZ,w:b.chord,h:b.height,d:b.depth}];
 for(const record of BOW_COURT_LAYOUTS[layout]){
  const {corners}=worldcraftBox(record),lo=k=>Math.min(...corners.map(c=>c[k])),hi=k=>Math.max(...corners.map(c=>c[k]));
  solids.push({shape:'box',x:(lo('x')+hi('x'))/2,y:(lo('y')+hi('y'))/2,z:(lo('z')+hi('z'))/2,w:hi('x')-lo('x'),h:hi('y')-lo('y'),d:hi('z')-lo('z')});
 }
 return solids;
}
export function bowCourtFlightFrame(frame,ball,layout){
 const clear=p=>bowCourtSolids(layout).every(solid=>exchangeSegment(ball,p,solid,.08)===null);
 if(clear(frame.position))return {...frame,target:{x:ball.x,y:ball.y,z:ball.z}};
 let chosen=null,best=Infinity;
 for(const height of [6,12,18])for(let i=0;i<12;i++){
  const a=i*Math.PI/6,p={x:ball.x+Math.cos(a)*12,y:ball.y+height,z:ball.z+Math.sin(a)*12};
  if(!clear(p))continue;const cost=Math.hypot(p.x-frame.position.x,p.y-frame.position.y,p.z-frame.position.z);if(cost<best){chosen=p;best=cost;}
 }
 return {...frame,position:chosen??{x:ball.x,y:ball.y+12,z:ball.z-8},target:{x:ball.x,y:ball.y,z:ball.z}};
}

function configFor(layout){
 const court=layout==='court';
 return {id:`bow-court-${layout}`,title:'Bow Court',subtitle:court?'The court':'The study bow, for comparison',
  brief:court?'The Receiving Bow stands across the apron. A metal plate and, farther out, a timber wall wait on each side. The bow\'s facets are its collision surface. Dark ground ends the flight. Notes are the pitched impact voices.':'The Receiving Bow study\'s bow and two plates, with pitched impact voices, for comparison with the court.',
  defaultSetup:{railIndex:1,yaw:4,elevation:16,charge:.55},defaultPowerMode:'set',openInSurvey:false,overviewFlight:false,
  playground:{layout:bowCourtLayout(layout),validateEnvironment:state=>Boolean(state&&Object.keys(state).length===1&&state.layout===bowCourtLayout(layout))},
  station:()=>({id:'gate',label:'Bow apron',x:0,y:0,z:0,yaw:0}),
  bounds:{minX:-36,maxX:36,minZ:-16,maxZ:80,minY:-8,maxY:48},
  survey:{position:[-26,24,-8],target:[0,3,20]},
  flightPresentation:{
   // Slightly higher and wider than the yard default so both outer walls are in the launch view.
   launchFrame:frame=>({...frame,position:[frame.position[0],frame.position[1]+3.2,frame.position[2]-3],fov:frame.horizontal?1.05:.92}),
   desired:ball=>({position:{x:ball.x-8,y:ball.y+6,z:ball.z-10},target:{x:ball.x,y:ball.y,z:ball.z}}),
   constrain:(frame,ball)=>bowCourtFlightFrame(frame,ball,layout),
   terminalLabel:r=>!r?'':r.reason==='first-ground-contact'?`Reached the dark ground at ${r.elapsed.toFixed(2)} s.`:`${r.reason.replaceAll('-',' ')} at ${r.elapsed.toFixed(2)} s.`,
   indexHref:'/lab/counterline-playable',
  },
  buildWorld:(scene,root,materials,shadows)=>buildBowCourt(scene,root,materials,shadows,{layout,voice:typeof window==='undefined'?null:createBowCourtVoice()}),
 };
}
export const BOW_COURT=Object.freeze(configFor('court'));
export const BOW_COURT_STUDY=Object.freeze(configFor('study'));
export const BOW_COURT_CONFIGS=Object.freeze({court:BOW_COURT,study:BOW_COURT_STUDY});
