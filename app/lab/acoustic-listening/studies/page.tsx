import Counterline from '../../places-counterline/counterline';
import {researchStudyInstruments} from '@/lib/shortlist-audition';

const links=[
 {href:'/lab/acoustic-listening/shortlist',label:'Recommended shortlist'},
 {href:'/lab/acoustic-listening/discover',label:'Original seven, for comparison'},
];

export default function Page(){
 return <Counterline key="shortlist-research-studies" instrumentMode intentBridge intentDestination="/lab/acoustic-listening" exhibitionInstruments={researchStudyInstruments()} allowInstrumentImport={false} collectionNote="Glass Shelves and Faceted Arc are optional research studies, not the recommended collection." collectionLinks={links}/>;
}
