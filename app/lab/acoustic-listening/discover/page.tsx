import Counterline from '../../places-counterline/counterline';
import {musicalIntentInstruments} from '@/lib/musical-intent-instruments';
export default function Page(){return <Counterline key="counterline-placement-discovery" instrumentMode intentBridge intentDestination="/lab/acoustic-listening" exhibitionInstruments={musicalIntentInstruments()} collectionNote="These are the original seven instruments, kept for comparison. The recommended shortlist is a separate list and does not replace them." collectionLinks={[{href:'/lab/acoustic-listening/shortlist',label:'Shortlist audition'}]}/>;}
