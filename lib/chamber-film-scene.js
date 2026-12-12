import {Camera,Color3,Color4,Engine,FreeCamera,HemisphericLight,Mesh,MeshBuilder,Scene,StandardMaterial,Vector3,VertexBuffer,VertexData,Viewport} from '@babylonjs/core';
import {WORLDCRAFT_CATALOG,worldcraftPose} from './worldcraft-model.js';
import {curvedMeshData,isCurvedKind} from './curved-receiver.js';
import {CHAMBER_FILM,chamberFilmLayout,chamberFilmCamera,chamberFilmFrames,chamberPathAt,prepareChamberPath} from './chamber-film.js';

const vector=p=>new Vector3(p.x,p.y,p.z);
const colors={ground:[.265,.25,.178],machine:[.085,.13,.135],bank:[.63,.40,.23],ramp:[.78,.62,.40],block:[.25,.13,.07],metal:[.74,.78,.81],timber:[.62,.39,.22]};
const accents=[[.22,.88,.92],[1,.69,.30],[.78,.58,.98],[.62,.86,.48],[1,.49,.63],[.58,.75,1]];

/** Display-only boxes use the same catalogue dimensions, elevation/tilt helper
 * and Babylon rotation convention as buildWorldcraftScene. This function never
 * enables physics or allocates a collider. */
export function buildChamberFilmWorld(scene,line,index=0) {
  if(!Number.isInteger(index) || index<0 || index>=accents.length) throw Error('Recorded film panel index must be from zero through five.');
  const world=line.worldSnapshot.world;
  if(world.rules?.target) throw Error('Film supports static instruments; target motion is not reconstructed from a recording.');
  const path=prepareChamberPath(line);
  const meshes=[],materials=[],objectMeshes=new Map(),mask=1<<index;
  const palette={};
  for(const [name,rgb] of Object.entries(colors)) {
    const material=new StandardMaterial(`film-${index}-${name}`,scene);
    material.diffuseColor=Color3.FromArray(rgb);material.specularColor=new Color3(.08,.08,.08);
    palette[name]=material;materials.push(material);
  }
  const box=(name,size,position,material,pitch=0,yaw=0)=>{
    const mesh=MeshBuilder.CreateBox(`film-${index}-${name}`,size,scene);
    mesh.position.copyFromFloats(...position);mesh.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,0);
    mesh.material=material;mesh.layerMask=mask;mesh.isPickable=false;mesh.receiveShadows=false;
    mesh.metadata={chamberRecordedPresentation:true};meshes.push(mesh);return mesh;
  };
  box('ground',{width:64,height:1,depth:116},[0,-.5,50],palette.ground);
  box('tee',{width:24,height:.3,depth:8},[0,.15,-1],palette.machine);
  // The recorded curved receiver is redrawn from the same code-owned triangles the
  // live scene collided with. It is never replaced by its bounding box.
  const curved=(record,material)=>{
    const {positions,indices}=curvedMeshData(record.kind),mesh=new Mesh(`film-${index}-${record.id}`,scene),data=new VertexData(),normals=[];
    VertexData.ComputeNormals(positions,indices,normals);data.positions=positions;data.indices=indices;data.normals=normals;data.applyToMesh(mesh);
    mesh.convertToFlatShadedMesh();
    mesh.position.copyFromFloats(record.x,0,record.z);mesh.rotation.set(0,record.yaw*Math.PI/180,0);
    mesh.material=material;mesh.layerMask=mask;mesh.isPickable=false;mesh.receiveShadows=false;
    mesh.metadata={chamberRecordedPresentation:true,curvedReceiver:record.kind};meshes.push(mesh);return mesh;
  };
  for(const record of [...world.objects].sort((a,b)=>a.id.localeCompare(b.id))) {
    const prefab=WORLDCRAFT_CATALOG[record.kind],pose=worldcraftPose(record);
    if(!prefab&&!isCurvedKind(record.kind))throw Error(`Film cannot draw a ${String(record.kind)} piece from this recording.`);
    const mesh=isCurvedKind(record.kind)?curved(record,palette[record.voice?.material ?? 'bank']):box(record.id,{width:prefab.width,height:prefab.height,depth:prefab.depth},[record.x,pose.centerY,record.z],palette[record.voice?.material ?? record.kind],pose.pitch,record.yaw);
    mesh.metadata.worldcraftId=record.id;mesh.overlayColor=Color3.FromArray(accents[index]);mesh.overlayAlpha=.65;
    objectMeshes.set(record.id,mesh);
  }
  const ballMat=new StandardMaterial(`film-${index}-projectile`,scene);
  ballMat.diffuseColor=Color3.FromArray(accents[index]);ballMat.emissiveColor=Color3.FromArray(accents[index]).scale(.35);materials.push(ballMat);
  const ball=MeshBuilder.CreateSphere(`film-${index}-projectile`,{diameter:line.launch.radius*2,segments:10},scene);
  ball.material=ballMat;ball.layerMask=mask;ball.isPickable=false;meshes.push(ball);ball.setEnabled(false);
  const launch=MeshBuilder.CreateLines(`film-${index}-launch`,{points:[vector(line.launch.rail),vector(line.launch.muzzle)]},scene);
  launch.layerMask=mask;launch.color=Color3.FromArray(accents[index]);launch.isPickable=false;meshes.push(launch);
  const segments=path.points.slice(1).flatMap((b,i)=>{const a=path.points[i];return path.cuts.some(t=>t>a.t&&t<b.t)?[]:[{a,b}];});
  const trail=segments.length?MeshBuilder.CreateLineSystem(`film-${index}-samples`,{lines:segments.map(({a,b})=>[vector(a),vector(b)]),updatable:true},scene):null;
  const trailPositions=new Float32Array(segments.length*6);
  if(trail){trail.layerMask=mask;trail.color=Color3.FromArray(accents[index]);trail.alpha=.45;trail.isPickable=false;meshes.push(trail);}
  let disposed=false;
  return {meshes,materials,objectMeshes,ball,launch,showTrail(seconds,visible){
    if(!trail)return;trail.setEnabled(visible);if(!visible)return;
    for(let i=0;i<segments.length;i++){
      const {a,b}=segments[i];const end=seconds>=b.t?b:seconds>a.t?chamberPathAt(path,seconds):a;
      trailPositions.set([a.x,a.y,a.z,end.x,end.y,end.z],i*6);
    }
    trail.updateVerticesData(VertexBuffer.PositionKind,trailPositions,false,false);
  },dispose(){if(disposed)return;disposed=true;for(const mesh of meshes)mesh.dispose(false,false);for(const material of materials)material.dispose(false,false);}};
}

/** One renderer and one scene. Historical callers retain four viewports;
 * the experimental six-panel budget requires an explicit code-owned option.
 * Audio's elapsed() is the sole clock; callers may render exact times. */
export function createChamberFilm(canvas,{onStats=()=>{},maxParts=4}={}) {
  // Validate before allocating an engine, including unsupported budget values.
  chamberFilmLayout(0,1,1,maxParts);
  const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false,powerPreference:'low-power'},false);
  return createChamberFilmWithEngine(canvas,engine,{onStats,maxParts});
}

/** Code-owned renderer seam for headless resource/lifecycle verification.
 * The returned viewer owns and disposes the supplied engine. No imported
 * composition can supply an engine, options or executable renderer code. */
export function createChamberFilmWithEngine(canvas,engine,{onStats=()=>{},maxParts=4}={}) {
  chamberFilmLayout(0,1,1,maxParts);
  const scene=new Scene(engine);scene.clearColor=new Color4(.045,.065,.075,1);
  const light=new HemisphericLight('film-daylight',new Vector3(.25,1,-.35),scene);light.intensity=1.1;light.groundColor=new Color3(.17,.18,.17);
  let cameras=[],panels=[],layout=chamberFilmLayout(0,1,1,maxParts);
  let plan=null,disposed=false,frames=[],lastTime=0,renderCount=0,totalRenderMs=0;
  const configurePanels=count=>{
    if(cameras.length===count)return;
    for(const panel of panels)panel.world?.dispose();
    for(const camera of cameras)camera.dispose();
    cameras=Array.from({length:count},(_,index)=>{
      const camera=new FreeCamera(`film-camera-${index}`,new Vector3(0,50,-50),scene);
      camera.mode=Camera.ORTHOGRAPHIC_CAMERA;camera.layerMask=1<<index;camera.minZ=.1;return camera;
    });
    panels=Array.from({length:count},()=>({sourceId:null,path:null,world:null,error:''}));
    scene.activeCameras=cameras;
  };
  const setLayout=()=>{
    layout=chamberFilmLayout(plan?.composition.parts.length??0,Math.max(1,engine.getRenderWidth()),Math.max(1,engine.getRenderHeight()),maxParts);
    configurePanels(layout.panels);
    for(let i=0;i<cameras.length;i++){const viewport=layout.viewports[i];cameras[i].viewport=new Viewport(viewport.x,viewport.y,viewport.width,viewport.height);}
  };
  const fit=(index,line)=>{
    // Camera coordinates must fit the individual panel, not the whole canvas.
    const aspect=Math.max(.25,engine.getRenderWidth()/Math.max(1,engine.getRenderHeight())*layout.rows/layout.columns);
    const frame=chamberFilmCamera(line,aspect),camera=cameras[index];
    camera.position.copyFrom(vector(frame.position));camera.setTarget(vector(frame.target));
    camera.orthoLeft=-frame.halfWidth;camera.orthoRight=frame.halfWidth;camera.orthoBottom=-frame.halfHeight;camera.orthoTop=frame.halfHeight;camera.maxZ=frame.far;
  };
  const resize=()=>{
    if(disposed)return;
    const ratio=Math.min(globalThis.devicePixelRatio||1,CHAMBER_FILM.maxPixelRatio);
    const width=Math.max(2,Math.round(canvas.clientWidth*ratio)),height=Math.max(2,Math.round(canvas.clientHeight*ratio));
    const scale=Math.min(1,CHAMBER_FILM.maxDimension/Math.max(width,height));
    engine.setSize(Math.round(width*scale),Math.round(height*scale));setLayout();
    for(let i=0;i<frames.length;i++)if(frames[i].instance)fit(i,frames[i].instance.source.line);
    onStats(stats());
  };
  const render=seconds=>{
    if(disposed || !plan)return [];
    const started=performance.now();lastTime=seconds;frames=chamberFilmFrames(plan,seconds);
    for(let i=0;i<panels.length;i++){
      const frame=frames[i],panel=panels[i],source=frame?.instance?.source;
      if(panel.sourceId!==(source?.id ?? null)){
        panel.world?.dispose();panel.world=null;panel.path=null;panel.error='';panel.sourceId=source?.id ?? null;
        if(source){try{panel.path=prepareChamberPath(source.line);panel.world=buildChamberFilmWorld(scene,source.line,i);fit(i,source.line);}catch(error){panel.error=error.message;}}
      }
      if(!panel.world)continue;
      const visible=frame.active || frame.impacts.length>0;
      panel.world.ball.setEnabled(visible);
      if(visible)panel.world.ball.position.copyFrom(vector(chamberPathAt(panel.path,frame.localTime)));
      panel.world.showTrail(frame.localTime,visible);
      for(const mesh of panel.world.objectMeshes.values())mesh.renderOverlay=false;
      for(const impact of frame.impacts) {const mesh=panel.world.objectMeshes.get(impact.piece);if(mesh)mesh.renderOverlay=true;}
      panel.world.launch.alpha=frame.active && frame.localTime<.18 ? 1:.35;
    }
    scene.render();renderCount++;totalRenderMs+=performance.now()-started;
    return frames.map((frame,index)=>({...frame,error:panels[index].error}));
  };
  const stats=()=>({engines:1,scenes:1,cameras:cameras.length,panels:panels.length,columns:layout.columns,rows:layout.rows,meshes:scene.meshes.length,materials:scene.materials.length,physicsBodies:0,shadowCasters:0,textures:scene.textures.length,width:engine.getRenderWidth(),height:engine.getRenderHeight(),renderCount,meanRenderCpuMs:renderCount?totalRenderMs/renderCount:0,seconds:lastTime});
  setLayout();
  return {render,resize,stats,setPlan(next){
    if(disposed)return;
    const nextLayout=chamberFilmLayout(next.composition.parts.length,Math.max(1,engine.getRenderWidth()),Math.max(1,engine.getRenderHeight()),maxParts);
    plan=next;configurePanels(nextLayout.panels);setLayout();
    for(const panel of panels){panel.world?.dispose();panel.world=null;panel.sourceId=null;panel.path=null;}
    render(0);resize();onStats(stats());
  },dispose(){if(disposed)return;disposed=true;for(const panel of panels)panel.world?.dispose();scene.dispose();engine.dispose();}};
}
