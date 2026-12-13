import type {VectorLike,ShotSetup} from './rail-golf-v02';
import type {PlaceRecorder,PlaceRecording} from './yard-recording';
import type {YardStation} from './stations';
type Setup = ShotSetup & {carriageMode:'gate'|'lumber'};
export const TIMBER_MUSIC:Readonly<{
  world:'timber';layout:'timber-free-v1';pitchMap:'timber-pentatonic-v1';
  geometry:Readonly<Record<string,unknown>>;opening:Readonly<Setup>;
  validPiece(piece:string):boolean;
  sweepNormal(piece:string,point:VectorLike):VectorLike|null;
  validSetup(s:unknown):s is Setup;
  pitch(piece:string):number|null;
  launch(s:Setup):{station:YardStation;rail:VectorLike;muzzle:VectorLike;aim:VectorLike};
  solve(s:Setup,havok:unknown,recorder:PlaceRecorder):PlaceRecording|null;
}>;
export function createTimberObserver(recorder?:PlaceRecorder,thump?:(strength:number)=>void):{
  beforeStep(time:number,velocity:VectorLike):void;
  contact(name:string,event:{point?:VectorLike|null;normal?:VectorLike|null}):void;
  sweep(event:{kind:string;amount:number;point:VectorLike},velocity:VectorLike):void;
};
