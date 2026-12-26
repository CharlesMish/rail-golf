import {createPlaygroundAudio} from './playgrounds-audio.js';
import {acousticNote,scheduleAcousticImpact} from './acoustic-voices.js';
import {resonanceMixInput} from './worldcraft-resonance.js';
import {validateAcoustic,ACOUSTIC_LIMITS} from './acoustic-foundry.js';
import {chamberAttackOverlap,CHAMBER_AUDIO_LIMIT} from './chamber-audio.js';

export const YARD_VOICES=Object.freeze({
  'heartwood-marimba-dry-v1':'Concert Marimba',
  'heartwood-rosewood-dry-v1':'Hard Rosewood',
  'heartwood-muted-bronze-dry-v1':'Muted Bronze',
  'heartwood-marimba-damped-v1':'Damped Marimba',
  'original':'Original yard',
});

// Only the already validated recordings in the bundled performance are used.
// They enter once, with original timing, one octave down at a lower level.
export function yardCompanions(data){
  const score=validateAcoustic(data).score;
  if(score.id!=='play-compose-bow-and-answer-v1')throw Error('Unknown companion score.');
  return score.sources.map(s=>{
    const strikes=s.line.performance.impacts.map((e,i)=>{
      const normalSpeed=s.acoustics?.normalSpeeds[i];
      if(!Number.isFinite(normalSpeed))throw Error('Companion lacks a measured attack.');
      return Object.freeze({hz:e.hz/2,time:e.time,normalSpeed});
    });
    return Object.freeze({name:s.name.split(' · ')[0],strikes:Object.freeze(strikes)});
  });
}

// Stricter than Studio. Leave room for the existing launcher and thuds.
// We reserve every branch until its LAST source ends, even for damped bars.
// Full playback is booked all at once. We do not retire on a JS timer.
const MAX_SOURCES=ACOUSTIC_LIMITS.runningSources-16;
const MAX_NODES=ACOUSTIC_LIMITS.runningNodes-40;
export const YARD_BUDGET=Object.freeze({sources:MAX_SOURCES,nodes:MAX_NODES});
const reserve=(sources,graphNodes)=>sources<=MAX_SOURCES&&graphNodes<=MAX_NODES;
function attack(voice,strike,delay=0,level=1) {
  const {time,hz,normalSpeed}=strike;
  if(!Object.hasOwn(YARD_VOICES,voice)||voice==='original'||!Number.isFinite(time)||time<0||time>60||
    !Number.isFinite(normalSpeed)||normalSpeed<=0)throw Error('Missing measured attack.');
  return {time:time+delay,acousticNote:acousticNote(voice,hz,normalSpeed,1,level)};
}
export function yardAudition(voice,take,companion=null,delay=0,level=1) {
  if(!Number.isFinite(delay)||delay<0||delay>60||!take.strikes.length||
    take.strikes.length>96||(companion&&companion.strikes.length>8))throw Error('Unsupported take.');
  if(!Number.isFinite(level)||level<=0||level>1)throw Error('Invalid level.');
  const notes=take.strikes.map(s=>attack(voice,s,0,level));
  if(companion)for(const strike of companion.strikes)
    notes.push(attack('heartwood-muted-bronze-dry-v1',strike,delay,.40));
  notes.sort((a,b)=>a.time-b.time);
  let sources=0,nodes=0,duration=0;
  for(const {time,acousticNote:n} of notes){
    sources+=n.sources;nodes+=n.graphNodes;duration=Math.max(duration,time+n.duration);
  }
  if(!reserve(sources,nodes)||duration>ACOUSTIC_LIMITS.duration||
    chamberAttackOverlap(notes.map(n=>n.time))>CHAMBER_AUDIO_LIMIT)
    throw Error('Full tails exceed this study’s budget. Try solo, another voice or a shorter line. No replay started.');
  return {notes,sources,nodes,duration};
}

// A listening window is a view of an existing take, never a second recording.
// Preserve measured intervals and levels. Resolve equally dense runs by onset.
export function comparisonExcerpt(take,excerpt='whole'){
  if(excerpt==='whole')return take;
  if(!['opening','cluster'].includes(excerpt)||!take?.strikes?.length||take.strikes.length>96)
    throw Error('Choose a recorded line.');
  const events=take.strikes;
  const count=excerpt==='opening'?1:Math.min(4,events.length);
  let first=0;
  for(let i=1;i+count<=events.length;i++){
    if(events[i+count-1].time-events[i].time<events[first+count-1].time-events[first].time)first=i;
  }
  return {strikes:events.slice(first,first+count).map(s=>({...s,time:s.time-events[first].time}))};
}

// Timber owns its own launcher, mute switch and audio clock. Read that clock
// during flight. Only a replay gesture may ask the owner to unlock it.
export function createYardAudio(publish,clock){
  const base=createPlaygroundAudio({publicYard:true});
  const active=new Set();
  let route;
  let disposed=false,enabled=true,replaying=false,queued=null;
  const stop=()=>{
    const wasPlaying=replaying;
    replaying=false;
    queued=null;
    // Disconnect now. Keep the reservations until all stopped sources have
    // actually ended, even when replay immediately follows the live shot.
    for(const job of active){
      if(job.stopping)continue;
      job.stopping=true;
      for(const node of job.nodes){
        try{node.stop();}catch{/* Already stopped. */}
        try{node.disconnect();}catch{/* Already disconnected. */}
      }
    }
    if(wasPlaying&&!disposed)publish({playing:false});
  };
  const abort=()=>{
    stop();
    publish({notice:'Audio unavailable. The physical shot is unaffected.'});
  };
  function schedule(ctx,at,impact){
    const voice=impact.acousticNote;
    const nodes=scheduleAcousticImpact(ctx,at,impact,resonanceMixInput(ctx,route?.(ctx,'pitched')));
    const job={nodes,voice,pending:nodes.length};
    active.add(job);
    for(const node of nodes)node.addEventListener('ended',()=>{
      if(!active.has(job)||--job.pending)return;
      active.delete(job);
      if(!active.size&&replaying){
        if(queued){
          const begin=queued;
          queued=null;
          begin();
          return;
        }
        replaying=false;
        publish({playing:false});
      }
    },{once:true});
    if(nodes.length!==voice.sources)throw Error('Incomplete strike.');
  }
  const quiet=()=>{if(globalThis.document?.hidden)stop();};
  globalThis.document?.addEventListener('visibilitychange',quiet);
  return {
    ...base,
    routeSound(output){route=output;base.routeSound(output);},
    setEnabled(on){
      if(disposed)return;
      enabled=on===true;
      if(!enabled)stop();
      base.setEnabled(enabled);
      publish({enabled});
    },
    chargeStart(mode){stop();base.chargeStart(mode);},
    stop,
    strike(voice,strike){
      if(disposed||!enabled||voice==='original')return true;
      try{
        const ctx=clock?clock(false):base.context();
        if(!ctx||ctx.state!=='running'||globalThis.document?.hidden)return false;
        const impact=attack(voice,strike);
        let {sources,graphNodes}=impact.acousticNote;
        for(const job of active){sources+=job.voice.sources;graphNodes+=job.voice.graphNodes;}
        if(!reserve(sources,graphNodes)||active.size>=CHAMBER_AUDIO_LIMIT)return false;
        schedule(ctx,ctx.currentTime,impact);
        return true;
      }catch{abort();return false;}
    },
    replay(voice,capture,companion,delay,excerpt='whole'){
      if(disposed||!enabled||voice==='original')return;
      stop();
      let plan;
      try{
        plan=excerpt==='whole'?yardAudition(voice,capture,companion,delay)
          :yardAudition(voice,comparisonExcerpt(capture,excerpt));
      }
      catch(e){publish({notice:e.message});return;}
      try{
        const ctx=clock?clock(true):base.unlock()&&base.context();
        if(!ctx||ctx.state==='closed')throw Error('No audio.');
        const begin=()=>{
          try{
            const start=ctx.currentTime+.15;
            for(const note of plan.notes){
              if(ctx.currentTime>start+note.time)throw Error('Missed start.');
              schedule(ctx,start+note.time,note);
            }
          }catch{abort();}
        };
        replaying=true;
        publish({playing:true,notice:''});
        if(active.size)queued=begin;
        else begin();
      }catch{abort();}
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      globalThis.document?.removeEventListener('visibilitychange',quiet);
      stop();
      base.dispose();
    },
  };
}
