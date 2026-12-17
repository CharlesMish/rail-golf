import type {ChamberPhrase} from './chamber-model';
import type {CounterlineRecording} from './counterline-recording';
export const INTENT_RESTORE_KEY:string;
export const INTENT_COLLECTION_KEY:string;
export function queueIntentRestore(storage:Pick<Storage,'setItem'>|null,phrase:ChamberPhrase):void;
export function readIntentRestore(storage:Pick<Storage,'getItem'>|null):{phrase:ChamberPhrase|null;raw:string|null;warning:string};
export function acknowledgeIntentRestore(storage:Pick<Storage,'getItem'|'removeItem'>|null,expectedRaw:string|null):boolean;
export function readLatestIntentCollection(storage:Pick<Storage,'getItem'>|null):{phrase:ChamberPhrase|null;count:number;warning:string};
export function saveIntentCapture(storage:Pick<Storage,'getItem'|'setItem'>|null,recording:CounterlineRecording):{phrase:ChamberPhrase;count:number;added:boolean;warning:string};
