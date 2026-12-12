import type {LineEvidence,scoreLine} from './line-score';
import type {SpatialRecord,SpatialFlight} from './spatial-lab-session';

export type ArcadeScore = ReturnType<typeof scoreLine>;
export const EXCHANGE_ARCADE_RULE:'exchange-arcade-v1';
export function timberArcade(ledger:readonly LineEvidence[]):ArcadeScore;
export function exchangeArcade(record:SpatialRecord|SpatialFlight|null,live?:boolean):ArcadeScore;
