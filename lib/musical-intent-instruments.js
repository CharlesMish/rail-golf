import {exhibitionInstruments} from './instrument-exhibition.js';
import {appendInstrument} from './instrument-foundry.js';
import rainCourt from '../worlds/instruments/studies/rain-court-v1/instrument.json' with {type:'json'};
import replyBenches from '../worlds/instruments/reply-benches-v1/instrument.json' with {type:'json'};
// Provisional studies, available only in this audition. Original exhibition unchanged.
export function musicalIntentInstruments(){return [rainCourt,replyBenches].reduce((all,definition)=>appendInstrument(all,definition),exhibitionInstruments());}
