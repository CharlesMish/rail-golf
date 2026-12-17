import type {YardIntention} from './exchange-yard-intentions';
import type {SavedLine} from './shot-library';
import type {scoreLine} from './line-score';
export const TIMBER_IDEAS:readonly YardIntention[];
export function timberDescription(shot:SavedLine):string;
export function exchangeScore(description:{redirects:string[];runDistance:number}):ReturnType<typeof scoreLine>;
