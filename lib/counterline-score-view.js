// Read-only score notation. No contact editing, simulation or source mutation.
import {counterlineRecordedImpacts} from './counterline-recording.js';
import {intentMidiHz} from './musical-intent-model.js';

/** Call once for an admitted composition change, never on a playback tick. */
export function scoreMidiLabel(midi){
 if(!Number.isInteger(midi)||midi<0||midi>127)throw Error('Unsupported MIDI display pitch.');
 return `${['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi%12]}${Math.floor(midi/12)-1}`;
}

export function scorePitchContours(score,{originalPitches=false}={}){
 const sources=new Map(score.sources.map(source=>[source.id,counterlineRecordedImpacts(source.line,source.acoustics)]));
 const parts=new Map(score.parts.map(part=>[part.id,part]));
 const tunings=new Map(score.tunings.map(tuning=>[tuning.id,tuning]));
 return score.clips.map(clip=>{
  const part=parts.get(clip.partId),tuning=originalPitches?null:tunings.get(clip.tuningId);
  return {clipId:clip.id,muted:part.muted||part.gain===0,notes:sources.get(clip.sourceId).map((impact,index)=>{
   const pitch=['bank','ramp','plate','block'].includes(impact.role)?tuning?.pitches.find(value=>value.piece===impact.piece):null;
   const hz=(pitch?intentMidiHz(pitch.midi):impact.hz)*2**(part.transpose/12);
   const midi=impact.material==='thunk'?null:Math.round(69+12*Math.log2(hz/440));
   return {index,time:impact.time,hz,midi,note:midi===null?'unpitched':scoreMidiLabel(midi),piece:impact.piece,gain:impact.gain,audible:impact.gain>0,qualifying:impact.gain>=.02};
  })};
 });
}

/** Every lane shares one absolute register; empty scores retain C3–C5. */
export function scorePitchRange(contours){
 const pitches=contours.flatMap(contour=>contour.notes.flatMap(note=>note.midi===null?[]:[note.midi]));
 if(!pitches.length)return {min:48,max:72};
 let min=Math.floor(Math.min(...pitches)/12)*12,max=Math.ceil((Math.max(...pitches)+1)/12)*12;
 if(max-min<24){min-=12;}
 return {min,max};
}

export function scoreTimeLabel(seconds,grid){
 if(grid.view==='seconds'||seconds<0)return `${Number(seconds.toFixed(3))} s`;
 const beats=seconds*grid.bpm/60,bar=Math.floor((beats+1e-8)/4)+1,beat=beats-(bar-1)*4+1;
 return `${bar}.${Number(beat.toFixed(3))}`;
}

/** Cheap part-change preview over already interpreted notes; no capture reads. */
export function transposeScoreContour(contour,semitones,muted){
 return {...contour,muted,notes:contour.notes.map(note=>{
  const midi=note.midi===null?null:note.midi+semitones;
  return {...note,hz:note.hz*2**(semitones/12),midi,note:midi===null?'unpitched':scoreMidiLabel(midi)};
 })};
}
