// One code-owned interpretation over the unchanged Chamber scheduler, routing,
// acoustic engine and 36-attack admission budget. No new physical projectile.
import {chamberAudioPlan,createChamberAudio,renderChamberAudio,chamberBufferToWav} from './chamber-audio.js';
import {compileIntentComposition,intentMidiHz,intentMidiNote} from './musical-intent-model.js';
export function intentAudioPlan(input){
 const compiled=compileIntentComposition(input),base=chamberAudioPlan(compiled.composition),instances=new Map(base.instances.map(i=>[i.id,i])),clips=new Map(compiled.intent.clips.map(c=>[c.id,c])),tunings=new Map(compiled.intent.tunings.map(t=>[t.id,t]));
 const events=base.events.map(event=>{
  const instance=instances.get(event.instanceId),tuning=tunings.get(clips.get(instance.clipId).tuningId),pitch=tuning?.pitches.find(p=>p.piece===event.impact.piece);
  // Fixed-pitch target thunks are not tunable instrument surfaces.
  if(!pitch||!['bank','ramp','plate','block'].includes(event.impact.role))return event;
  return {...event,impact:{...event.impact,hz:intentMidiHz(pitch.midi)*2**(instance.part.transpose/12),note:intentMidiNote(pitch.midi),degree:null}};
 });
 return {...base,intent:compiled.intent,preRoll:compiled.preRoll,placements:compiled.placements,events};
}
export function createIntentAudio(options={}){return createChamberAudio({...options,planCompiler:intentAudioPlan});}
export async function renderIntentAudio(input,options={}){const plan=intentAudioPlan(input);const {buffer,report}=await renderChamberAudio(input,{...options,planCompiler:()=>plan});return {buffer,report:{...report,preRoll:plan.preRoll,interpretation:'Reversible surface tuning; full original physical paths and contact intervals'}};}
export async function renderIntentWav(input,options={}){const {buffer,report}=await renderIntentAudio(input,options);return {bytes:chamberBufferToWav(buffer),metrics:report};}
