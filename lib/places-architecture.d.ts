import type {SpatialConfig,SpatialSetup,SpatialStation,SpatialRecord,SpatialCameraFrame} from './spatial-lab-session';
import type {VectorLike} from './rail-golf-v02';
export type ExchangeSolid={id:string;region:string;x:number;y:number;z:number;w:number;h:number;d:number;shape:'box'|'gable'|'barrel'|'wedge';segments?:number;rise?:'+z'|'-z'|'+x'|'-x';ground?:boolean};
export const EXCHANGE_LAYOUT:string;
export const EXCHANGE_GROUND:ExchangeSolid;
export const EXCHANGE_SOLIDS:readonly ExchangeSolid[];
export const EXCHANGE_STATIONS:readonly SpatialStation[];
export function exchangeStation(setup:SpatialSetup):SpatialStation;
export function exchangeEnvironmentValid(state:unknown):boolean;
export const buildExchangeYard:SpatialConfig['buildWorld'];
export function exchangeSegment(start:VectorLike,end:VectorLike,solid:ExchangeSolid,padding?:number):number|null;
export function exchangeClearFraction(ball:VectorLike,camera:VectorLike,solids?:readonly ExchangeSolid[]):number;
export function exchangeFollowOffsets(ball:VectorLike):{position:VectorLike;target:VectorLike};
export function exchangeFlightFrame(frame:{position:VectorLike;target:VectorLike;fov:number},ball:VectorLike):{position:VectorLike;target:VectorLike;fov:number};
export function exchangeTerminalLabel(record:SpatialRecord|null):string;
export const PLACES_ARCHITECTURE:SpatialConfig;
export function stationConfig(id:string):SpatialConfig;
export const EXCHANGE_REFINED_LAYOUT:string;
export const EXCHANGE_REFINED_STATIONS:readonly SpatialStation[];
export function exchangeRefinedStation(setup:SpatialSetup):SpatialStation;
export function exchangeRefinedEnvironmentValid(state:unknown):boolean;
export const PLACES_ARCHITECTURE_REFINED:SpatialConfig;

export function exchangeRefinedFollowOffsets(ball:VectorLike,velocity:VectorLike|null,heading:VectorLike|null,setup?:SpatialSetup):{position:VectorLike;target:VectorLike};
export function exchangeRefinedLaunchFrame(frame:SpatialCameraFrame,setup:SpatialSetup):SpatialCameraFrame;

export const EXCHANGE_FORMS_LAYOUT:string;
export const EXCHANGE_FORMS_ADDITION:readonly ExchangeSolid[];
export const EXCHANGE_FORMS_SOLIDS:readonly ExchangeSolid[];
export const PLACES_ARCHITECTURE_FORMS:SpatialConfig;

export function exchangeFormsFollowOffsets(ball:VectorLike,velocity:VectorLike|null,heading:VectorLike|null,setup?:SpatialSetup):{position:VectorLike;target:VectorLike};

export const EXCHANGE_RAMP_LAYOUT:string;
export const EXCHANGE_RAMP_ADDITION:readonly ExchangeSolid[];
export const EXCHANGE_RAMP_SOLIDS:readonly ExchangeSolid[];
export const PLACES_ARCHITECTURE_RAMP:SpatialConfig;
