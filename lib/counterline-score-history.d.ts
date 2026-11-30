import type {ScoreComposition} from './counterline-score-model';
export const SCORE_HISTORY_LIMITS:Readonly<{entries:16;bytes:16000000}>;
export function boundScoreHistory(entries:ScoreComposition[]):ScoreComposition[];
