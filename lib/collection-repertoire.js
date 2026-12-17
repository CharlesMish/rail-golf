import {musicalIntentInstruments} from './musical-intent-instruments.js';
import {playableInstruments} from './playable-collection.js';
import {shortlistInstruments,researchStudyInstruments} from './shortlist-audition.js';
const definitions=[...musicalIntentInstruments(),...playableInstruments(),...shortlistInstruments(),...researchStudyInstruments()];
export const COLLECTION_REPERTOIRE=Object.freeze([
 {id:'featured',href:'/lab/collection-expression/discover',label:'Featured repertoire · 6',ids:['descending-resonance','chime-terraces','hairpin-fable-v1','ricochet-hall-v1','open-span-floor-v1','cloister-v1']},
 {id:'explore',href:'/lab/collection-expression/explore',label:'Further listening · 4',ids:['exchange','antiphonal-arc-v1','answering-bow-v1','rain-garden-v1']},
 {id:'variants',href:'/lab/collection-expression/variants',label:'Variants · 6',ids:['plain-song-v1','exchange-departure-v1','clap-wicket-v1','open-span-v1','far-bells-v1','rain-step-v1']},
 {id:'studies',href:'/lab/collection-expression/studies',label:'Studies & comparisons · 4',ids:['rain-court-v1','reply-benches-v1','glass-shelves-v1','faceted-arc-v1']},
]);
export function collectionInstruments(group='featured'){const entry=COLLECTION_REPERTOIRE.find(g=>g.id===group);if(!entry)throw Error('Unknown repertoire group.');return entry.ids.map(id=>{const found=definitions.find(i=>i.preset.id===id);if(!found)throw Error(`Missing instrument ${id}`);return found;});}
export function collectionRestorePath(worldId){return COLLECTION_REPERTOIRE.find(g=>g.ids.includes(worldId))?.href??'/lab/collection-expression/discover';}
