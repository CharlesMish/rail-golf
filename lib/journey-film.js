// Film accepts already admitted YardRecordings and validated ChamberPhrase
// lines. These descriptions are for display only, never for playback/import.
import {barrelProfile,wedgeCorners} from './architectural-forms.js';
import {worldcraftBox} from './worldcraft-model.js';
import {curvedWorldVertices,curvedMeshData,isCurvedKind} from './curved-receiver.js';
import {prepareChamberPath,chamberPathAt} from './chamber-film.js';
import {CreateBoxVertexData} from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import {CreateCylinderVertexData} from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import {TIMBER_FILM_PARTS} from './timber-film-geometry.js';
import {autumnSolids} from './autumn-v3.js';
import {isVerifiedYardRecording} from './yard-recording.js';

const faces=[[0,4,6,2],[1,3,7,5],[0,2,3,1],[4,5,7,6],[2,6,7,3],[0,1,5,4]];
function corners({w,h,d,x,y,z}){
  return Array.from({length:8},(_,i)=>({
    x:x+(i&4?w:-w)/2, y:y+(i&2?h:-h)/2, z:z+(i&1?d:-d)/2,
  }));
}
function object(piece,vertices,polygons){
  const triangles=[];
  for(const polygon of polygons)for(let i=2;i<polygon.length;i++)triangles.push([polygon[0],polygon[i-1],polygon[i]]);
  return {piece,vertices,triangles};
}

export function exchangeFilmSolid(piece){
  const {x,y,z,w,h,d,shape}=piece;
  const place=([a,b,c])=>({x:x+a,y:y+b,z:z+c});
  if(shape==='box')return object(piece,corners(piece),faces);
  // A roof's authored y is its SOFFIT. A box's y is its centre.
  if(shape==='wedge')return object(piece,wedgeCorners(piece).map(place),[
    [0,1,3,2],[2,3,5,4],[0,4,5,1],[0,2,4],[1,5,3],
  ]);
  if(shape!=='barrel'&&shape!=='gable')throw Error('Unsupported Exchange shape.');
  const profile=shape==='barrel'?barrelProfile(piece):[[-w/2,0],[0,h],[w/2,0]];
  const n=profile.length;
  const vertices=[-d/2,d/2].flatMap(v=>profile.map(([a,b])=>place([a,b,v])));
  const side=profile.map((_,i)=>i);
  const polys=[side,side.map(i=>n+i),[0,n-1,2*n-1,n]];
  for(let i=1;i<n;i++)polys.push([i-1,n+i-1,n+i,i]);
  return object(piece,vertices,polys);
}

export function instrumentFilmSolid(piece){
  if(isCurvedKind(piece.kind)){
    const {indices}=curvedMeshData(piece.kind),polys=[];
    for(let i=0;i<indices.length;i+=3)polys.push(indices.slice(i,i+3));
    return object(piece,curvedWorldVertices(piece),polys);
  }
  return object(piece,worldcraftBox(piece).corners,faces);
}

// Closed, authored geometry only. The live yard validator admits the exact
// layout before display. The viewer never consumes a user-supplied mesh.
function indexed(piece,{positions,indices,colors},place){
  const vertices=[],triangles=[];
  for(let i=0;i<positions.length;i+=3)vertices.push(place(positions[i],positions[i+1],positions[i+2]));
  for(let i=0;i<indices.length;i+=3)triangles.push([indices[i],indices[i+1],indices[i+2]]);
  return {piece,vertices,triangles,colors};
}

function timberSolid(p){
  // Vertex builders only, with no Babylon scene or physics reconstruction.
  const data=p.shape==='box'?CreateBoxVertexData({width:p.w,height:p.h,depth:p.d}):
    CreateCylinderVertexData({height:p.h,diameterTop:2*p.upper,diameterBottom:2*p.lower,tessellation:p.segments});
  const c=Math.cos(p.yaw??0),s=Math.sin(p.yaw??0),a=Math.cos(p.roll),b=Math.sin(p.roll);
  return indexed({...p,yard:'timber'},data,(x,y,z)=>({
    x:p.x+c*(a*x-b*y)+s*z,y:p.y+b*x+a*y,z:p.z+c*z-s*(a*x-b*y),
  }));
}

function yardGeometry(take){
  if(!isVerifiedYardRecording(take))throw Error('Film needs a verified yard recording.');
  if(take.version===1)return {
    ground:exchangeFilmSolid(take.geometry.ground),
    objects:take.geometry.solids.map(exchangeFilmSolid),
  };
  if(take.version===2&&take.world==='timber'){
    const [ground,...objects]=TIMBER_FILM_PARTS.map(timberSolid);
    return {ground,objects};
  }
  if((take.version===2||take.version===3)&&take.world==='autumn'){
    const solids=autumnSolids().map(p=>indexed({yard:'autumn',id:p.id},p,(x,y,z)=>({x,y,z})));
    const ground=solids.find(o=>o.piece.id==='gravel');
    return {ground,objects:solids.filter(o=>o!==ground)};
  }
  throw Error('Unsupported architectural Film.');
}

export function journeyPanel(take) {
  const path=prepareChamberPath({
    points:take.path,terminal:{elapsed:take.elapsed},
    performance:{impacts:take.strikes},contacts:take.contacts.map(e=>({first:e.time,last:e.time})),
  });
  return {
    path,launch:take.launch,radius:take.radius,events:take.strikes,architecture:true,
    ...yardGeometry(take),
  };
}
export function companionPanel(line) {
  const world=line.worldSnapshot.world;
  if(world.rules?.target)throw Error('A moving target has no captured path.');
  const ground={shape:'box',id:'ground',x:0,y:-.5,z:50,w:64,h:1,d:116};
  const tee={shape:'box',id:'tee',x:0,y:.15,z:-1,w:24,h:.3,d:8};
  return {
    path:prepareChamberPath(line),launch:line.launch,radius:line.launch.radius,
    events:line.performance.impacts,architecture:false,
    ground:exchangeFilmSolid(ground),
    objects:[exchangeFilmSolid(tee),...world.objects.map(instrumentFilmSolid)],
  };
}

// One unchanging orthographic camera per take. Fit all receiving faces,
// the launch rail and every actual sphere centre. Ground may run offscreen.
export function projectJourney(panel,width,height) {
  const yard=panel.ground.piece.yard;
  const [azimuth,elevation]=yard==='timber'?[70,32]:yard==='autumn'?[54,29]:panel.architecture?[52,36]:[65,32];
  const yaw=azimuth*Math.PI/180,tilt=elevation*Math.PI/180;
  const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.sin(tilt),u=Math.cos(tilt);
  const basis=({x,y,z})=>({x:x*c+z*s,y:(x*s-z*c)*v-y*u,depth:(x*s-z*c)*u+y*v});
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  const fit=p=>{
    const {x,y}=basis(p);
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  };
  fit(panel.launch.rail);fit(panel.launch.muzzle);
  panel.path.points.forEach(fit);
  for(const solid of panel.objects)solid.vertices.forEach(fit);
  const scale=.89*Math.min(width/(r-l),height/(b-t));
  const X=(width-(r+l)*scale)/2,Y=(height-(b+t)*scale)/2;
  return {
    width,height,scale,
    screen:p=>{
      const q=basis(p);return {x:q.x*scale+X,y:q.y*scale+Y,depth:q.depth};
    },
    world:(x,y,d)=>{
      const a=(x-X)/scale,b=(y-Y)/scale,f=b*v+d*u;
      return {x:c*a+s*f,y:v*d-u*b,z:s*a-c*f};
    },
  };
}

// Use the same contact-bracket policy as performance film. For a yard
// attack the contact point receives the flash, never the ball position.
export function journeyFrame(panel,clock,offset=0) {
  const elapsed=panel.path.duration,flashes=[];
  let local=Math.max(0,Math.min(elapsed,clock-offset)),count=0;
  for(const event of panel.events){
    // Compare on the shared scheduled clock. Subtracting an offset first
    // can land one ULP before a contact cut (see chamberFilmFrames).
    const age=clock-(offset+event.time);
    if(age<0)continue;
    count++;
    if(age===0)local=event.time;
    if(age<.36)flashes.push({age,at:event.point??chamberPathAt(panel.path,event.time)});
  }
  if(clock>=offset+elapsed)local=elapsed;
  const centre=chamberPathAt(panel.path,local);
  return {centre,count,local,active:clock>=offset&&clock<=offset+elapsed,flashes};
}

export function journeyIntervals(panel) {
  const {points,cuts}=panel.path;
  // Havok callbacks coincide with sample boundaries. Timber's swept
  // mechanisms and sparse replies can fall strictly inside a bracket.
  let next=0;
  return points.slice(1).map((p,i)=>{
    while(next<cuts.length&&cuts[next]<=points[i].t)next++;
    return next===cuts.length||cuts[next]>=p.t;
  });
}
