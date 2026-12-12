import type {SpatialConfig} from './spatial-lab-session';
import type {YardIntention} from './exchange-yard-intentions';

export const OPEN_YARD_INTENTIONS: readonly YardIntention[];
export const OPEN_YARD: SpatialConfig & {intentions:readonly YardIntention[]};
export function describeOpenYard(record:unknown):{
  redirects:string[];
  regions:string[];
  discoveries:string[];
  runDistance:number;
};
