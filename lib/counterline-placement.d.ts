import type {ScoreGrid,ScoreEditingContext,ScorePlacementPatch,ScorePreview} from './counterline-score-model';
export type MusicalIntervalUnit='seconds'|'beats'|'bars';
export type MusicalPosition={bar:number;beat:number;fraction?:number};
export type ScoreMusicalPatch=ScorePlacementPatch&{position?:MusicalPosition;intervalValue?:number;intervalUnit?:MusicalIntervalUnit};
export type ScoreEditPreview=ScorePreview&{selectedClipId:string;addedClipIds:string[]};
/** Bar 1 beat 1 is zero. Negative/zero bars can describe pre-roll; entrances remain bounded by score validation. */
export function musicalPositionToSeconds(position:MusicalPosition,grid:ScoreGrid):number;
export function musicalSecondsToPosition(seconds:number,grid:ScoreGrid):Required<MusicalPosition>&{absoluteBeat:number};
export function musicalIntervalToSeconds(value:number,unit:MusicalIntervalUnit,grid:ScoreGrid):number;
export function secondsToMusicalInterval(seconds:number,unit:MusicalIntervalUnit,grid:ScoreGrid):number;
/** Explicit repeat snapping ignores the automatic entrance-snap toggle. */
export function snapScoreRepeatInterval(seconds:number,grid:ScoreGrid):number;
export function previewScoreMusicalPlacement(context:ScoreEditingContext,clipId:string,options?:ScoreMusicalPatch):ScorePreview;
/** Closest full-flight-valid grid entrance; equal-distance ties go later. Audio admission remains separately reported. */
export function nearestScoreGridPlacement(context:ScoreEditingContext,clipId:string,patch?:ScorePlacementPatch,direction?:'nearest'|'forward'):ScorePreview;
/** Repair the selected newly added block without moving any pre-existing performance. */
export function nearestScoreEditGridPlacement(editPreview:ScoreEditPreview,direction?:'nearest'|'forward'):ScoreEditPreview;
/** Duplicate one captured performance after the group's last entrance, preserving its anchor and interpretation. */
export function duplicateScoreClip(context:ScoreEditingContext,clipId:string,options?:{unit?:'beat'|'bar'|'interval';value?:number;intervalUnit?:MusicalIntervalUnit;newId?:string;patch?:ScorePlacementPatch}):ScoreEditPreview;
/** Split the committed group. All entrances are preserved exactly; first clip keeps its identity. Pending edits are not part of this operation. */
export function separateScoreRepeats(context:ScoreEditingContext,clipId:string):ScoreEditPreview;
