// The closed, unmodified Free Play set. Serial suffixes distinguish members
// sharing a name (roof leaves, mill columns, lumber bays). The first five
// bodies are normalized across the two stations. The pad is a swept volume.
// Tested against both live courtyard builds, without spawning a scene for Film.
import {COURTYARD_TARGETS,COURTYARD_SKIP_PAD} from './courtyard.js';
import {OPEN_TIMBER_CARDS} from './open-timber.js';
import {CASCADE_STEPS} from './lumber-cascade.js';

function layout(){
  const parts=[],card=OPEN_TIMBER_CARDS[0];
  function box(id,x,y,z,w,h,d,yaw=0,roll=0){
    parts.push({id,shape:'box',x,y,z,w,h,d,yaw,roll});
  }
  function drum(id,x,y,z,h,lower,upper,segments,roll=0){
    parts.push({id,shape:'drum',x,y,z,h,lower,upper,segments,roll});
  }
  box('ground',0,-.5,(card.courseLength+8)/2,card.courseWidth,1,card.courseLength+42);
  box('tee',0,.16,-.5,13,.34,7.5);
  for(const {id,x,z,radius} of COURTYARD_TARGETS)drum(id,x,.16,z,.16,radius,radius,64);
  card.banks.forEach((b,i)=>box('courtyard-'+b.id+'-'+[0,16][i],b.x,(b.minY+b.maxY)/2,b.z,
    2*b.halfWidth,b.maxY-b.minY,2*b.halfDepth,b.yaw*Math.PI/180));
  CASCADE_STEPS.forEach(({id,x,z,top,width,depth},i)=>{
    const serial=[32,48,61][i];
    box('courtyard-'+id+'-'+serial,x,top-.4,z,width,.8,depth);
    box('courtyard-'+id+'-stack-'+(serial+1),x,(top-.8)/2,z,width,top-.8,depth);
  });
  box('courtyard-mill-wall-89',-35,7,104,18,14,54);
  for(let i=0;i<7;i++)box('courtyard-mill-column-'+(90+4*i),-25.8,8,79+8*i,.65,16,.65);
  for(const side of [-1,1])box('courtyard-mill-roof-'+(side<0?118:119),-35+side*5.1,16,104,12,.45,57,0,side*-.37);
  box('courtyard-loading-platform-121',-28,.55,63,15,1.1,17);
  for(let i=0;i<4;i++)box('courtyard-stack-body-'+(122+33*i),33+i%2*8,2,60+22*i,5.8,4,12);
  box('courtyard-saw-carriage-256',-19.5,1,110,5,1.6,7);
  drum('courtyard-saw',-19.5,3,110,.16,2.5,2.5,40,Math.PI/2);
  box('courtyard-bell-post-257',-9,8,159,.8,16,.8);
  box('courtyard-bell-post-258',9,8,159,.8,16,.8);
  box('courtyard-bell-beam-259',0,15.6,159,20,.9,1);
  drum('courtyard-mill-bell',0,13.8,159,2.6,1.4,.5,24);
  const p=COURTYARD_SKIP_PAD;
  box('skip-pad',p.x,.35,p.z,2*p.halfWidth,.3,2*p.halfDepth);
  return Object.freeze(parts.map(Object.freeze));
}

export const TIMBER_FILM_PARTS=layout();
export const TIMBER_FILM_NAMES=Object.freeze(TIMBER_FILM_PARTS.filter(p=>p.id!=='skip-pad').map(p=>p.id));
// SHA-256 of the canonical descriptor JSON. The Film test pins this to the
// authored geometry and checks every generated vertex against the yard.
export const TIMBER_FILM_DIGEST='04bb983e30a9189f85f09f1742f1364304410c5dc3ed53a61f3c6ad28a950c10';
