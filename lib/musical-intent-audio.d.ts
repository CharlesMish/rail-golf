import type {ChamberAudioPlan,ChamberAudioMetrics,ChamberRenderOptions,createChamberAudio} from './chamber-audio';
import type {IntentPlan,IntentComposition} from './musical-intent-model';
export type IntentAudioPlan=ChamberAudioPlan&Pick<IntentPlan,'intent'|'preRoll'|'placements'>;
export function intentAudioPlan(input:unknown):IntentAudioPlan;
export function createIntentAudio(options?:Parameters<typeof createChamberAudio>[0]):Omit<ReturnType<typeof createChamberAudio>,'play'>&{play(composition:IntentComposition):boolean};
export function renderIntentAudio(input:unknown,options?:ChamberRenderOptions):Promise<{buffer:AudioBuffer;report:ChamberAudioMetrics&{preRoll:number;interpretation:string}}>;
export function renderIntentWav(input:unknown,options?:ChamberRenderOptions):Promise<{bytes:Uint8Array;metrics:ChamberAudioMetrics&{preRoll:number;interpretation:string}}>;
