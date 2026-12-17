// A listener on the public Free Play course. Sport rules, the volume hints for
// the banks and the mill token are deliberately outside this evidence stream.
import {HavokPlugin,MeshBuilder,NullEngine,PhysicsAggregate,PhysicsShapeType,Scene,StandardMaterial,TransformNode,Vector3} from '@babylonjs/core';
import {COURTYARD_SKIP_PAD,COURTYARD_TARGETS} from './courtyard.js';
import {buildCourtyard} from './courtyard-scene.js';
import {collectDeliveryStepEvents,padImpulse} from './delivery-routes.js';
import {OPEN_TIMBER_SCENE,openTimberCard,outsideTimberRange} from './open-timber.js';
import {RAIL_RULES,chargeToSpeed} from './rail-golf-v02.js';
import {YARD_STATIONS,stationAim,stationMuzzle,stationRailPosition} from './stations.js';
import {TIMBER_FILM_NAMES,TIMBER_FILM_DIGEST} from './timber-film-geometry.js';
import {contactStrike,WORLDCRAFT_RESONANCE_HOLD} from './worldcraft-resonance.js';
import {createYardPresentationMaterials} from './yard-presentation.js';

const pieces=new Set([...TIMBER_FILM_NAMES,'skip-pad','landing-plane']);
// The three treads descend E5, C5, G4. Their separate stack bodies answer
// an octave below. Mill posts rise along the wall, leading to the two eaves.
// The low target disks have no pitch, unlike the actual overhead bell.
const pitches=Object.freeze({
  'skip-pad':69,
  'courtyard-bank-a-0':60, 'courtyard-bank-b-16':67,
  'courtyard-step-a-32':76, 'courtyard-step-b-48':72, 'courtyard-step-c-61':67,
  'courtyard-step-a-stack-33':64, 'courtyard-step-b-stack-49':60, 'courtyard-step-c-stack-62':55,
  'courtyard-mill-wall-89':48,
  'courtyard-mill-column-90':52, 'courtyard-mill-column-94':55, 'courtyard-mill-column-98':57,
  'courtyard-mill-column-102':60, 'courtyard-mill-column-106':62, 'courtyard-mill-column-110':64,
  'courtyard-mill-column-114':67, 'courtyard-mill-roof-118':74, 'courtyard-mill-roof-119':79,
  'courtyard-loading-platform-121':50,
  'courtyard-stack-body-122':55, 'courtyard-stack-body-155':57,
  'courtyard-stack-body-188':60, 'courtyard-stack-body-221':62,
  'courtyard-saw-carriage-256':52, 'courtyard-saw':69,
  'courtyard-bell-post-257':62, 'courtyard-bell-post-258':64,
  'courtyard-bell-beam-259':72, 'courtyard-mill-bell':81,
});

function validSetup(s) {
  return !!s && Object.keys(s).sort().join(',')==='carriageMode,charge,elevation,railIndex,yaw' &&
    ['gate','lumber'].includes(s.carriageMode) && Number.isInteger(s.railIndex) &&
    s.railIndex>=0 && s.railIndex<RAIL_RULES.railPositions.length &&
    [s.yaw,s.elevation,s.charge].every(Number.isFinite) &&
    s.yaw>=RAIL_RULES.minYaw && s.yaw<=RAIL_RULES.maxYaw &&
    s.elevation>=RAIL_RULES.minElevation && s.elevation<=RAIL_RULES.maxElevation &&
    s.charge>=0 && s.charge<=1;
}
function launch(setup) {
  if(!validSetup(setup))throw Error('Unsupported Timber launch.');
  const station=YARD_STATIONS[setup.carriageMode];
  return {station,rail:stationRailPosition(setup.railIndex,station),
    aim:stationAim(setup,station),muzzle:stationMuzzle(setup,station)};
}

// Free Play prefixes the common floor, tee and inactive target meshes with
// the current station. Their actual bodies are shared across both stations.
function pieceName(name) {
  const id=name.replace(/^free-(?:lumber|gate)-/,'');
  if(id==='rough')return 'ground';
  return id.replace(/-target$/,'');
}

// The swept point is the sphere centre, including on a rounded edge of
// the Minkowski expansion. Derive the contact normal from the nearest
// point of the actual box. The pad's kick still acts vertically.
function sweepNormal(piece,p) {
  if(piece==='landing-plane')return {x:0,y:1,z:0};
  if(piece!=='skip-pad')return null;
  const pad=COURTYARD_SKIP_PAD;
  const outside=(n,lo,hi)=>n-Math.min(hi,Math.max(lo,n));
  const x=outside(p.x,pad.x-pad.halfWidth,pad.x+pad.halfWidth);
  const y=outside(p.y,pad.minY,pad.maxY);
  const z=outside(p.z,pad.z-pad.halfDepth,pad.z+pad.halfDepth);
  const length=Math.hypot(x,y,z);
  return length>0?{x:x/length,y:y/length,z:z/length}:null;
}

export function createTimberObserver(recorder,thump) {
  const touches=new Map();
  let t, incoming, lastSound=-Infinity;
  return {
    beforeStep(time,velocity){t=time;incoming=velocity;},
    contact(name,event) {
      const piece=pieceName(name);
      recorder?.contact(piece,event,t,incoming);
      // Ordinary sound is its own decision. A solid, unscored brush can
      // sound. Persistent callbacks, inactive floors and missing data cannot.
      if(!thump||!piece.startsWith('courtyard-'))return;
      const previous=touches.get(piece);
      touches.set(piece,t);
      if(t-lastSound<.035 || t-previous<=WORLDCRAFT_RESONANCE_HOLD+1e-9)return;
      const {point,normalSpeed}=contactStrike(event,incoming);
      if(!point||normalSpeed===null||normalSpeed<.6)return;
      lastSound=t;
      thump(.28+.72*Math.min(normalSpeed/22,1));
    },
    sweep(event,velocity) {
      // The actual trigger and first-kiss plane use a swept sphere centre.
      // Sample the pad velocity directly before the kick.
      const pad=event.kind==='boost',piece=pad?'skip-pad':'landing-plane';
      recorder?.contact(piece,
        {kind:'sweep',normal:sweepNormal(piece,event.point),point:event.point},
        t+event.amount/120,pad?velocity:incoming);
    },
  };
}

// Independent silent verification using the same authored bodies and fixed
// solver clock as the game. No collision proxy imported from the recording.
function solve(setup,havok,recorder) {
  const {aim,muzzle}=launch(setup);
  const card=openTimberCard(setup.carriageMode);
  const engine=new NullEngine(),scene=new Scene(engine),bodies=[];
  try{
    scene.enablePhysics(new Vector3(0,-RAIL_RULES.gravity,0),new HavokPlugin(true,havok));
    const physics=scene.getPhysicsEngine();
    physics.setTimeStep(1/120);
    physics.setSubTimeStep(1000/120);
    const material=new StandardMaterial('proof',scene);
    const materials=Object.fromEntries(['timber','brick','machine','bark','sand','steel','amber','boost'].map(k=>[k,material]));
    Object.assign(materials,createYardPresentationMaterials(scene,materials));
    function solid(mesh,shape,x,y,z,friction,restitution) {
      mesh.position.set(x,y,z);
      bodies.push(new PhysicsAggregate(mesh,shape,{mass:0,friction,restitution},scene));
    }
    solid(MeshBuilder.CreateBox('ground',{width:card.courseWidth,height:1,depth:card.courseLength+42},scene),
      PhysicsShapeType.BOX,0,-.5,(card.courseLength+8)/2,.8,.1);
    solid(MeshBuilder.CreateBox('tee',{width:13,height:.34,depth:7.5},scene),
      PhysicsShapeType.BOX,0,.16,-.5,.9,.06);
    for(const target of COURTYARD_TARGETS){
      solid(MeshBuilder.CreateCylinder(target.id,{height:.16,diameter:target.radius*2,tessellation:64},scene),
        PhysicsShapeType.CYLINDER,target.x,.16,target.z,.74,.12);
    }
    buildCourtyard(scene,new TransformNode('proof',scene),materials,{addShadowCaster(){}},b=>bodies.push(b),card,OPEN_TIMBER_SCENE);
    const ball=MeshBuilder.CreateSphere('round',{diameter:2*RAIL_RULES.projectileRadius,segments:12},scene);
    ball.position.set(muzzle.x,muzzle.y,muzzle.z);
    const round=new PhysicsAggregate(ball,PhysicsShapeType.SPHERE,{mass:RAIL_RULES.projectileMass,friction:.28,restitution:.38},scene);
    bodies.push(round);
    const body=round.body, observer=createTimberObserver(recorder);
    body.setCollisionCallbackEnabled(true);
    body.getCollisionObservable().add(e=>{
      const other=e.collider===body?e.collidedAgainst:e.collider;
      observer.contact(other.transformNode.name,e);
    });
    body.applyImpulse(new Vector3(aim.x,aim.y,aim.z).scale(chargeToSpeed(setup.charge)*RAIL_RULES.projectileMass),ball.position);
    recorder.start(setup,body.getLinearVelocity());
    const tags=[];
    let previous=ball.position.clone(),t=0;
    while(t<=13){
      observer.beforeStep(t,body.getLinearVelocity());
      physics._step(1/120);
      t+=1/120;
      const p=ball.position.clone();
      for(const e of collectDeliveryStepEvents(previous,p,card,tags)){
        const velocity=body.getLinearVelocity();
        if(e.kind==='first-kiss'){
          observer.sweep(e,velocity);
          recorder.step(t,p,velocity);
          return recorder.end('first-ground-contact');
        }
        if(e.kind==='boost'&&velocity.y<0){
          observer.sweep(e,velocity);
          tags.push('boost');
          const kick=padImpulse(velocity,card);
          body.applyImpulse(new Vector3(kick.x,kick.y,kick.z),p);
          break;
        }
      }
      recorder.step(t,p,body.getLinearVelocity());
      if(outsideTimberRange(card,p,t))return recorder.end(t>13?'time-limit':'out-of-bounds');
      previous=p;
    }
    throw Error('Timber passed its flight limit.');
  }finally{
    for(const b of bodies)b.dispose();
    scene.dispose();
    engine.dispose();
  }
}

export const TIMBER_MUSIC=Object.freeze({
  world:'timber',layout:'timber-free-v1',pitchMap:'timber-pentatonic-v1',
  geometry:Object.freeze({authority:'open-timber-courtyard-v1',sha256:TIMBER_FILM_DIGEST,
    skipPad:COURTYARD_SKIP_PAD,landingHeight:RAIL_RULES.landingHeight}),
  opening:Object.freeze({carriageMode:'lumber',railIndex:1,yaw:0,elevation:30,charge:.46}),
  validPiece:piece=>pieces.has(piece),
  pitch:piece=>Object.hasOwn(pitches,piece)?pitches[piece]:null,
  validSetup,launch,solve,sweepNormal,
});
