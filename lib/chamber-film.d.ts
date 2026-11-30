import type {WorldcraftLine,WorldcraftPerformanceImpact} from './worldcraft-model';
import type {ChamberPlan,ChamberPart,ChamberInstance} from './chamber-model';
type Point={x:number;y:number;z:number};
export const CHAMBER_FILM:Readonly<{flashSeconds:.12;maxPixelRatio:1.5;maxDimension:1600;panels:4}>;
export type ChamberPath={points:(Point&{t:number})[];duration:number;cuts:number[];maxSampleGap:number};
export type ChamberFilmInstance=ChamberInstance&{playbackRate?:number};
export type ChamberFilmPlan=Omit<ChamberPlan,'instances'>&{instances:ChamberFilmInstance[]};
/** localTime always addresses immutable captured trajectory seconds; impact age is playback-clock seconds. */
export type ChamberFilmFrame={part:ChamberPart;instance:ChamberFilmInstance|null;active:boolean;localTime:number|null;playbackRate:number;impacts:(WorldcraftPerformanceImpact&{index:number;age:number})[];next:number|null};
export function prepareChamberPath(line:WorldcraftLine):ChamberPath;
export function chamberPathAt(path:ChamberPath,seconds:number):Point&{sample:number;mode:'sample'|'contact-step'|'linear'};
export function chamberFilmFrames(plan:ChamberFilmPlan,seconds:number):ChamberFilmFrame[];
export function chamberFilmBounds(line:WorldcraftLine):{min:Point;max:Point;center:Point};
export function chamberFilmCamera(line:WorldcraftLine,aspect?:number):{position:Point;target:Point;halfHeight:number;halfWidth:number;far:number};
