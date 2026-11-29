import type {ChamberPhrase,ChamberPart,ChamberClip,ChamberComposition,ChamberPlan} from './chamber-model';
export const INTENT_KEY:string;
export const INTENT_ANCHOR_GAIN:0.02;
export const INTENT_LIMITS:Readonly<{tunings:24;surfaces:24;midiMin:48;midiMax:72;compositions:8;bytes:3600000}>;
/** Exact historical world identity; pitches interpret surfaces, never individual contacts. */
export type SurfaceTuning={format:'rail-golf-surface-tuning';version:1;id:string;name:string;worldIdentity:string;pitches:{piece:string;midi:number}[]};
export type IntentClip=ChamberClip&{anchor:'launch'|'impact';tuningId:string|null};
export type IntentComposition={format:'rail-golf-musical-intent';version:1;id:string;name:string;sources:ChamberPhrase[];parts:ChamberPart[];clips:IntentClip[];tunings:SurfaceTuning[]};
export type IntentAnchor={time:number|null;impactIndex:number|null;threshold:number;earlierQuiet:number;qualifying:number;description:string};
export type IntentPlacement={clipId:string;sourceId:string;anchor:IntentAnchor;musicalLaunch:number;physicalLaunch:number;musicalImpact:number|null;tuningId:string|null};
export type IntentPlan=ChamberPlan&{intent:IntentComposition;preRoll:number;placements:IntentPlacement[]};
export type IntentStore={format:'rail-golf-musical-intent-library';version:1;tunings:SurfaceTuning[];compositions:IntentComposition[];draft:IntentComposition|null};
export function intentMidiNote(midi:number):string;
export function intentMidiHz(midi:number):number;
export function createSurfaceTuning(source:ChamberPhrase,options?:{id?:string;name?:string;pitches?:SurfaceTuning['pitches']}):SurfaceTuning;
export function validateSurfaceTuning(input:unknown,source?:ChamberPhrase):SurfaceTuning;
/** Deterministic captured-gain criterion before part gain/mute. Quiet earlier impacts are retained. */
export function intentPhraseAnchor(source:ChamberPhrase):IntentAnchor;
export function intentSourceSurfaces(source:ChamberPhrase):{piece:string;note:string;hz:number;impacts:number;times:number[]}[];
export function createIntentComposition(options?:Partial<Omit<IntentComposition,'format'|'version'>>):IntentComposition;
export function chamberToIntent(input:ChamberComposition):IntentComposition;
export function validateIntentComposition(input:unknown):IntentComposition;
/** Derives a complete nonnegative physical clock; musical time is physical time minus preRoll. */
export function compileIntentComposition(input:unknown):IntentPlan;
/** Original A/B disables only tuning; placement, gain, pan and transpose remain identical. */
export function originalIntentInterpretation(input:unknown):IntentComposition;
export function auditionIntentPart(input:unknown,partId:string):IntentComposition;
export function importIntent(input:unknown):{phrases:ChamberPhrase[];composition:IntentComposition|null;compositions:IntentComposition[];tunings:SurfaceTuning[];warnings:string[]};
export function emptyIntentStore():IntentStore;
export function validateIntentStore(input:unknown):IntentStore;
export function loadIntentStore(storage:Pick<Storage,'getItem'>|null):{store:IntentStore;raw:string|null;writable:boolean;warning:string};
export function saveIntentStore(storage:Pick<Storage,'getItem'|'setItem'>|null,input:IntentStore,expectedRaw:string|null):string;

export type IntentWorkspace={format:'rail-golf-musical-intent-workspace';version:1;intent:IntentStore;phrases:ChamberPhrase[]};
export function validateIntentWorkspace(input:unknown):IntentWorkspace;

/** Cross-store provenance check without imposing the portable workspace envelope size on two independent stores. */
export function assertIntentSourceCompatibility(input:IntentStore,phrases:ChamberPhrase[]):true;
