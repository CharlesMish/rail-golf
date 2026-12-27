// Browser preferences only. Nothing here belongs to a physical shot or score.
export const MIXER_KEY='rail-golf:scene-sound:v1';
const game={launcher:'Launcher',impacts:'Game effects',pitched:'Instruments'};
export const SCENE_CHANNELS=Object.freeze({
  autumn:Object.freeze({...game,percussion:'Court percussion',
    air:'Air',leaf:'Gusts in the trees',gate:'Gate · porcelain',inn:'Inn · iron',tower:'Pagoda · bronze',
    bamboo:'Bamboo',paper:'Paper',leaves:'Leaf taps'}),
  exchange:Object.freeze({...game,gear:'Gear impacts',machinery:'Machinery',train:'Passing train',call:'Whistle',
    near:'Clock ticks',bell:'Clock bell',close:'Near carriage'}),
  timber:Object.freeze({...game,wheel:'Mill wheel',beam:'Beams',pegs:'Pegs',runout:'Runout & rattle'}),
});
const gain=(n,d)=>Number.isFinite(n)?Math.min(1,Math.max(0,n)):d;
const bool=(n,d)=>typeof n==='boolean'?n:d;
export function scenePreferences(data){
  const src=data?.version===1?data:null;
  const out={version:1,muted:bool(src?.muted,false),volume:gain(src?.volume,.85),
    train:src?.train==='local'?'local':'freight',worlds:{}};
  for(const [world,names] of Object.entries(SCENE_CHANNELS)){
    const layers=out.worlds[world]={};
    for(const id of Object.keys(names)){
      const a=src?.worlds?.[world]?.[id];
      layers[id]={on:bool(a?.on,id!=='machinery'),level:gain(a?.level,id==='launcher'?.65:id==='machinery'?.72:1)};
    }
  }
  return out;
}
export function loadScenePreferences(storage){
  try{return scenePreferences(JSON.parse((storage??globalThis.localStorage).getItem(MIXER_KEY)))}
  catch{return scenePreferences()}
}
export function saveScenePreferences(settings,storage){
  try{(storage??globalThis.localStorage).setItem(MIXER_KEY,JSON.stringify(scenePreferences(settings)));return true}
  catch{return false}
}
export function sceneLevels(settings,world){
  const values={master:settings.muted?0:settings.volume};
  for(const [name,{on,level}] of Object.entries(settings.worlds[world]))values[name]=on?level:0;
  if(world==='exchange'){
    for(const key of ['freight','local']){
      values[key]=key===settings.train?values.train:0;
      values[key+'Call']=key===settings.train?values.call:0;
    }
    delete values.train;delete values.call;
  }
  return values;
}
// A single clock for all layers. Schedule silent layers too so edits never restart a stem.
export function sceneMixer(context,destination,settings,world){
  const buses={};
  let current=sceneLevels(settings,world);
  for(const [name,value] of Object.entries(current)){
    const node=buses[name]=context.createGain();
    node.gain.value=value;
    node.connect(name==='master'?destination:buses.master);
  }
  function update(next){
    const t=context.currentTime;
    for(const [name,value] of Object.entries(sceneLevels(next,world))){
      if(current[name]===value)continue;
      current[name]=value;
      const a=buses[name].gain;
      if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);
      else{const current=a.value;a.cancelScheduledValues(t);a.setValueAtTime(current,t)}
      a.linearRampToValueAtTime(value,t+.022);
    }
  }
  return {buses,update,dispose(){for(const node of Object.values(buses))node.disconnect()}};
}
