import type { ChamberPlan, ChamberComposition } from './chamber-model';
import type { WorldcraftLine } from './worldcraft-model';
export const CHAMBER_AUDIO_LIMIT:36;
export const CHAMBER_AUDIO_TAIL:2.4;
export const CHAMBER_AUDIO_DELAY:0.1;
export const CHAMBER_SAMPLE_RATE:44100;
type CapturedImpact=NonNullable<WorldcraftLine['performance']>['impacts'][number];
export type ChamberAudioEvent={instanceId:string;sourceId:string;partId:string;impactIndex:number;originalTime:number;originalHz:number;pan:number;impact:CapturedImpact&{sound?:string;strike?:number};nodes:number};
export type ChamberAudioPlan=ChamberPlan&{events:ChamberAudioEvent[];overlap:number;attacks:number;sourceNodes:number;physicalDuration:number};
export type RecordedAudioPlan=Omit<ChamberAudioPlan,'composition'>&{composition:Pick<ChamberComposition,'parts'>};
export function chamberAttackOverlap(times:number[]):number;
/** Throws before playback if the complete arrangement exceeds the unchanged attack budget. */
export function chamberAudioPlan(input:unknown):ChamberAudioPlan;
export type ChamberAudioStatus='idle'|'stopped'|'starting'|'ready'|'playing'|'finished'|'unavailable'|'interrupted';
export type ChamberAudioNotice={status:ChamberAudioStatus;detail:string};
export type ChamberAudioAudit=ChamberAudioNotice&{audioOrigin:number|null;delay:number;scheduled:{partId:string;sourceId:string;instanceId:string;impactIndex:number;time:number;target:number;scheduled:number;observedAt:number;nodes:number}[];late:{partId:string;time:number;late:number}[]};
export type ChamberAudioState={active:boolean;context:AudioContextState|'uncreated';elapsed:number;pending:number;duration:number;attacks:number;overlap:number;sources:{partId:string;started:number;cleaned:number;finished:number;active:number}[];audit:ChamberAudioAudit};
export function createChamberAudio(options?:{onState?:(notice:ChamberAudioNotice)=>void;onInterrupt?:(detail:string)=>void;Context?:typeof AudioContext;planCompiler?:(input:unknown)=>RecordedAudioPlan}):{
  prepare():Promise<boolean>;
  /** Call after successful prepare(). Every Play uses a validated immutable arrangement snapshot. */
  play(composition:ChamberComposition):boolean;
  /** Seconds from audible launch zero (100ms buffer excluded); null when stopped. */
  elapsed():number|null;
  state():ChamberAudioState;
  stop():void;
  interrupt(detail?:string):void;
  dispose():void;
};
export type ChamberAudioMetrics={renderer:string;sampleRate:number;channels:{peak:number;rms:number;clippedSamples:number}[];floatPeak:number;duration:number;frames:number;clippedSamples:number;attacks:number;overlappingAttacks:number;sourceNodes:number;physicalDuration:number;tail:number;renderMs:number};
export type ChamberRenderOptions={OfflineAudioContext?:typeof OfflineAudioContext;signal?:AbortSignal;planCompiler?:(input:unknown)=>RecordedAudioPlan};
export function chamberBufferToWav(buffer:Pick<AudioBuffer,'numberOfChannels'|'sampleRate'|'getChannelData'>):Uint8Array;
/** Cancellation discards a completed result; browsers cannot abort OfflineAudioContext CPU work. */
export function renderChamberAudio(input:unknown,options?:ChamberRenderOptions):Promise<{buffer:AudioBuffer;report:ChamberAudioMetrics}>;
export function renderChamberWav(input:unknown,options?:ChamberRenderOptions):Promise<{bytes:Uint8Array;metrics:ChamberAudioMetrics}>;
export function measureChamberAudio(input:unknown,Context?:typeof OfflineAudioContext):Promise<ChamberAudioMetrics>;
export function measureChamberClock(input:unknown,options?:{signal?:AbortSignal}):Promise<{renderer:string;frames:number;maxFrameMs:number;status:ChamberAudioNotice|null;duration:number;attacks:number;overlap:number;audit:ChamberAudioAudit;sources:ChamberAudioState['sources']}>;
