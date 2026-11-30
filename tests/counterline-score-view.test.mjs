import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {intentToScore,originalScoreTuning} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {scorePitchContours,scorePitchRange,scoreMidiLabel,scoreTimeLabel,transposeScoreContour} from '../lib/counterline-score-view.js';
const owner=JSON.parse(fs.readFileSync(new URL('../public/counterline-score/after-the-rain-owner-original.json',import.meta.url)));
const score=()=>intentToScore(owner);
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('absolute pitch contour matches actual tuned/transposed acoustic events for all owner phrases',()=>{
 const value=score(),before=JSON.stringify(value.sources);
 for(const transpose of [-12,0,12]){
  const changed={...value,parts:value.parts.map(part=>({...part,transpose}))};
  const contours=scorePitchContours(changed),audio=scoreAudioPlan(changed);
  for(const event of audio.events){const instance=audio.instances.find(value=>value.id===event.instanceId),contour=contours.find(value=>value.clipId===instance.clipId),note=contour.notes[event.impactIndex];approx(note.hz,event.impact.hz);assert.equal(note.midi,Math.round(69+12*Math.log2(event.impact.hz/440)));}
 }
 assert.equal(JSON.stringify(value.sources),before);
});
test('muted parts retain pitch contour, repetition and source timing',()=>{
 const value=score(),normal=scorePitchContours(value),muted=scorePitchContours({...value,parts:value.parts.map(part=>({...part,muted:true}))});
 assert.ok(muted.every(contour=>contour.muted));
 assert.deepEqual(muted.map(contour=>contour.notes),normal.map(contour=>contour.notes));
 assert.equal(scoreAudioPlan({...value,parts:value.parts.map(part=>({...part,muted:true}))}).events.length,0);
 const returning=normal.find(contour=>contour.clipId==='returning-motif');
 for(const note of returning.notes){const sameSurface=returning.notes.filter(other=>other.piece===note.piece);assert.ok(sameSurface.every(other=>other.hz===note.hz));}
});
test('original surface-pitch comparison keeps part transpose and all contact timings',()=>{
 const value=score();value.parts=value.parts.map(part=>({...part,transpose:7}));
 const contours=scorePitchContours(value,{originalPitches:true}),original=scoreAudioPlan(originalScoreTuning(value));
 for(const event of original.events){const instance=original.instances.find(value=>value.id===event.instanceId),note=contours.find(value=>value.clipId===instance.clipId).notes[event.impactIndex];approx(note.hz,event.impact.hz);assert.equal(note.time,event.originalTime);}
});
test('rate changes timing interpretation without moving notes on the pitch axis',()=>{
 const value=score(),base=scorePitchContours(value),changed={...value,clips:value.clips.map(clip=>({...clip,rate:1.25}))};
 assert.deepEqual(scorePitchContours(changed),base);
});
test('one absolute pitch range includes all parts and labels octave extremes',()=>{
 assert.equal(scoreMidiLabel(36),'C2');assert.equal(scoreMidiLabel(84),'C6');assert.equal(scoreMidiLabel(61),'C♯4');
 const contours=scorePitchContours(score()),range=scorePitchRange(contours);
 for(const contour of contours)for(const note of contour.notes)if(note.midi!==null)assert.ok(note.midi>=range.min&&note.midi<=range.max);
 assert.deepEqual(scorePitchRange([]),{min:48,max:72});
 assert.throws(()=>scoreMidiLabel(NaN));assert.throws(()=>scoreMidiLabel(128));
});
test('part-change preview pitches and mute match committed part interpretation',()=>{
 const value=score(),clip=value.clips[0],oldPart=value.parts.find(part=>part.id===clip.partId),nextPart={...value.parts[1],transpose:12,muted:true};
 const before=scorePitchContours(value).find(contour=>contour.clipId===clip.id);
 const preview=transposeScoreContour(before,nextPart.transpose-oldPart.transpose,true);
 const changed={...value,parts:value.parts.map(part=>part.id===nextPart.id?nextPart:part),clips:value.clips.map(value=>value.id===clip.id?{...value,partId:nextPart.id}:value)};
 const committed=scorePitchContours(changed).find(contour=>contour.clipId===clip.id);
 assert.deepEqual(preview,committed);
});
test('bars use musical zero as bar one and negative approach remains explicit seconds',()=>{
 const grid={bpm:120,subdivision:4,snap:true,view:'beats'};
 assert.equal(scoreTimeLabel(0,grid),'1.1');assert.equal(scoreTimeLabel(.5,grid),'1.2');assert.equal(scoreTimeLabel(2,grid),'2.1');assert.equal(scoreTimeLabel(-1.075,grid),'-1.075 s');assert.equal(scoreTimeLabel(11.35,{...grid,view:'seconds'}),'11.35 s');
});
