import Counterline from '../../places-counterline/counterline';
import {musicalIntentInstruments} from '@/lib/musical-intent-instruments';

export default function Page(){
 return <Counterline key="musical-intent-discovery" instrumentMode intentBridge exhibitionInstruments={musicalIntentInstruments()}/>;
}
