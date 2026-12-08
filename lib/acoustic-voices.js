// Code-owned acoustic identities. These never become collision materials.
import {notePlan5} from './acoustic-donors/heartwood/engine5.js';
import {renderStrike} from './acoustic-donors/heartwood/strike.js';
import {HUSK_CLAP, scheduleVoice} from './acoustic-donors/hatchery-clap.js';
import {scheduleImpact} from './worldcraft-resonance.js';

export const ACOUSTIC_VOICES = Object.freeze([
 {id:'original-v1',name:'Original capture',description:'Recorded acoustic interpretation, including any historical tuned timber.'},
 {id:'heartwood-marimba-dry-v1',name:'Heartwood · concert marimba',description:'Dry pass-5 contact excitation; register-dependent wooden resonance.'},
 {id:'heartwood-bronze-dry-v1',name:'Heartwood · bronze pair',description:'Dry paired bronze modes; full ringing decay, no note-off.'},
 {id:'hatchery-husk-clap-struck-v1',name:'Hatchery · Husk clap',description:'Fixed FM/noise patch. Explicit strike gate: attack + decay + 10 ms, then full release.'},
]);
const REF={profile:0,soft:.5,position:.4,damping:.42,velocity:.72,preserve:true,metal:false,voice:'original',shape:0,richness:.5,tail:.5,beat:.35,fm:.3,ring:false,octave:0,coupling:0,resonance:.3,length:1,fadeIn:0,release:.055,engine:5,impact:.5,room:0,spread:0};
const SETTINGS={
 'heartwood-marimba-dry-v1':{...REF,profile:.5,soft:.45,position:.42,damping:.36,richness:.55,coupling:.35,resonance:.75,impact:.45,tail:.45},
 'heartwood-bronze-dry-v1':{...REF,voice:'bronze',soft:.25,position:.32,damping:.28,shape:.25,richness:.6,tail:.7,beat:.4,ring:true,resonance:0,impact:.35},
};
export const HUSK_GATE=HUSK_CLAP.attack+HUSK_CLAP.decay+.01;
export function acousticNote(voiceId,hz,normalSpeed,storedGain,partGain=1){
 if(!SETTINGS[voiceId] && voiceId!=='hatchery-husk-clap-struck-v1')throw Error('Unknown synthesis voice.');
 if(!Number.isFinite(hz)||hz<32.703||hz>4186.01)throw Error('Revoicing supports C1–C8; use Original for pitches outside this audition range.');
 const measured=Number.isFinite(normalSpeed)&&normalSpeed>=0;
 const velocity=measured?Math.max(.02,Math.min(1,normalSpeed/32)):.72;
 // Historical gain controls loudness; it is NEVER inverted into a physical speed.
 const level=partGain*(measured?1:storedGain);
 if(SETTINGS[voiceId]){
  const plan=notePlan5({...SETTINGS[voiceId],velocity},69+12*Math.log2(hz/440),44100);
  plan.amplitude*=level;
  const sources=plan.partials.length+(plan.strike?1:0);
  return {kind:'heartwood',plan,velocity,dynamics:measured?'measured-face-speed':'stored-gain-fixed-colour',duration:plan.duration,sources,graphNodes:sources+3+plan.partials.length+plan.partials.filter(p=>p.rise).length};
 }
 return {kind:'hatchery',hz,velocity,level:level*.35,dynamics:measured?'measured-face-speed':'stored-gain-fixed-colour',duration:HUSK_GATE+HUSK_CLAP.release+.06,sources:3,graphNodes:12};
}
function heartwood(ctx,start,plan,output){
 const nodes=[],sources=[];
 const gain=(target,value)=>{const n=ctx.createGain();n.gain.value=value;n.connect(target);nodes.push(n);return n;};
 const end=start+plan.duration, ending=gain(output,1);
 ending.gain.setValueAtTime(1,end-.08);ending.gain.linearRampToValueAtTime(0,end);
 const entrance=gain(ending,1),attack=gain(entrance,0);
 attack.gain.setTargetAtTime(plan.amplitude,start,plan.attack);
 for(const partial of plan.partials){
  const decay=gain(attack,partial.weight);decay.gain.setTargetAtTime(0,start,partial.decay);
  let target=decay;
  if(partial.rise){target=gain(decay,0);target.gain.setTargetAtTime(1,start,partial.rise);}
  const osc=ctx.createOscillator();osc.frequency.value=partial.frequency;osc.connect(target);sources.push(osc);
 }
 if(plan.strike){const samples=renderStrike(plan.strike,ctx.sampleRate),buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.copyToChannel(samples,0);const source=ctx.createBufferSource();source.buffer=buffer;source.connect(attack);sources.push(source);}
 let remaining=sources.length,cleaned=false;
 const disconnects=[...nodes,...sources].map(node=>node.disconnect.bind(node));
 const cleanup=()=>{if(cleaned)return;cleaned=true;disconnects.forEach(disconnect=>disconnect());};
 for(const source of sources){source.addEventListener('ended',()=>{if(--remaining===0)cleanup();},{once:true});source.disconnect=cleanup;source.start(start);source.stop(end);}
 return sources;
}
export function scheduleAcousticImpact(ctx,time,impact,output){
 const note=impact.acousticNote;
 if(!note)return scheduleImpact(ctx,time,impact,output);
 if(note.kind==='heartwood')return heartwood(ctx,time,note.plan,output);
 // No random live offset: same physical event -> same noise in live and offline.
 return scheduleVoice(ctx,output,null,69+12*Math.log2(note.hz/440),time,HUSK_GATE,note.level,impact.noiseOffset??0,note.velocity);
}
