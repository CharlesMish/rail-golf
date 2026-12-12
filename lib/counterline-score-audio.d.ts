import type {ChamberAudioEvent,ChamberAudioMetrics,ChamberRenderOptions,createChamberAudio} from './chamber-audio';
import type {ScorePlan,ScoreComposition} from './counterline-score-model';
export type ScoreAudioEvent=ChamberAudioEvent&{playbackRate:number};
export type ScoreAudioPlan=ScorePlan&{events:ScoreAudioEvent[];overlap:number;attacks:number;sourceNodes:number;physicalDuration:number};
export type ScoreAudioMetrics=ChamberAudioMetrics&{preRoll:number;rates:{clipId:string;rate:number}[];interpretation:string};
/** Applies uniform contact-time scaling, unchanged pitch unless tuned/transposed,
 * and the existing 36-attack/2.4s admission check after rate transformation. */
export function scoreAudioPlan(input:unknown):ScoreAudioPlan;
export function createScoreAudio(options?:Parameters<typeof createChamberAudio>[0]):Omit<ReturnType<typeof createChamberAudio>,'play'>&{play(composition:ScoreComposition):boolean};
export function renderScoreAudio(input:unknown,options?:ChamberRenderOptions):Promise<{buffer:AudioBuffer;report:ScoreAudioMetrics}>;
export function renderScoreWav(input:unknown,options?:ChamberRenderOptions):Promise<{bytes:Uint8Array;metrics:ScoreAudioMetrics}>;
