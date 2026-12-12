import type {ChamberPhrase} from './chamber-model';
import type {YardRecording} from './yard-recording';

export type JourneySource=YardRecording|ChamberPhrase['line'];
export function createJourneyView(canvas:HTMLCanvasElement,source:JourneySource):{
  resize():void;
  draw(clock:number,offset:number):number;
};
