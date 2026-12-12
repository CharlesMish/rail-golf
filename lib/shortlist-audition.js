import {appendInstrument,INSTRUMENT_IMPORT_LIMIT} from './instrument-foundry.js';
import {isPlayableInstrument} from './playable-collection.js';
import plainSong from '../worlds/instruments/studies/plain-song-v1/instrument.json' with {type:'json'};
import departure from '../worlds/instruments/studies/exchange-departure-v1/instrument.json' with {type:'json'};
import clapWicket from '../worlds/instruments/studies/clap-wicket-v1/instrument.json' with {type:'json'};
import openSpan from '../worlds/instruments/studies/open-span-v1/instrument.json' with {type:'json'};
import farBells from '../worlds/instruments/studies/far-bells-v1/instrument.json' with {type:'json'};
import rainStep from '../worlds/instruments/studies/rain-step-v1/instrument.json' with {type:'json'};
import glassShelves from '../worlds/instruments/studies/glass-shelves-v1/instrument.json' with {type:'json'};
import facetedArc from '../worlds/instruments/studies/faceted-arc-v1/instrument.json' with {type:'json'};

// Recommended play collection. Six instruments, assembled with the existing
// import bound. This is not the six-part composition limit, and it does not
// replace the original seven. Glass Shelves and Faceted Arc stay out.
const SHORTLIST=[plainSong,departure,clapWicket,openSpan,farBells,rainStep];
const STUDIES=[glassShelves,facetedArc];

function curated(definitions){
 if(definitions.length>INSTRUMENT_IMPORT_LIMIT)throw Error('A curated visit cannot exceed the existing six-instrument bound.');
 return definitions.reduce((catalog,value)=>appendInstrument(catalog,value),[]);
}

export function shortlistInstruments(){return curated(SHORTLIST);}
export function researchStudyInstruments(){return curated(STUDIES);}
export function shortlistRestorePath(worldId){
 if(SHORTLIST.some(value=>value.preset.id===worldId))return '/lab/counterline-placement/shortlist';
 if(STUDIES.some(value=>value.preset.id===worldId))return '/lab/counterline-placement/studies';
 if(isPlayableInstrument(worldId))return '/lab/counterline-playable';
 return '/lab/counterline-placement/discover';
}
