import type {WorldcraftLine} from './worldcraft-model';
import type {CounterlineAcoustics} from './counterline-recording';
export const CHAMBER_KEY:string;
export const CHAMBER_LIMITS:Readonly<{phrases:24;compositions:8;parts:4;sources:24;clips:64;instances:128;repeats:16;duration:120;bytes:3600000;transpose:12;gain:.45}>;
/** id fingerprints the immutable line AND captured acoustics; name is editable. */
export type ChamberPhrase={id:string;name:string;line:WorldcraftLine;acoustics:CounterlineAcoustics|null};
export type ChamberPart={id:string;name:string;gain:number;muted:boolean;pan:number;transpose:number};
/** Seconds refer only to phrase entrances. No contact quantization or stretching. */
export type ChamberClip={id:string;sourceId:string;partId:string;start:number;repeats:number;interval:number};
export type ChamberComposition={format:'rail-golf-chamber-composition';version:1;id:string;name:string;sources:ChamberPhrase[];parts:ChamberPart[];clips:ChamberClip[]};
export type ChamberInstance={id:string;clipId:string;repeat:number;part:ChamberPart;source:ChamberPhrase;start:number;end:number};
export type ChamberPlan={composition:ChamberComposition;instances:ChamberInstance[];duration:number};
export type ChamberStore={format:'rail-golf-chamber-library';version:1;phrases:ChamberPhrase[];compositions:ChamberComposition[];draft:ChamberComposition|null};
export function createChamberPhrase(line:WorldcraftLine,acoustics?:CounterlineAcoustics|null,name?:string):ChamberPhrase;
export function validateChamberPhrase(input:unknown):ChamberPhrase;
export function chamberPart(id:string,name?:string):ChamberPart;
/** Shared bounded mixing settings; does not expand historical composition limits. */
export function validateChamberPart(input:unknown):ChamberPart;
export function createChamberComposition(options?:{id?:string;name?:string;sources?:ChamberPhrase[];parts?:ChamberPart[];clips?:ChamberClip[]}):ChamberComposition;
export function validateChamberComposition(input:unknown):ChamberComposition;
/** Rejects overlapping physical flights within one part; acoustic tails may overlap. */
export function compileChamberComposition(input:unknown):ChamberPlan;
export function chamberPhraseSummary(phrase:ChamberPhrase):{notes:string[];times:number[];duration:number;impacts:number;instrument:string;build:string;acoustics:string};
export function mergeChamberPhrases(current:ChamberPhrase[],incoming:ChamberPhrase[]):ChamberPhrase[];
export function importChamber(input:unknown):{phrases:ChamberPhrase[];composition:ChamberComposition|null;compositions:ChamberComposition[];warnings:string[]};
export function emptyChamberStore():ChamberStore;
export function validateChamberStore(input:unknown):ChamberStore;
export function loadChamberStore(storage:Pick<Storage,'getItem'>|null):{store:ChamberStore;raw:string|null;writable:boolean;warning:string};
/** Atomic one-key write with optimistic stale-read check; not a cross-tab transaction. Rejects invalid records, limits and quota failures. */
export function saveChamberStore(storage:Pick<Storage,'getItem'|'setItem'>|null,input:ChamberStore,expectedRaw:string|null):string;
/** Read-only import from original Counterline shelves; never changes historical keys. */
export function collectChamberCaptures(storage:Pick<Storage,'getItem'>|null):{phrases:ChamberPhrase[];warnings:string[]};
