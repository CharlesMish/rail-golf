import type {ChamberPhrase} from './chamber-model';
import type {CounterlineRecording} from './counterline-recording';
export const CHAMBER_RESTORE_KEY:string;
export function queueChamberRestore(storage:Pick<Storage,'setItem'>|null,phrase:ChamberPhrase):void;
export function readChamberRestore(storage:Pick<Storage,'getItem'>|null):{phrase:ChamberPhrase|null;raw:string|null;warning:string};
export function acknowledgeChamberRestore(storage:Pick<Storage,'getItem'|'removeItem'>|null,expectedRaw:string|null):boolean;
export function saveChamberCapture(storage:Pick<Storage,'getItem'|'setItem'>|null,recording:CounterlineRecording):{phrase:ChamberPhrase;count:number;added:boolean};
