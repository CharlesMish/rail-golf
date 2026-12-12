import type {ScoreCard} from './line-lab';
import type {VectorLike} from './rail-golf-v02';
export const OPEN_TIMBER_SCENE:Readonly<{legibility:true;loadingPlatformOverlay:false;lineLab:false;hideSkyToken:true}>;
export function openTimberCard(station:string):ScoreCard;
export const OPEN_TIMBER_CARDS:readonly ScoreCard[];
export function outsideTimberRange(hole:ScoreCard,point:VectorLike,elapsed:number):boolean;
