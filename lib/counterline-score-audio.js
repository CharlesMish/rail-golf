// A musical interpretation of immutable captures, through the existing shared
// scheduler and resonators. Changing rate never creates or simulates a shot.
import {CHAMBER_AUDIO_LIMIT,CHAMBER_AUDIO_TAIL,chamberAttackOverlap,createChamberAudio,renderChamberAudio,chamberBufferToWav} from './chamber-audio.js';
import {compileScoreComposition} from './counterline-score-model.js';
import {intentMidiHz,intentMidiNote} from './musical-intent-model.js';
import {counterlineRecordedImpacts} from './counterline-recording.js';
import {impactAcoustics} from './worldcraft-resonance.js';

export function scoreAudioPlan(input){
 const compiled=compileScoreComposition(input),clips=new Map(compiled.score.clips.map(c=>[c.id,c])),tunings=new Map(compiled.score.tunings.map(t=>[t.id,t]));
 const events=compiled.instances.flatMap(instance=>{
  const {part,source,playbackRate}=instance;
  if(part.muted||part.gain===0)return [];
  const tuning=tunings.get(clips.get(instance.clipId).tuningId);
  return counterlineRecordedImpacts(source.line,source.acoustics).flatMap((impact,impactIndex)=>{
   if(!(impact.gain>0))return [];
   const pitch=['bank','ramp','plate','block'].includes(impact.role)?tuning?.pitches.find(p=>p.piece===impact.piece):undefined;
   const voiced={...impact,time:instance.start+impact.time/playbackRate,hz:(pitch?intentMidiHz(pitch.midi):impact.hz)*2**(part.transpose/12),gain:impact.gain*part.gain,...(pitch?{note:intentMidiNote(pitch.midi),degree:null}:{})};
   const voice=impactAcoustics(voiced).voice;
   if(!voice)throw Error('This source has an unsupported recorded voice.');
   return [{instanceId:instance.id,sourceId:source.id,partId:part.id,impactIndex,originalTime:impact.time,originalHz:impact.hz,playbackRate,pan:part.pan,impact:voiced,nodes:voice.partials.length+(voice.noise>0?1:0)}];
  });
 }).sort((a,b)=>a.impact.time-b.impact.time||a.partId.localeCompare(b.partId)||a.impactIndex-b.impactIndex);
 // Rate can compress attacks into the same unscaled resonator-tail window.
 // Validate AFTER the transformation; gain reduction cannot evade this bound.
 const overlap=chamberAttackOverlap(events.map(event=>event.impact.time));
 if(overlap>CHAMBER_AUDIO_LIMIT)throw Error(`This arrangement needs ${overlap} overlapping attacks; the supported limit is ${CHAMBER_AUDIO_LIMIT}. Move entrances apart, reduce rate or mute a part. No notes were discarded.`);
 return {...compiled,events,overlap,attacks:events.length,sourceNodes:events.reduce((sum,event)=>sum+event.nodes,0),physicalDuration:compiled.duration,duration:compiled.duration+CHAMBER_AUDIO_TAIL};
}

export function createScoreAudio(options={}){return createChamberAudio({...options,planCompiler:scoreAudioPlan});}
export async function renderScoreAudio(input,options={}){
 // Capture the interpreted score before awaiting: edits cannot alter an export
 // already in progress or relabel its physical/musical origin in the report.
 const plan=scoreAudioPlan(input);
 const {buffer,report}=await renderChamberAudio(input,{...options,planCompiler:()=>plan});
 return {buffer,report:{...report,preRoll:plan.preRoll,rates:plan.score.clips.map(clip=>({clipId:clip.id,rate:clip.rate})),interpretation:'Recorded physical captures with reversible surface tuning and uniform performance rate; original pitches and natural resonator decays are preserved unless explicitly tuned or transposed.'}};
}
export async function renderScoreWav(input,options={}){const {buffer,report}=await renderScoreAudio(input,options);return {bytes:chamberBufferToWav(buffer),metrics:report};}
