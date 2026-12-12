import type {SpatialSetup,SpatialStation} from './spatial-lab-session';
import type {VectorLike} from './rail-golf-v02';
import type {ExchangeSolid} from './places-architecture';
import type {YardTake} from './yard-music';
type V=Readonly<VectorLike>;
export type YardRecording=YardTake&Readonly<{
  id:string;build:string;format:'rail-golf-yard-recording';version:1;
  layout:string;pitchMap:string;radius:number;mass:number;gravity:number;hz:120;
  setup:Readonly<SpatialSetup>;
  geometry:Readonly<{ground:Readonly<ExchangeSolid>;solids:readonly Readonly<ExchangeSolid>[]}>;
  launch:Readonly<{station:Readonly<SpatialStation>;rail:V;aim:V;muzzle:V;velocity:V}>;
  path:readonly Readonly<{t:number;x:number;y:number;z:number}>[];
  contacts:readonly Readonly<{time:number;piece:string;point:V;normal:V;incoming:V;outgoing:V}>[];
}>;
export const YARD_SHELF_KEY:string;
export const YARD_LIMITS:Readonly<{entries:8;bytes:1200000;characters:1800000;contacts:1024}>;
export type YardShelf={
  entries():readonly YardRecording[];
  warning():string;
  collect(recording:YardRecording):YardRecording;
  remove(id:string):void;
  importFile(text:string):Promise<YardRecording>;
};
export function isVerifiedYardRecording(recording:unknown):recording is YardRecording;
export function verifyYardRecording(recording:unknown):Promise<YardRecording>;
export function exampleYardRecording():Promise<YardRecording>;
export function createYardShelf():YardShelf;
