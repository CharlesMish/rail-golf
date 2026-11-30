import Counterline from '../../places-counterline/counterline';
import {musicalIntentInstruments} from '@/lib/musical-intent-instruments';
export default function Page(){return <Counterline key="counterline-placement-discovery" instrumentMode intentBridge intentDestination="/lab/counterline-placement" exhibitionInstruments={musicalIntentInstruments()}/>;}
