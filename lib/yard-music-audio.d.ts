export const YARD_VOICES:Readonly<Record<string,string>>;
export type YardCompanion=Readonly<{name:string;strikes:readonly {time:number;hz:number;normalSpeed:number}[]}>;
export function yardCompanions(data:unknown):YardCompanion[];
export const YARD_BUDGET:Readonly<{sources:number;nodes:number}>;
export type Excerpt='opening'|'cluster'|'whole';
type Take=Pick<YardCompanion,'strikes'>;
export function comparisonExcerpt<T extends Take>(take:T,excerpt:Excerpt):Take;
export function createYardAudio(publish:(status:{playing?:boolean;notice?:string})=>void):{
  replay(voice:string,take:Take,companion:YardCompanion|null,delay:number,excerpt?:Excerpt):void;
  stop():void;
  dispose():void;
};
