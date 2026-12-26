// Ordinary play can borrow the existing voice engine without opening a
// recorder. Resonance already schedules its own instrument on these contacts.
import {createYardAudio} from './yard-music-audio.js';
import {PITCHES} from './yard-pitch.js';
import {AUTUMN_PITCHES} from './autumn-resonance.js';
import {TIMBER_MUSIC} from './timber-resonance.js';

export function createSceneVoice(world,clock,output){
  const engine=createYardAudio(()=>{},clock);
  engine.routeSound(output);
  const voice={exchange:'marimba',autumn:'muted-bronze',timber:'rosewood'}[world];
  return {
    strike(piece,normalSpeed,time){
      const midi=world==='timber'?TIMBER_MUSIC.pitch(piece):(world==='autumn'?AUTUMN_PITCHES:PITCHES)[piece];
      if(Number.isInteger(midi))return engine.strike('heartwood-'+voice+'-dry-v1',{time,hz:440*2**((midi-69)/12),normalSpeed});
    },
    stop:engine.stop,dispose:()=>engine.dispose(),
  };
}
