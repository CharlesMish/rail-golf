import Counterline from '../../places-counterline/counterline';
import {shortlistInstruments} from '@/lib/shortlist-audition';

const links=[
 {href:'/lab/acoustic-listening',label:'Composition studio'},
 {href:'/lab/acoustic-listening/discover',label:'Original seven, for comparison'},
 {href:'/lab/acoustic-listening/studies',label:'Research studies, not the recommended collection'},
];

export default function Page(){
 return <Counterline key="shortlist-audition" instrumentMode intentBridge intentDestination="/lab/acoustic-listening" exhibitionInstruments={shortlistInstruments()} allowInstrumentImport={false} collectionNote="Plain Song, Departure, Clap Wicket, Open Span, Far Bells, and Rain Step are already in the Musical world list. This list is not the six composition parts. Add a phrase to the Library and it is waiting in the composition studio. The original seven stay on their own page." collectionLinks={links}/>;
}
