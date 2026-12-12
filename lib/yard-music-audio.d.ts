export const YARD_VOICES:Readonly<Record<string,string>>;
export type YardCompanion=Readonly<{name:string;strikes:readonly {time:number;hz:number;normalSpeed:number}[]}>;
export function yardCompanions(data:unknown):YardCompanion[];
export const YARD_BUDGET:Readonly<{sources:number;nodes:number}>;
