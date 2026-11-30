import type {ScoreComposition,ScoreGrid} from './counterline-score-model';
export type ScoreNote={index:number;time:number;hz:number;midi:number|null;note:string;piece:string;gain:number;audible:boolean;qualifying:boolean};
export type ScoreContour={clipId:string;muted:boolean;notes:ScoreNote[]};
export function scorePitchContours(score:ScoreComposition,options?:{originalPitches?:boolean}):ScoreContour[];
export function scorePitchRange(contours:ScoreContour[]):{min:number;max:number};
export function scoreTimeLabel(seconds:number,grid:ScoreGrid):string;

export function scoreMidiLabel(midi:number):string;

export function transposeScoreContour(contour:ScoreContour,semitones:number,muted:boolean):ScoreContour;
