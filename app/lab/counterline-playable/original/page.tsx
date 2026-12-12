import Counterline from '../../places-counterline/counterline';
import {musicalIntentInstruments} from '@/lib/musical-intent-instruments';

const links=[
 {href:'/lab/counterline-playable',label:'New instruments'},
 {href:'/lab/counterline-playable/shortlist',label:'Shortlist six, direct controls'},
 {href:'/lab/counterline-placement/discover',label:'The same seven, classic controls'},
];

export default function Page(){
 return <Counterline key="playable-original-seven" directAim instrumentMode intentBridge intentDestination="/lab/counterline-placement" exhibitionInstruments={musicalIntentInstruments()} allowInstrumentImport={false} collectionNote="The original seven instruments, unchanged, with direct drag and Space controls. Compare with the classic page to hear what the controls alone change." collectionLinks={links}/>;
}
