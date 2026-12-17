// An arrangement is a musical interpretation of three independent flights.
// The architectural record never enters a Counterline phrase or score validator.
import {isVerifiedYardRecording,recordingWorld} from './yard-recording.js';
import {yardAudition,YARD_BUDGET} from './yard-music-audio.js';
import {mergeCollectionPhrases,phraseInterpretation} from './phrase-collection.js';
import {chamberPart} from './chamber-model.js';
import {acousticPlan,ACOUSTIC_LIMITS} from './acoustic-foundry.js';
import {acousticRenderJob} from './acoustic-render-lock.js';
import {scheduleAcousticImpact} from './acoustic-voices.js';
import {chamberAttackOverlap,CHAMBER_AUDIO_LIMIT,createChamberAudio,renderChamberAudio} from './chamber-audio.js';

export function journeyPlan({take,voice,companions}) {
  if(!isVerifiedYardRecording(take))throw Error('Verify this yard recording before arranging it.');
  if(!Array.isArray(companions)||companions.length>2)throw Error('Choose up to two recordings.');
  // Check physical and acoustic identities together, even across the two sources.
  mergeCollectionPhrases([],companions.filter(c=>!c.yard).map(c=>c.phrase));
  const parts=[],instances=[],events=[];
  function addYard(source,interpretation,partId,start,pan,lower){
    if(!isVerifiedYardRecording(source))throw Error('Verify every journey before playback.');
    const place={exchange:'Exchange Yard',timber:'Timber Courtyard',autumn:'Autumn Court'}[recordingWorld(source)];
    const strikes=lower?source.strikes.map(s=>({...s,hz:s.hz/2})):source.strikes;
    const yard=yardAudition(interpretation,{strikes},null,0,partId==='lead'?1:.72);
    const part=chamberPart(partId,place);
    parts.push({...part,pan});
    instances.push({partId,sourceId:source.id,start,end:start+source.elapsed});
    yard.notes.forEach((note,impactIndex)=>events.push({
      impact:{...note,time:start+note.time},impactIndex,partId,sourceId:source.id,nodes:note.acousticNote.sources,
      graphNodes:note.acousticNote.graphNodes,lifetime:note.acousticNote.duration,
    }));
  }
  addYard(take,voice,'lead',0,0,false);
  for(const [index,slot] of companions.entries()){
    const {phrase,offset,voice,lower}=slot;
    if(!Number.isFinite(offset)||offset<0||offset>60||typeof lower!=='boolean')
      throw Error('Each entrance needs a time between 0 and 60 seconds and a register.');
    const partId='reply-'+index,pan=index===0?-.35:.35;
    if(slot.yard){
      if(phrase!==null)throw Error('Choose one recording for each reply.');
      addYard(slot.yard,voice,partId,offset,pan,lower);
      continue;
    }
    // Leave the original voice available when old records lack measured dynamics.
    if(voice!=='original-v1'&&!phrase.acoustics?.normalSpeeds?.every(v=>Number.isFinite(v)&&v>=0))
      throw Error('This companion lacks measured impacts. Choose its recorded voice.');
    const interpretation=phraseInterpretation(phrase,voice);
    Object.assign(interpretation.score.parts[0],{gain:.4,transpose:lower?-12:0});
    const counter=acousticPlan(interpretation);
    if(!counter.events.length)throw Error('Choose a companion with audible impacts.');
    parts.push({...counter.score.parts[0],id:partId,pan});
    instances.push({partId,sourceId:phrase.id,start:offset,end:offset+counter.physicalDuration});
    for(const e of counter.events)events.push({...e,partId,impact:{...e.impact,time:offset+e.impact.time}});
  }
  events.sort((a,b)=>a.impact.time-b.impact.time);
  const overlap=chamberAttackOverlap(events.map(e=>e.impact.time));
  const physicalDuration=Math.max(...instances.map(i=>i.end));
  const duration=Math.max(physicalDuration,...events.map(e=>e.impact.time+e.lifetime));
  // The complete offline graph is scheduled at once. Charge every source and
  // node through the end of the render, even non-overlapping finished voices.
  const sourceNodes=events.reduce((sum,e)=>sum+e.nodes,0);
  const graphNodes=events.reduce((sum,e)=>sum+e.graphNodes,0);
  if(sourceNodes>YARD_BUDGET.sources||graphNodes>YARD_BUDGET.nodes||overlap>CHAMBER_AUDIO_LIMIT||
    !Number.isFinite(duration)||duration>ACOUSTIC_LIMITS.duration)
    throw Error('Too many ringing notes for this mix. Choose a shorter reply or leave a part silent. No notes were cut.');
  return {composition:{parts},instances,events,overlap,attacks:events.length,physicalDuration,duration,sourceNodes,graphNodes};
}

// Pre-render once, so neither drawing a frame nor exporting can change a note.
// Offline and live paths use the same scheduler and full natural tail window.
export async function renderJourney(input,options={}) {
  const plan=journeyPlan(input);
  const result=await acousticRenderJob(()=>renderChamberAudio(input,{
    ...options,planCompiler:()=>plan,
    schedule(ctx,when,impact,route){
      const sources=scheduleAcousticImpact(ctx,when,impact,route);
      const e=plan.events.find(e=>e.impact===impact);
      if(sources.length!==e.nodes)throw Error('Incomplete voice. Nothing will play.');
      return sources;
    },
  }));
  return {...result,report:{...result.report,tail:plan.duration-plan.physicalDuration,graphNodes:plan.graphNodes}};
}

// Call prepare in the Play gesture. The Film reads this same transport clock.
// The buffer has already passed through the stereo mix, so route it directly.
export function journeyPlayer(onState){
  return createChamberAudio({
    onState,
    planCompiler(buffer){
      if(buffer.numberOfChannels!==2||!Number.isFinite(buffer.duration)||buffer.duration<=0||
        buffer.duration>ACOUSTIC_LIMITS.duration)throw Error('Invalid journey render.');
      return {duration:buffer.duration,composition:{parts:[{id:'mix'}]},instances:[{partId:'mix'}],
        events:[{partId:'mix',nodes:1,impact:{buffer,time:0}}],attacks:1,sourceNodes:1,overlap:1};
    },
    makeRoutes:ctx=>({get:()=>ctx.destination,dispose(){}}),
    schedule(ctx,when,impact,output){
      const source=ctx.createBufferSource();
      source.buffer=impact.buffer;source.connect(output);
      source.addEventListener('ended',()=>source.disconnect(),{once:true});
      source.start(when);
      return [source];
    },
  });
}
