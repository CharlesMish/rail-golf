import Counterline from '../../places-counterline/counterline';
import {shortlistInstruments} from '@/lib/shortlist-audition';

const links=[
 {href:'/lab/counterline-placement',label:'Composition studio'},
 {href:'/lab/counterline-placement/discover',label:'Original seven, for comparison'},
 {href:'/lab/counterline-placement/studies',label:'Research studies, not the recommended collection'},
];

export default function Page(){
 return <Counterline key="shortlist-audition" instrumentMode intentBridge intentDestination="/lab/counterline-placement" exhibitionInstruments={shortlistInstruments()} allowInstrumentImport={false} collectionNote="Plain Song, Departure, Clap Wicket, Open Span, Far Bells, and Rain Step are already in the Musical world list. This list is not the six composition parts. Add a phrase to the Library and it is waiting in the composition studio. The original seven stay on their own page." collectionLinks={links}/>;
}
