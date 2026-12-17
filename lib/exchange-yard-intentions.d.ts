export type YardIntention={id:string;label:string;invitation:string;test(record:unknown):boolean};
export const EXCHANGE_ROOFS:readonly string[];
export const EXCHANGE_RAMP_INTENTIONS:readonly YardIntention[];
export function intentionContacts(record:unknown):string[];
export function matchIntentions(intentions:readonly YardIntention[]|undefined,record:unknown):string[];
export function notebookKey(layout:string):string;
export function readNotebook(storage:Pick<Storage,'getItem'>|null|undefined,layout:string,intentions:readonly YardIntention[]):string[];
export function writeNotebook(storage:Pick<Storage,'setItem'>|null|undefined,layout:string,noted:readonly string[]):boolean;
export function clearNotebook(storage:Pick<Storage,'removeItem'>|null|undefined,layout:string):boolean;
