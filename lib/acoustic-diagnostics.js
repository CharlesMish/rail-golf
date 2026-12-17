import {acousticRenderJob} from './acoustic-render-lock.js';
// Explicit synthetic calibration, never a captured or predicted physical shot.
import {acousticNote,scheduleAcousticImpact} from './acoustic-voices.js';
import {resonanceMixInput} from './worldcraft-resonance.js';
export async function measureAcousticVoices(options={}){return acousticRenderJob(()=>measure(options));}
async function measure({signal,curated=false}={}){
 if(!globalThis.OfflineAudioContext)throw Error('OfflineAudioContext unavailable.');
 const rows=[];
 for(const voice of (curated?['heartwood-marimba-dry-v1','heartwood-rosewood-dry-v1','heartwood-marimba-damped-v1']:['heartwood-marimba-dry-v1','heartwood-bronze-dry-v1','hatchery-husk-clap-struck-v1']))for(const midi of [48,60,72])for(const speed of [4,16,28]){
  if(signal?.aborted)throw Error('Calibration cancelled.');
  const note=acousticNote(voice,440*2**((midi-69)/12),speed,.5),length=Math.ceil((note.duration+.01)*44100);
  const render=async()=>{const ctx=new OfflineAudioContext(1,length,44100),sources=scheduleAcousticImpact(ctx,0,{acousticNote:note,noiseOffset:.375},resonanceMixInput(ctx));try{return await ctx.startRendering();}finally{for(const s of sources)s.disconnect();}};
  const started=performance.now(),first=await render();
  if(signal?.aborted)throw Error('Calibration cancelled.');
  const second=await render(),a=first.getChannelData(0),b=second.getChannelData(0);
  let peak=0,energy=0,difference=0,clipped=0,endPeak=0;const windows=[0,.06,.5,1,2,3,6,60].slice(0,-1).map((start,i)=>({start,end:[.06,.5,1,2,3,6,60][i],energy:0,peak:0}));
  for(let i=0;i<a.length;i++){peak=Math.max(peak,Math.abs(a[i]));energy+=a[i]*a[i];const window=windows.find(w=>i/44100>=w.start&&i/44100<w.end);if(window){window.energy+=a[i]*a[i];window.peak=Math.max(window.peak,Math.abs(a[i]));}difference=Math.max(difference,Math.abs(a[i]-b[i]));if(Math.abs(a[i])>=1)clipped++;if(i>=a.length-441)endPeak=Math.max(endPeak,Math.abs(a[i]));}
  rows.push({voice,midi,syntheticFaceSpeed:speed,duration:note.duration,sources:note.sources,graphNodes:note.graphNodes,peak,energy,windows,rms:Math.sqrt(energy/a.length),clipped,endPeak,repeatMaxDifference:difference,twoRendersMs:performance.now()-started});
 }
 if(signal?.aborted)throw Error('Calibration cancelled.');
 return {kind:'Synthetic fixed-input acoustic calibration; not physical capture evidence',sampleRate:44100,rows};
}
