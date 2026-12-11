import type {CounterlineInstrument} from './instrument-foundry';
export const COLLECTION_REPERTOIRE:ReadonlyArray<{id:string;href:string;label:string;ids:string[]}>;
export function collectionInstruments(group?:string):CounterlineInstrument[];
export function collectionRestorePath(worldId:string):string;
