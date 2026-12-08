import {appendInstrument,INSTRUMENT_IMPORT_LIMIT} from './instrument-foundry.js';
import cloister from '../worlds/instruments/playable/cloister-v1/instrument.json' with {type:'json'};
import rainGarden from '../worlds/instruments/playable/rain-garden-v1/instrument.json' with {type:'json'};
// Instrument v2: the curved-receiver geometry contract. Recordable, restorable and filmed like any other.
import answeringBow from '../worlds/instruments/curved/answering-bow-v1/instrument.json' with {type:'json'};
import openSpanFloor from '../worlds/instruments/playable/open-span-floor-v1/instrument.json' with {type:'json'};
import ricochetHall from '../worlds/instruments/playable/ricochet-hall-v1/instrument.json' with {type:'json'};

// Playable-instrument workshop. New and revised instruments only; every original
// and shortlist instrument keeps its own file, identity and page.
const PLAYABLE=[answeringBow,ricochetHall,openSpanFloor,cloister,rainGarden];
export function playableInstruments(){
 if(PLAYABLE.length>INSTRUMENT_IMPORT_LIMIT)throw Error('A curated visit cannot exceed the existing six-instrument bound.');
 return PLAYABLE.reduce((catalog,value)=>appendInstrument(catalog,value),[]);
}
export function isPlayableInstrument(worldId){return PLAYABLE.some(value=>value.preset.id===worldId);}
