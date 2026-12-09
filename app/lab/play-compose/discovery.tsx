import Counterline from '../places-counterline/counterline';
import {playableInstruments} from '@/lib/playable-collection';
import {musicalIntentInstruments} from '@/lib/musical-intent-instruments';
import {shortlistInstruments,researchStudyInstruments} from '@/lib/shortlist-audition';
import {PLAY_COMPOSE_COLLECTIONS} from '@/lib/play-compose-collections';

const collections={
 new:{instruments:playableInstruments,path:'/lab/play-compose/discover',note:'Answering Bow, Ricochet Hall, Far Floor, Cloister and Rain Garden. Five independent places to find your next phrase.'},
 original:{instruments:musicalIntentInstruments,path:'/lab/play-compose/original',note:'All seven original instruments, with their original geometry, pitches and opening setups.'},
 shortlist:{instruments:shortlistInstruments,path:'/lab/play-compose/shortlist',note:'The six Grok shortlist instruments remain unchanged. Explore a short contribution or a longer physical journey.'},
 studies:{instruments:researchStudyInstruments,path:'/lab/play-compose/studies',note:'Glass Shelves and Faceted Arc remain separate research comparisons, outside the three main collections.'},
};
export default function Discovery({collection}:{collection:keyof typeof collections}){
 const chosen=collections[collection];
 return <Counterline key={chosen.path} directAim instrumentMode intentBridge intentDestination="/lab/play-compose" exhibitionInstruments={chosen.instruments()} allowInstrumentImport={false} collectionPath={chosen.path} collectionOptions={[...PLAY_COMPOSE_COLLECTIONS,...(collection==='studies'?[{href:chosen.path,label:'Research comparisons · 2'}]:[])]} collectionNote={`${chosen.note} Drag to aim; hold and release Space or Fire. Collect a phrase, then return to compose. No sound starts when you restore a setup.`} collectionLinks={[
  {href:'/lab/play-compose',label:'Play & Compose studio'},
  {href:'/lab/play-compose/audition',label:'Matched voice audition'},
  {href:'/lab/play-compose/studies',label:'Research comparisons'},
  {href:collection==='original'?'/lab/acoustic-listening/discover':collection==='shortlist'?'/lab/acoustic-listening/shortlist':'/lab/counterline-playable',label:'Previous comparison route'},
 ]}/>;
}
