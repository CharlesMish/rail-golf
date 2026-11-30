import type {ChamberAudioPlan} from './chamber-audio';
/** Only admitted derived audio events are required; physical source records are not changed. */
export function intentFilmImpactLabels(plan:Pick<ChamberAudioPlan,'events'>):Record<string,string>;
