import Counterline from '../places-counterline/counterline';
import {playableInstruments} from '@/lib/playable-collection';

const links=[
 {href:'/lab/counterline-playable/original',label:'Original seven, direct controls'},
 {href:'/lab/counterline-playable/shortlist',label:'Shortlist six, direct controls'},
 {href:'/lab/counterline-placement/discover',label:'Original seven, classic controls'},
 {href:'/lab/bow-court',label:'Bow Court (geometry study)'},
 {href:'/lab/counterline-placement',label:'Composition studio'},
];

export default function Page(){
 return <Counterline key="playable-workshop" directAim instrumentMode intentBridge intentDestination="/lab/counterline-placement" exhibitionInstruments={playableInstruments()} allowInstrumentImport={false} collectionNote="New and revised instruments for play. Drag the scene to aim; hold Space and release to fire. The exact sliders are still in the panel. Add a phrase to the Library and it waits in the composition studio." collectionLinks={links}/>;
}
