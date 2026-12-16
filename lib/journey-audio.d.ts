import type {ChamberPhrase} from './chamber-model';
import type {ChamberAudioNotice,ChamberAudioMetrics} from './chamber-audio';
import type {YardRecording} from './yard-recording';

export type ReplySettings={voice:string;offset:number;lower:boolean};
export type YardReply=ReplySettings&{phrase:null;yard:YardRecording;title:string;captureVoice?:string};
export type JourneyReply=YardReply|(ReplySettings&{phrase:ChamberPhrase;yard?:never});
export type JourneyInput={take:YardRecording;voice:string;companions:readonly JourneyReply[]};
export type JourneyPlan={attacks:number;sourceNodes:number;graphNodes:number;duration:number;physicalDuration:number};
export function journeyPlan(input:JourneyInput):JourneyPlan;
export function renderJourney(input:JourneyInput,options?:{signal?:AbortSignal}):Promise<{buffer:AudioBuffer;report:ChamberAudioMetrics&{graphNodes:number}}>;
export function journeyPlayer(onState:(state:ChamberAudioNotice)=>void):{
  prepare():Promise<boolean>;play(buffer:AudioBuffer):boolean;elapsed():number|null;stop():void;dispose():void;
};
