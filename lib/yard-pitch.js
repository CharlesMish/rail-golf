// Shared by live playback and the architectural evidence checker.
import {EXCHANGE_RAMP_LAYOUT} from './places-architecture.js';
import {contactStrike, WORLDCRAFT_RESONANCE_HOLD} from './worldcraft-resonance.js';

export const LONG_OPENING = Object.freeze({
  railIndex:0, yaw:-24, elevation:16, charge:.69, carriageMode:'forecourt',
});
export const MAP_ID='exchange-pentatonic-v1';
// Lower register for foundations, middle for walls, upper for roofs. Each
// structural piece has a stable pitch, including repeated visits. C major
// pentatonic shares pitch classes with the short Counterline studies.
export const PITCHES=Object.freeze({
  'west-abutment':55, 'east-abutment':57, 'west-pier':60, 'east-pier':62,
  'viaduct-deck':67, 'west-parapet':72, 'east-parapet':76,
  'loading-ramp':64, 'loading-crate':62, 'freight-dock':48,
  'west-loading-gallery':69, 'west-store':64, 'west-store-roof':76,
  'station-platform':52, 'station-hall':67, 'station-roof':79,
  'far-retaining-wall':60, 'west-retaining-wall':55, 'east-retaining-wall':57,
  'signal-house':69, 'signal-roof':81, 'maintenance-canopy':74,
  'maintenance-pier--1--1':55, 'maintenance-pier--1-1':60,
  'maintenance-pier-1--1':57, 'maintenance-pier-1-1':64,
});
const noteName=midi=>['C','','D','','E','','','G','','A'][midi%12]+(Math.floor(midi/12)-1);
const hz=midi=>440*2**((midi-69)/12);
const elapsedTicks=seconds=>Math.round(seconds*120);
const HOLD=elapsedTicks(WORLDCRAFT_RESONANCE_HOLD);
const MAX_IMPACTS=96;
const exchange=Object.freeze({
  layout:EXCHANGE_RAMP_LAYOUT,pitchMap:MAP_ID,
  pitch:piece=>Object.hasOwn(PITCHES,piece)?PITCHES[piece]:null,
});
export function createYardRecorder(setup) {
  return createPlaceNotes(exchange,setup,'exchange-');
}

// Share the face-speed gate and per-piece quiet interval, without coupling
// musical articulations to a redirect, discovery or the painted materials.
export function createPlaceNotes(place,setup,prefix='') {
  const touches=new Map(), strikes=[];
  let incoming=null, excess=false;
  return {
    beforeStep(velocity){incoming={x:velocity.x,y:velocity.y,z:velocity.z};},
    contact(body,time,event){
      if(typeof body!=='string'||!body.startsWith(prefix)||!Number.isFinite(time)||time<0||time>60)return null;
      const piece=body.slice(prefix.length);
      const midi=place.pitch(piece,event);
      if(!Number.isInteger(midi))return null;
      const tick=elapsedTicks(time),prior=touches.get(piece);
      touches.set(piece,tick);
      if(prior!==undefined&&tick-prior<=HOLD)return null;
      const {normalSpeed,point}=contactStrike(event,incoming);
      if(!point||!Number.isFinite(normalSpeed)||normalSpeed<1.25||
        !['x','y','z'].every(k=>Number.isFinite(event.normal?.[k])))return null;
      if(strikes.length>=MAX_IMPACTS){excess=true;return null;}
      const strike=Object.freeze({piece,time,point:Object.freeze(point),normalSpeed,
        midi,note:noteName(midi),hz:hz(midi)});
      strikes.push(strike);
      return strike;
    },
    finish(elapsed,reason){
      const terminal=reason==='first-ground-contact'||reason==='out-of-bounds'||
        reason===(place.world==='timber'?'time-limit':'settled');
      if(excess||!terminal||!Number.isFinite(elapsed)||elapsed<=0||elapsed>60)return null;
      return Object.freeze({format:'rail-golf-yard-music',version:1,layout:place.layout,
        pitchMap:place.pitchMap,setup:Object.freeze({...setup}),elapsed,reason,
        strikes:Object.freeze([...strikes])});
    },
    get excess(){return excess;},
  };
}
