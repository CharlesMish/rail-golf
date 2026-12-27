import type {SpatialEnvironment,SpatialWorld} from './spatial-lab-session';
import type {WindProfile} from './yard-recording';
import type {WindPreset} from './autumn-wind';
export type Forecast={wind:WindPreset;profile:WindProfile;auto:boolean};
export function fixedWind(state:SpatialEnvironment):Forecast;
export function drawWind(current?:Forecast,random?:()=>number):Forecast;
export function createForecast(environment:NonNullable<SpatialWorld['environment']>,
  linked:Pick<Forecast,'wind'>&Partial<Forecast>|null,host:Window,random?:()=>number):{
  readonly value:Forecast;
  apply(value:Forecast):Forecast;
  fired():void;
  ready(action:'retry'|'recall'|'reset'):Forecast;
};
