import type {ChamberPhrase} from './chamber-model';
import type {YardRecording} from './yard-recording';

import type {ReplySettings,YardReply} from './journey-audio';
export type JourneySlot=YardReply|(ReplySettings&{phrase:ChamberPhrase|null;yard?:never});
export type JourneyMix={take:YardRecording;voice:string;captureVoice?:string;slots:readonly JourneySlot[]};
export type JourneyEntry=Readonly<{
  id:string;title:string;voice:string|null;take:YardRecording;mix:JourneyMix|null;saved:boolean;legacy:boolean;
}>;
export const VAULT_LIMITS:Readonly<{entries:32;bytes:16000000;file:4000000;title:64}>;
export type JourneyVault={
  /** Shelf summaries. Wait for open() before sending to audio or Film. */
  entries():readonly JourneyEntry[];
  warning():string;
  bytes():number;
  file(id:string):string;
  open(id:string):Promise<JourneyEntry>;
  collect(take:YardRecording,voice?:string,title?:string):Promise<JourneyEntry>;
  save(title:string,mix:JourneyMix):Promise<JourneyEntry>;
  rename(id:string,title:string):Promise<JourneyEntry>;
  remove(id:string):Promise<void>;
  importFile(text:string):Promise<JourneyEntry>;
};
export function openJourneyVault(host?:{indexedDB?:IDBFactory;localStorage?:Pick<Storage,'getItem'>},havok?:unknown):Promise<JourneyVault>;
export function arrangementFile(title:string,mix:JourneyMix):string;
export function journeyFile(take:YardRecording,voice:string,title?:string):string;
