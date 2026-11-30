import Counterline from '../../places-counterline/counterline';
import {musicalIntentInstruments} from '@/lib/musical-intent-instruments';
export default function Page(){return <Counterline key="counterline-score-discovery" instrumentMode intentBridge intentDestination="/lab/counterline-score" exhibitionInstruments={musicalIntentInstruments()}/>;}
