import {Color3,Color4,PhysicsAggregate,PhysicsShapeType,Ray,Scene,StandardMaterial,Vector3} from '@babylonjs/core';
import {configureExchangeShadows} from './exchange-roof-presentation.js';
import {Fold,edgeFaces,hipRoof,tint,randomSource,plus,mix,diff,mul} from './tile-court-shapes.js';
import {maple,stoneGroup,gardenPainting,backdrop} from './tile-court-garden.js';
import {galleryScreens} from './inn-court.js';
import {courtSkin,coverRoof} from './court-roofs.js';

export const TILE_LAYOUT='playgrounds-tile-court-v1';
const layoutOK=r=>r&&Object.keys(r).length===1&&r.layout===TILE_LAYOUT;
const stationList=[
  {id:'approach',label:'Stone path',x:0,z:0,yaw:0},
  {id:'grove',label:'Maple walk',x:20,z:0,yaw:0},
].map(s=>Object.freeze(s));
function station({carriageMode}){
  const s=stationList.find(p=>p.id===carriageMode);
  if(!s)throw Error('Unknown court station');
  return s;
}

// Each window, rail, tile seam, mortar line and painted bracket sits on a
// physical surface. A fine livery mesh handles these in one call.
function design(joined=false){
  const paint=new Fold(),pieces=[];
  const rng=randomSource(2184);
  function body(name,shape=new Fold()){
    pieces.push({name,shape});
    return shape;
  }
  function box(name,x,y,z,w,h,d,color){
    const shape=body(name);
    shape.box(x,y,z,w,h,d,color);
    return shape;
  }
  // `bare` leaves one face unpainted for something else to dress. Its colours are
  // still drawn from the shared stream, so no other wall changes.
  function siding(x,y,z,w,h,d,style,posts,bare=-1){
    for(const [side,[a,b,n]] of edgeFaces(x,z,w,d).entries()){
      const W=Math.hypot(...diff(a,b));
      const point=(u,v,layer)=>plus(mix(a,b,u/W),[n[0]*layer,y+v,n[2]*layer]);
      function rect(u,v,width,height,color,k=.012){
        if(side!==bare)paint.face([point(u,v,k),point(u+width,v,k),point(u+width,v+height,k),point(u,v+height,k)],n,color);
      }
      if(style==='stone'){
        const rows=Math.max(1,Math.round(h/.8)),H=h/rows;
        for(let i=0;i<rows;i++){
          let l=0;
          while(l<W-.15){
            let size=Math.min(1.1+rng()*1.7,W-l);
            if(l===0&&i%2===1)size*=.6;
            if(W-l-size<.4)size=W-l;
            rect(l+.025,H*i+.024,size-.05,H-.048,tint('777365',.8+rng()*.35));
            l+=size;
          }
        }
        rect(0,h-.14,W,.14,'a6a28c',.019);
        continue;
      }
      if(style==='post'){
        rect(0,0,W,Math.min(.55,h*.33),'4b3830');
        rect(0,h-.42,W,.42,'8f2b18');
        for(const v of [.55,h-.54])rect(0,v,W,.09,'dda551',.02);
        for(const u of [0,W-.075])rect(u,.55,.071,h-1.12,'732514');
        continue;
      }
      if(style==='beam'){
        rect(0,h-.24,W,.22,'54291e');
        rect(0,.065,W,.072,'e4a349');
        for(let u=.22;u<W-.22;u+=1.1){
          rect(u,0,.26,h-.16,'842d1e');
          rect(u,.11,.26,.13,'efbb57',.024);
        }
        continue;
      }
      if(style==='skirt'){
        rect(0,0,W,h,'48251e');
        for(let v=.32;v<h-.24;v+=.23)rect(0,v,W,.074,'8d4534',.023);
        for(let i=0;i<=4;i++){
          const u=(W-.32)*i/4;
          rect(u,0,.32,h,'ba381c',.03);
          rect(u,h-.38,.32,.1,'df9e51',.036);
        }
        rect(0,h-.18,W,.18,'702417',.04);
        continue;
      }
      const bays=Math.max(1,Math.round(W/(posts??3.5))),B=W/bays;
      for(let i=0;i<bays;i++){
        const left=B*i+.19,width=B-.38;
        if(style==='plaster'){
          rect(left,.3,width,h-.65,tint('edd39c',.95+rng()*.09));
          rect(left,h*.3,width,.10,'9a6846',.023);
        }else{
          rect(left,h*.19,width,h*.59,'4e2d25');
          rect(left+.12,h*.19+.13,width-.24,h*.59-.26,tint('ffce82',.80+rng()*.19),.022);
          for(let j=1;j<6;j++)rect(left+width*j/6-.035,h*.19,.07,h*.59,'51332c',.03);
          for(let j=1;j<5;j++)rect(left,h*(.19+.59*j/5),width,.065,'653626',.03);
          for(const v of [.13,.81])rect(left-.18,h*v,width+.36,.18,'e06c31',.024);
          for(const v of [.045,.895])rect(left-.18,h*v,width+.36,.07,'6b271d',.024);
        }
      }
      for(let j=0;j<=bays;j++){
        const u=j*B-(j===0?0:j===bays?.25:.125);
        rect(u,0,.25,h,style==='plaster'?'583329':'9d321e',.04);
        rect(u,h*.10,.25,.12,'eeb455',.052);
      }
    }
  }
  function block(name,x,y,z,w,h,d,style,bare){
    const c={stone:'4d4d45',beam:'b5371c',post:'c83d1b',plaster:'46261f',lattice:'8b2c1e'}[style];
    const shape=box(name,x,y,z,w,h,d,c);
    siding(x,y,z,w,h,d,style,undefined,bare);
    return shape;
  }
  const roof=(name,x,y,z,w,d,rise,kick,thickness=.62,seat)=>{
    const shape=body(name);
    // The current court covers each building differently. Earlier ones keep their lines.
    const skin=joined?courtSkin(name):undefined;
    const slopes=hipRoof(shape,paint,x,y,z,w,d,rise,kick,thickness,seat,skin);
    if(skin)coverRoof(paint,slopes,skin,seat?undefined:{x,y:y+rise,z,w,d});
    return shape;
  };

  box('gravel',0,-1,35,80,1,118,'89834d');
  gardenPainting(paint,joined);
  for(const sign of [-1,1]){
    const side=sign===-1?'west':'east';
    // The opening is 11.2 m wide and 7.6 m high. Four freestanding posts
    // leave cross-court lanes beneath a single deep ridge.
    const posts=body(side+' gate posts');
    for(const z of [23.5,28.5]){
      posts.box(sign*6.45,0,z,1.7,7.6,1.7,'c63b1c');
      siding(sign*6.45,0,z,1.7,7.6,1.7,'post');
    }
    block(side+' portal',sign*8.5,0,26,2.5,7.6,4.4,'plaster');
    block(side+' plaster wall',sign*21.6,0,26,23.7,3.5,1.9,'plaster');
    roof(side+' coping',sign*21.6,3.9,26,24.5,3.3,1,.28,.42);
    body(side+' maple',maple(sign<0?-15:13.8,14,sign<0?10.6:9.6,-sign,sign+429,
      sign<0?undefined:['c94b18','e59122','db641d','cf4215']));
    body(side+' garden stones',stoneGroup(sign*12,14,2.2,sign+15));
    if(!joined||sign>0)body(side+' inner stones',stoneGroup(sign*15,51,1.6,sign+24));
    block(side+' cloister',sign*34,0,58,1.8,4.8,67,'plaster');
    roof(side+' cloister roof',sign*34,5.1,58,3.2,68,1,.32,.42);
  }
  block('gate lintel',0,7.6,26,20.4,1.9,6.9,'beam');
  roof('gate roof',0,9.8,26,24,11.8,4.35,1.12);

  // A gold chrysanthemum stamp on the physical lintel, with a painted border.
  const plaque=(w,h,z,c)=>paint.face([[-w,8.55-h,z],[w,8.55-h,z],[w,8.55+h,z],[-w,8.55+h,z]],[0,0,-1],c);
  plaque(1.3,.84,22.49,'e4a859');
  plaque(1.2,.75,22.48,'242735');
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    paint.mark([0,8.55,22.46],[.59*Math.cos(a),8.55+.59*Math.sin(a),22.46],.082,[0,0,-1],'ffca69');
  }

  // A three-storey tower, each roof physically independent. The structure
  // narrows inward. The recesses below the eaves are open on every side.
  const px=-21,pz=52;
  block('tower plinth',px,0,pz,18,2.8,18,'stone');
  // The two intermediate roofs end just inside the walls above them.
  // Continue the upper walls below their balconies, overlapping the seat
  // by a few centimetres so no light or projectile can pass underneath.
  const seats=joined?[{width:8.6,y:12.88},{width:6.4,y:20.7}]:[];
  for(const [i,[bottom,eave,top,width,span]] of [[2.8,10.3,15.3,11,21],[14.6,18.3,22.7,8.8,17.8],[22,25.8,29.8,6.6,14.6]].entries()){
    const name=['lower','middle','upper'][i];
    if(seats[i-1]){
      const base=seats[i-1].y-.25;
      box(name+' tower',px,base,pz,width,eave-base-.35,width,'8b2c1e');
      siding(px,base,pz,width,bottom-base,width,'skirt');
      siding(px,bottom,pz,width,eave-bottom-.35,width,'lattice');
    }else block(name+' tower',px,bottom,pz,width,eave-bottom-.35,width,'lattice');
    block(name+' balcony',px,bottom,pz,width+2,.48,width+2,'beam');
    block(name+' cornice',px,eave-1.38,pz,width+2.6,1.05,width+2.6,'beam');
    roof(name+' tower tiles',px,eave,pz,span,span,top-eave,1.24-i*.09,.62,seats[i]);
  }
  const finial=body('tower finial');
  finial.beam([px,29.6,pz],[px,34.6,pz],.29,.10,'d49946');
  for(let i=0;i<6;i++)
    finial.beam([px,30+i*.55,pz],[px,30.23+i*.55,pz],1-i*.105,.42-i*.03,'d9a554');

  // Broad stair landings present successively higher real receivers.
  for(let i=0;i<4;i++)block('landing '+(i+1),2,0,56.1+i*1.7,13,.72*(i+1),1.7,'stone');
  block('hall terrace',2,0,72.8,32,3.6,21.5,'stone');
  block('great hall',2,3.6,74,24,7.5,12,'lattice');
  block('hall veranda',2,3.6,74,27,.62,15,'beam');
  block('hall cornice',2,10.25,74,26,1,14,'beam');
  roof('great hall roof',2,11.65,74,31.5,19,6.2,1.35);
  block('north wall',0,0,90,68,5.5,2.1,'plaster');
  roof('north coping',0,5.83,90,70,4.2,1.2,.4,.4);
  block('gallery terrace',26,0,56,13,1.85,40,'stone');
  // The west face looks over the garden. The current court gives it inn windows.
  block('east gallery',26,1.85,56,8,5.8,37,'lattice',joined?3:undefined);
  if(joined)galleryScreens(paint);
  roof('gallery roof',26,8.05,56,13,41.8,4.05,.85);
  body('north maple',maple(-25,76,12,1,375));
  body('lantern maple',maple(14.5,36,7,-1,123));
  return {pieces,paint};
}

export function buildCourtWorld(scene,root,_mats,shadows,joined=false){
  const {pieces,paint}=plan(joined);
  configureExchangeShadows(shadows,'indexed-faces');
  const surfaces=[],meshes=[],bodies=[],materials=[];
  scene.clearColor=new Color4(.95,.83,.66,1);
  scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.00445;
  scene.fogColor=new Color3(.94,.82,.70);
  const sun=scene.getLightByName('mr-sun'),sky=scene.getLightByName('mr-sky');
  if(sun){sun.direction=new Vector3(-.76,-1,.48);sun.position.set(55,74,-31);sun.intensity=1.26;sun.diffuse=new Color3(1,.85,.67);}
  if(sky){sky.intensity=.74;sky.diffuse=new Color3(.77,.85,.94);sky.groundColor=new Color3(.59,.46,.43);}
  function mat(name,lit=true){
    const m=new StandardMaterial('court-'+name,scene);
    m.specularColor=new Color3(.01,.01,.01);
    if(!lit){m.disableLighting=true;m.emissiveColor=Color3.White();m.fogEnabled=false;}
    materials.push(m);
    return m;
  }
  const ceramic=mat('ceramic'),distant=mat('distant',false);
  function draw(name,shape,material,cast){
    const mesh=shape.mesh(scene,name,material);
    mesh.parent=root;mesh.receiveShadows=true;meshes.push(mesh);
    if(cast){shadows.addShadowCaster(mesh);surfaces.push(mesh);}
    return mesh;
  }
  for(const {name,shape} of pieces){
    const ground=name==='gravel';
    const id=name.replaceAll(' ','-');
    const mesh=draw('court-'+id,shape,ceramic,!ground);
    mesh.metadata=ground?{rangeGround:true}:{lineFeature:{id,kind:'range-timber',label:name.toUpperCase()}};
    bodies.push(new PhysicsAggregate(mesh,PhysicsShapeType.MESH,{mass:0,restitution:ground?.1:.86,friction:ground?.8:.18},scene));
  }
  draw('court-paint',paint,ceramic,false);
  const {ridge,hedge}=backdrop();
  draw('court-ridges',ridge,distant,false);
  draw('court-woodland',hedge,ceramic,false);
  return {meshes,bodies,environment:{
    snapshot:()=>({layout:TILE_LAYOUT}),
    restore:s=>{if(!layoutOK(s))throw Error('Foreign court layout');},reset(){}
  },diagnostics:()=>({solids:bodies.length,paintLayers:1,sceneryBatches:2}),dispose(){
    for(const b of bodies)b.dispose();
    for(const m of surfaces)shadows.removeShadowCaster(m);
    for(const m of meshes)m.dispose();
    for(const m of materials)m.dispose();
  }};
}

let drawing,joinedDrawing;
function plan(joined=false){return joined?(joinedDrawing??=design(true)):(drawing??=design());}

// Film receives defensive copies of the actual indexed collision batches.
export function joinedSolids(){
  return plan(true).pieces.map(({name,shape})=>({
    id:name.replaceAll(' ','-'),positions:shape.positions.slice(),
    indices:shape.indices.slice(),colors:shape.colors.slice(),
  }));
}

// Build once from the same individual triangles as the solver. Clip sight
// lines to actual faces, so the empty gate and tier recesses remain usable.
const obstacles=[];
function visibilityShapes(joined){
  return obstacles[Number(joined)]??=plan(joined).pieces.map(({shape})=>{
    const points=[],lo=new Vector3(Infinity,Infinity,Infinity),hi=lo.negate();
    for(let i=0;i<shape.positions.length;i+=3) {
      const p=Vector3.FromArray(shape.positions,i);points.push(p);lo.minimizeInPlace(p);hi.maximizeInPlace(p);
    }
    return {lo,hi,triangles:shape.indices.map(i=>points[i])};
  });
}
export function courtClearance(ball,position,joined=false){
  const p=new Vector3(ball.x,ball.y,ball.z);
  const dir=new Vector3(position.x,position.y,position.z).subtract(p);
  const length=dir.length(),ray=new Ray(p,dir.normalize(),length);
  let distance=length;
  for(const {lo,hi,triangles:t} of visibilityShapes(joined)){
    if(!ray.intersectsBoxMinMax(lo,hi))continue;
    for(let i=0;i<t.length;i+=3){
      const hit=ray.intersectsTriangle(t[i],t[i+1],t[i+2]);
      if(hit&&hit.distance>0)distance=Math.min(distance,hit.distance);
    }
  }
  return distance;
}
const vec=({x,y,z})=>({x,y,z});
export function constrainCourt(frame,ball,joined=false){
  const {position:c}=frame,height=c.y-ball.y;
  const ray=[c.x-ball.x,height,c.z-ball.z],length=Math.hypot(...ray);
  const clear=courtClearance(ball,c,joined);
  if(clear>=length-.00001)return {...frame,target:vec(ball)};
  let axis=mul(ray,1/length),reach=clear-.25;
  if(reach<3.5){
    const theta=Math.atan2(ray[0],ray[2]);
    search:for(const dy of [height/length,.12,.86]){
      const horizontal=Math.sqrt(Math.max(0,1-dy*dy));
      for(const step of [1,-1,2,-2,3,-3,4]){
        const a=theta+step*Math.PI/4,v=[Math.sin(a)*horizontal,dy,Math.cos(a)*horizontal];
        const [x,y,z]=plus([ball.x,ball.y,ball.z],mul(v,7));
        const free=courtClearance(ball,{x,y,z},joined)-.3;
        if(free>reach){reach=free;axis=v;if(free>6)break search;}
      }
    }
  }
  const [x,y,z]=plus([ball.x,ball.y,ball.z],mul(axis,Math.max(.15,reach)));
  return {...frame,position:{x,y,z},target:vec(ball)};
}

export const TILE_COURT=Object.freeze({
  id:'tile-court',title:'Autumn Court',subtitle:'A mountain temple at first light',
  brief:'Thread the gate, bank off the upper terrace or follow the eaves of the tower. Gravel and paving end the shot. The foliage inside the garden is solid.',
  defaultSetup:{railIndex:1,yaw:0,elevation:14,charge:.85,carriageMode:'approach'},defaultPowerMode:'set',
  station,stationChoices:stationList,playground:{layout:TILE_LAYOUT,validateEnvironment:layoutOK},
  bounds:{minX:-36,maxX:36,minZ:-17,maxZ:94,minY:-4,maxY:88},
  survey:{position:[36,65,-29],target:[0,5,44]},
  flightPresentation:{
    launchFrame(frame){return {...frame,fov:frame.horizontal?1.18:.84,position:[frame.position[0],6.3,frame.position[2]],target:[frame.target[0],8.7,frame.target[2]]};},
    desired(p){
      const clamp=t=>Math.max(0,Math.min(1,t));
      // Leave room for the follow rig to pass through the gate before
      // lifting above the path. A low shot can come back the same way.
      const low=clamp((12-p.y)/4)*clamp((10-Math.abs(p.x))/4)*clamp((54-p.z)/11);
      const gallery=clamp((p.x-13)/6);
      const side=-4.2+gallery*(.2+7.5*clamp((31-p.z)/10));
      const z=p.z-10+6*gallery*clamp((51-p.z)/9)*clamp((p.z-26)/6);
      const wall=gallery*clamp((p.z-23)/3)*clamp((6-p.y)/2);
      // A low return can finish close to the launch rail. Look over its
      // shoulder so the carriage does not obscure the landing.
      const rail=clamp((21-p.z)/7)*clamp((3-p.y)/2);
      return {position:{
        x:p.x+side*(1-low)+rail*3,
        y:p.y+9.5-low*(9.5-Math.min(3.8,5.2-p.y))+rail*3,
        z:z+wall*Math.max(0,29-z),
      },target:vec(p)};
    },constrain:(frame,ball)=>constrainCourt(frame,ball),
    terminalLabel(r){
      if(!r)return '';
      if(r.reason==='first-ground-contact')return 'Reached the garden floor at '+r.elapsed.toFixed(2)+' s.';
      if(r.reason==='settled')return 'Came to rest on the architecture.';
      if(r.reason==='out-of-bounds')return 'Left the garden.';
      return r.reason==='interrupted'?'Shot stopped.':'The flight limit was reached.';
    },
  },
  buildWorld:(scene,root,mats,shadows)=>buildCourtWorld(scene,root,mats,shadows),
});
