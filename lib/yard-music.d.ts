import type {SpatialConfig,SpatialSetup} from './spatial-lab-session';
import type {YardCompanion} from './yard-music-audio';
export type YardStrike=Readonly<{piece:string;time:number;point:{x:number;y:number;z:number};normalSpeed:number;note:string;midi:number;hz:number}>;
export type YardTake=Readonly<{elapsed:number;strikes:readonly YardStrike[];setup:SpatialSetup;reason:string}>;
export type YardMusicState={strikes:readonly YardStrike[];capture:YardTake|null;recording:import('./yard-recording').YardRecording|null;voice:string;live:boolean;playing:boolean;notice:string;enabled:boolean;skipped:number};
export type YardStudy={
  config:SpatialConfig;
  getSnapshot():YardMusicState;
  subscribe(callback:()=>void):()=>void;
  select(voice:string):void;
  play(companion:YardCompanion|null,delay:number):void;
  stop():void;
};
export function createYardStudy():YardStudy;
