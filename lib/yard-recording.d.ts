import type {SpatialSetup,SpatialStation} from './spatial-lab-session';
import type {VectorLike} from './rail-golf-v02';
import type {ExchangeSolid} from './places-architecture';
import type {YardTake,YardStrike} from './yard-music';
type V=Readonly<VectorLike>;
export type YardWorld='exchange'|'timber'|'autumn';
type Journey=YardTake&Readonly<{
  id:string;build:string;format:'rail-golf-yard-recording';
  layout:string;pitchMap:string;radius:number;mass:number;gravity:number;hz:120;
  setup:Readonly<SpatialSetup>;
  launch:Readonly<{station:Readonly<SpatialStation>;rail:V;aim:V;muzzle:V;velocity:V}>;
  path:readonly Readonly<{t:number;x:number;y:number;z:number}>[];
  contacts:readonly Readonly<{time:number;piece:string;kind?:'sweep';point:V;normal:V;incoming:V;outgoing:V}>[];
}>;
export type ExchangeRecording=Journey&Readonly<{
  version:1;world?:never;
  geometry:Readonly<{ground:Readonly<ExchangeSolid>;solids:readonly Readonly<ExchangeSolid>[]}>;
}>;
export type WindProfile='gate-apron-v1'|'gate-apron-light-v1'|'gate-apron-strong-v1';
export type AutumnWind='east'|'west'|'northeast'|'northwest'|'southeast'|'southwest';
export type WindRecording=Journey&Readonly<{
  version:3;world:'autumn';geometry:Readonly<Record<string,unknown>>;
  weather:Readonly<{profile:WindProfile;preset:AutumnWind}>;
}>;
export type PlaceRecording=WindRecording|Journey&Readonly<{
  version:2;world:'autumn'|'timber';geometry:Readonly<Record<string,unknown>>;
}>;
export type YardRecording=ExchangeRecording|PlaceRecording;
export type PlaceRecorder={
  start(setup:SpatialSetup,velocity:V):void;
  contact(piece:string,event:{point:V;normal:V;kind?:'sweep'},time:number,incoming:V):void;
  step(time:number,position:V,outgoing:V):void;
  end(reason:string):PlaceRecording|null;
  cancel():void;
};
export type PlaceHooks={
  launch?():void;
  strike?(strike:YardStrike):void;
  end?(take:YardTake|null,recording:PlaceRecording|null,excess:boolean):void;
};
export function createPlaceRecorder(world:'timber'|'autumn',hooks?:PlaceHooks):PlaceRecorder;
export function recordingWorld(r:YardRecording):YardWorld;
export function inspectYardRecording(recording:unknown):YardRecording;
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
export function solveExchangeJourney(setup:SpatialSetup,havok?:unknown):Promise<ExchangeRecording>;
export function solveAutumnJourney(setup:SpatialSetup,preset:AutumnWind|'still',havok?:unknown,profile?:WindProfile):Promise<PlaceRecording>;
export function verifyYardRecording(recording:unknown,havok?:unknown):Promise<YardRecording>;
export function exampleYardRecording(world?:'exchange',havok?:unknown):Promise<ExchangeRecording>;
export function exampleYardRecording(world:'autumn'|'timber',havok?:unknown):Promise<PlaceRecording>;
export function exampleYardRecording(world:YardWorld,havok?:unknown):Promise<YardRecording>;
export function createYardShelf():YardShelf;
