import Counterline from '../../places-counterline/counterline';
import {researchStudyInstruments} from '@/lib/shortlist-audition';

const links=[
 {href:'/lab/counterline-placement/shortlist',label:'Recommended shortlist'},
 {href:'/lab/counterline-placement/discover',label:'Original seven, for comparison'},
];

export default function Page(){
 return <Counterline key="shortlist-research-studies" instrumentMode intentBridge intentDestination="/lab/counterline-placement" exhibitionInstruments={researchStudyInstruments()} allowInstrumentImport={false} collectionNote="Glass Shelves and Faceted Arc are optional research studies, not the recommended collection." collectionLinks={links}/>;
}
