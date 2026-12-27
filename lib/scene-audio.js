import {exchangeMachinery} from './exchange-machinery.js';
import {stationMachinery} from './station-machinery.js';
import {CLIPS} from './scene-bank.js';
import {ambience,sceneObserver,SEXTETS,sextetCues} from './scene-cues.js';
import {loadScenePreferences,saveScenePreferences,scenePreferences,sceneMixer,MIXER_KEY} from './scene-mixer.js';

// One instance per mounted yard. The game owns the clock and its lifetime.
// Voices and decorative sounds never supply values to the physics session.
export function createSceneSound(world,resonance=false){
  const listeners=new Set(),active=new Set(),files=new Map(),buffers=new Map();
  const clips=CLIPS[world];
  const initial={mix:scenePreferences(),preview:'idle',warning:'',temporary:false,ready:false};
  let state=initial,ctx,graph,unlock,enable,stopNotes,controller,observer,voice,machine;
  let generation=0,pass=0,bedEnd=0,finishTimer,previewToken=0;
  function publish(update){
    state={...state,...update};
    for(const fn of listeners)fn();
  }
  function stop(group){
    for(const sound of active){
      if(group&&group!==sound.group)continue;
      const at=sound.node.context.currentTime;
      try{
        sound.level.gain.cancelScheduledValues(at);
        sound.level.gain.setTargetAtTime(0,at,.005);
        sound.node.stop(at+.025);
      }catch{/* Already closed. */}
      active.delete(sound);
    }
  }
  function stopPreview(){
    ++previewToken;
    clearTimeout(finishTimer);
    stop('preview');
    if(state.preview!=='idle')publish({preview:'idle'});
  }
  function quiet(){
    ++pass;observer=machine=null;bedStart=-1;bedEnd=0;voice?.stop();
    stop('bed');stop('impact');
  }
  function apply(mix,save){
    const changed=mix.muted!==state.mix.muted;
    const wake=world==='exchange'&&!mix.muted&&mix.worlds.exchange.machinery.on&&
      (changed||!state.mix.worlds.exchange.machinery.on);
    graph?.update(mix);
    publish({mix,temporary:save?!saveScenePreferences(mix):state.temporary});
    if(wake&&controller){
      const token=generation;
      const id=clips['machine-peg'][0];
      if(ctx)decode(id).catch(()=>{if(token===generation)error()});
      else fetchFile(id);
    }
    if(changed){
      // Keep the current pass and the observer in time across mute edits.
      if(mix.muted)voice?.stop();
      enable?.(!mix.muted);
    }
  }
  function change(update){
    const draft=scenePreferences(state.mix);
    update(draft,draft.worlds[world]);
    apply(scenePreferences(draft),true);
  }
  function toggle(){change(mix=>{mix.muted=!mix.muted})}
  function fetchFile(id){
    if(!files.has(id)){
      const promise=fetch('/scene-audio/'+id+'.mp3',{signal:controller.signal})
        .then(r=>{if(!r.ok)throw Error('Missing sound');return r.arrayBuffer()});
      files.set(id,promise);
      promise.catch(()=>{if(files.get(id)===promise)files.delete(id)});
    }
    return files.get(id);
  }
  function decode(id){
    if(!buffers.has(id)){
      const context=ctx;
      const pending=fetchFile(id).then(data=>context.decodeAudioData(data.slice(0)));
      buffers.set(id,pending);
      pending.catch(()=>{if(buffers.get(id)===pending)buffers.delete(id)});
    }
    return buffers.get(id);
  }
  function error(){publish({warning:'Some sounds could not load. Try the sextet again to retry.'})}
  function connect(context){
    if(ctx===context&&graph)return;
    if(!context||!controller)return;
    ctx=context;
    graph=sceneMixer(ctx,ctx.destination,state.mix,world);
    const token=generation;
    for(const [name,[id]] of Object.entries(clips)){
      if(name.startsWith('machine-')&&!state.mix.worlds.exchange.machinery.on)continue;
      if(!name.startsWith('six-'))decode(id).catch(()=>{if(token===generation)error()});
    }
  }
  function output(context,key){
    connect(context);
    return graph?.buses[key]??context.destination;
  }
  function play(cue,buffer,at,group,end=Infinity){
    if(!ctx||ctx.state==='closed'||!graph||active.size>=48||document.hidden)return;
    const [,offset,length,lead]=clips[cue.clip];
    const start=at+cue.time+lead,rate=cue.rate;
    const when=Math.max(ctx.currentTime,start),skip=(when-start)*rate;
    const duration=Math.min((length-skip)/rate,end-when);
    if(duration<.004)return;
    const node=ctx.createBufferSource(),level=ctx.createGain();
    node.buffer=buffer;node.playbackRate.value=rate;
    level.gain.setValueAtTime(skip>.005?0:cue.gain,when);
    level.gain.linearRampToValueAtTime(cue.gain,when+Math.min(.012,duration/4));
    const fade=Math.min(duration/3,when+duration>=end-.02?.7:.012);
    level.gain.setValueAtTime(cue.gain,when+duration-fade);
    level.gain.linearRampToValueAtTime(0,when+duration);
    node.connect(level);
    const dest=graph.buses[cue.layer];
    if(cue.pan&&ctx.createStereoPanner){
      const pan=ctx.createStereoPanner();pan.pan.value=cue.pan;level.connect(pan).connect(dest);
    }else level.connect(dest);
    const item={node,level,group};
    node.onended=()=>{active.delete(item);node.disconnect();level.disconnect()};
    node.start(when,offset+skip);node.stop(when+duration);active.add(item);
  }
  // Short contacts run on the live audio clock. A late download must never
  // produce a burst of old collisions. Long ambience can join in progress.
  function send(cue,group='impact',origin=ctx?.currentTime){
    if(!ctx||!graph||state.mix.muted||state.preview!=='idle'||document.hidden)return;
    const request=pass,token=generation;
    decode(clips[cue.clip][0]).then(buffer=>{
      if(token!==generation||state.mix.muted||state.preview!=='idle')return;
      if(group==='impact'&&(request!==pass||ctx.currentTime-origin>.1))return;
      if(group==='bed'&&origin!==bedStart)return;
      play(cue,buffer,origin,group);
    }).catch(()=>{if(token===generation)error()});
  }
  let bedStart=-1;
  function launch(){
    stopPreview();++pass;stop('impact');voice?.stop();
    const emit=c=>send({...c,time:Math.max(0,c.time-elapsed)});
    machine=world==='exchange'?exchangeMachinery(c=>{
      const row=state.mix.worlds.exchange.machinery;
      if(row.on&&row.level>0)emit(c);
    }):null;
    observer=sceneObserver(world,emit,(id,speed,t)=>{
      machine?.contact(t,id,speed);
      if(!state.mix.muted&&state.preview==='idle')voice?.strike(id,speed,t);
    });
    if(!ctx||state.mix.muted||ctx.currentTime<bedEnd)return;
    bedStart=ctx.currentTime;
    bedEnd=bedStart+(world==='exchange'?17:10);
    for(const cue of ambience(world))send(cue,'bed',bedStart);
  }
  let elapsed=0;
  function sample(t,p){elapsed=t;observer?.sample(t,p);machine?.sample(t,p)}
  function contact(t,id,speed){elapsed=t;observer?.contact(t,id,speed)}

  async function audition(){
    if(state.preview!=='idle'){stopPreview();return}
    if(!unlock||state.mix.muted)return;
    quiet();stopNotes?.();
    const token=++previewToken;
    publish({preview:'loading',warning:''});
    try{
      const context=unlock();
      if(!context)throw Error('No audio clock');
      connect(context);
      const plan=sextetCues(world);
      if(world==='exchange')plan.push(...stationMachinery());
      const ready=await Promise.all([context.resume(),...plan.map(c=>{
        const buffer=decode(clips[c.clip][0]);
        // A missing optional sprite must not silence the original sextet.
        return c.layer==='machinery'?buffer.catch(()=>null):buffer;
      })]);
      if(token!==previewToken||document.hidden)return;
      const at=context.currentTime+.08,end=at+SEXTETS[world].duration;
      if(ready.slice(1).includes(null))error();
      plan.forEach((c,i)=>{if(ready[i+1])play(c,ready[i+1],at,'preview',end)});
      publish({preview:'playing'});
      finishTimer=setTimeout(stopPreview,(end-context.currentTime+.05)*1000);
    }catch{if(token===previewToken){stopPreview();error()}}
  }
  function bind(callbacks){
    const token=++generation;
    controller=new AbortController();
    unlock=callbacks.unlock;enable=callbacks.enable;stopNotes=callbacks.stop;
    const mix=loadScenePreferences();
    publish({mix,ready:true});enable(!mix.muted);
    // Warm compressed clips for this place only. Audition stems stay cold.
    if(!mix.muted)for(const [name,[id]] of Object.entries(clips)){
      if(name.startsWith('machine-')&&!state.mix.worlds.exchange.machinery.on)continue;
      if(!name.startsWith('six-'))fetchFile(id);
    }
    if(!resonance)import('./scene-voices.js').then(({createSceneVoice})=>{
      if(generation===token)voice=createSceneVoice(world,()=>ctx,output);
    }).catch(()=>{if(token===generation)error()});
    const hidden=()=>{if(document.hidden){stopPreview();quiet();stopNotes?.()}};
    const storage=e=>{if(e.key===MIXER_KEY)apply(loadScenePreferences(),false)};
    document.addEventListener('visibilitychange',hidden);
    window.addEventListener('storage',storage);
    return ()=>{
      document.removeEventListener('visibilitychange',hidden);
      window.removeEventListener('storage',storage);
      ++generation;stopPreview();quiet();controller.abort();files.clear();buffers.clear();
      voice?.dispose();graph?.dispose();ctx=graph=voice=unlock=enable=controller=stopNotes=null;
      publish({ready:false});
    };
  }
  return {world,bind,output,launch,sample,contact,change,toggle,audition,stopPreview,
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    snapshot:()=>state,server:()=>initial};
}
