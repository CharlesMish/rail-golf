import type {ChamberPhrase,ChamberStore} from './chamber-model';
import type {CounterlineRecording} from './counterline-recording';
import type {AcousticStore} from './acoustic-studio';
import type {AcousticInterpretation} from './acoustic-foundry';
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
export type PhraseCollection={format:'rail-golf-phrase-collection';version:1;phrases:ChamberPhrase[];pins:string[]};
export const COLLECTION_KEY:string,COLLECTION_STUDIO_KEY:string;
export const COLLECTION_LIMITS:Readonly<{phrases:64;bytes:3600000;pins:12;backupBytes:8000000}>;
export function emptyCollection():PhraseCollection;
export function collectionSize(value:unknown):{utf8:number;utf16:number};
export function mergeCollectionPhrases(current:ChamberPhrase[],incoming:ChamberPhrase[]):ChamberPhrase[];
export function validateCollection(input:unknown):PhraseCollection;
export function loadCollection(storage:StorageLike|null):{value:PhraseCollection;raw:string|null;writable:boolean;warning:string};
export function saveCollection(storage:StorageLike|null,input:PhraseCollection,raw:string|null):string;
export function addCollectionCapture(value:PhraseCollection,input:CounterlineRecording):{value:PhraseCollection;phrase:ChamberPhrase};
export function recoverHistoricalCollection(storage:StorageLike|null,value:PhraseCollection):{value:PhraseCollection;warnings:string[]};
export function collectionLibrary(input:{phrases:ChamberPhrase[]}):ChamberStore;
export function loadCollectionLibrary(storage:StorageLike|null):ReturnType<typeof loadCollection>&{store:ChamberStore};
export function saveCollectionLibrary(storage:StorageLike|null,input:ChamberStore,raw:string|null):string;
export function collectionStudioStorage(storage:Storage|null):Storage|null;
export function collectionWorkspace(studio:AcousticStore,collection:PhraseCollection):{format:'rail-golf-collection-workspace';version:1;studio:AcousticStore;collection:PhraseCollection};
export function validateCollectionWorkspace(input:unknown):ReturnType<typeof collectionWorkspace>;
export function phraseInterpretation(phrase:ChamberPhrase,voiceId?:string):AcousticInterpretation;

export function beginCollectionSession(onStatus:(message:string)=>void,locks?:LockManager):()=>void;

export function assertCollectionSourceCompatibility(score:import('./counterline-score-model').ScoreStore,phrases:ChamberPhrase[]):true;
