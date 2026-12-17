import Counterline from '../../places-counterline/counterline';
import {shortlistInstruments} from '@/lib/shortlist-audition';

const links=[
 {href:'/lab/counterline-playable',label:'New instruments'},
 {href:'/lab/counterline-playable/original',label:'Original seven, direct controls'},
 {href:'/lab/counterline-placement/shortlist',label:'The same six, classic controls'},
];

export default function Page(){
 return <Counterline key="playable-shortlist" directAim instrumentMode intentBridge intentDestination="/lab/counterline-placement" exhibitionInstruments={shortlistInstruments()} allowInstrumentImport={false} collectionNote="The shortlist six, unchanged, with direct drag and Space controls." collectionLinks={links}/>;
}
