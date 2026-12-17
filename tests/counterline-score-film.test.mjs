import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chamberFilmFrames,chamberPathAt,prepareChamberPath,CHAMBER_FILM} from '../lib/chamber-film.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
import {createScoreComposition,intentToScore} from '../lib/counterline-score-model.js';
import {scoreAudioPlan} from '../lib/counterline-score-audio.js';
import {impactAcoustics} from '../lib/worldcraft-resonance.js';

const owner=JSON.parse(await readFile(new URL('../public/counterline-score/after-the-rain-owner-original.json',import.meta.url),'utf8'));
const close=(a,b,message='times differ')=>assert.ok(Math.abs(a-b)<1e-10,`${message}: ${a} / ${b}`);
function ratePlan(rate){
  const source=owner.sources.filter(source=>source.line.worldSnapshot.world.id.includes('rain')).at(-1) ?? owner.sources[0];
  const part={...owner.parts[0],muted:false},start=4;
  const instance={id:'rate-study-0',clipId:'rate-study',repeat:0,source,part,start,end:start+source.line.terminal.elapsed/rate,playbackRate:rate};
  return {composition:{parts:[part]},instances:[instance],duration:instance.end};
}

test('film maps changed rate into captured seconds without rewriting trajectory or contact data',()=>{
  const before=JSON.stringify(owner);
  for(const rate of [.8,1,1.25]){
    const plan=ratePlan(rate),instance=plan.instances[0],path=prepareChamberPath(instance.source.line);
    for(let sample=.013;sample<path.duration;sample+=.037){
      const frame=chamberFilmFrames(plan,instance.start+sample/rate)[0];
      assert.equal(frame.active,true);assert.equal(frame.playbackRate,rate);close(frame.localTime,sample);
      const actual=chamberPathAt(path,frame.localTime),expected=chamberPathAt(path,sample);
      for(const axis of ['x','y','z'])close(actual[axis],expected[axis],axis);
    }
    const landed=chamberFilmFrames(plan,instance.end+.1)[0];
    assert.equal(landed.active,false);close(landed.localTime,path.duration);
  }
  assert.equal(JSON.stringify(owner),before);
});

test('flashes start on exact derived impact timestamps and retain a real-time presentation duration',()=>{
  for(const rate of [.8,1,1.25]){
    const plan=ratePlan(rate),instance=plan.instances[0];
    for(const [index,impact] of instance.source.line.performance.impacts.entries()){
      const when=instance.start+impact.time/rate;
      assert.equal(chamberFilmFrames(plan,when-1e-5)[0].impacts.some(event=>event.index===index),false);
      const event=chamberFilmFrames(plan,when)[0].impacts.find(event=>event.index===index);
      assert.ok(event,'flash begins on the same addition/division clock as audio');assert.equal(event.age,0);
      assert.equal(event.time,impact.time,'captured contact time remains original');
      assert.ok(chamberFilmFrames(plan,when+CHAMBER_FILM.flashSeconds/2)[0].impacts.some(event=>event.index===index));
      assert.equal(chamberFilmFrames(plan,when+CHAMBER_FILM.flashSeconds+1e-5)[0].impacts.some(event=>event.index===index),false);
    }
  }
});

test('rate-one and omitted-rate historical film plans retain the same samples, flashes and activity',()=>{
  const explicit=ratePlan(1),historical=structuredClone(explicit);delete historical.instances[0].playbackRate;
  for(let time=0;time<explicit.duration+2.4;time+=.025){
    const a=chamberFilmFrames(explicit,time)[0],b=chamberFilmFrames(historical,time)[0];
    assert.equal(a.active,b.active);assert.equal(a.localTime,b.localTime);assert.deepEqual(a.impacts,b.impacts);assert.equal(a.next,b.next);
  }
});

test('repeats restart the captured path at derived entrances and permit the exact flight boundary',()=>{
  for(const rate of [.8,1,1.25]){
    const plan=ratePlan(rate),first=plan.instances[0],second={...first,id:'rate-study-1',repeat:1,start:first.end,end:first.end+first.source.line.terminal.elapsed/rate};
    plan.instances.push(second);plan.duration=second.end;
    const entrance=chamberFilmFrames(plan,second.start)[0];assert.equal(entrance.instance.id,second.id);assert.equal(entrance.localTime,0);
    const during=chamberFilmFrames(plan,second.start+.25)[0];close(during.localTime,.25*rate);
    const end=chamberFilmFrames(plan,second.end+2.4)[0];assert.equal(end.active,false);assert.equal(end.next,null);close(end.localTime,first.source.line.terminal.elapsed);
  }
});

test('actual owner original retains all audio attacks and complete pre-roll on the historical film clock',()=>{
  const before=JSON.stringify(owner),plan=intentAudioPlan(owner);
  assert.ok(plan.preRoll>0);assert.equal(plan.composition.parts.length,4);
  for(const event of plan.events){
    const frame=chamberFilmFrames(plan,event.impact.time).find(frame=>frame.part.id===event.partId);
    assert.ok(frame.impacts.some(impact=>impact.index===event.impactIndex));
    close(frame.localTime,event.originalTime);
  }
  assert.equal(JSON.stringify(owner),before);
});

test('invalid derived rates fail clearly instead of producing hidden or reversed physical playback',()=>{
  for(const rate of [0,-1,NaN,Infinity])assert.throws(()=>chamberFilmFrames(ratePlan(rate),5),/positive finite playback rate/);
});

test('admitted Score audio and film agree at every owner Rain Court impact, with full pre-roll, repeats and unchanged decays',()=>{
  const converted=intentToScore(owner),source=converted.sources.at(-1),sourceBefore=JSON.stringify(source);
  const originalClip=converted.clips.find(clip=>clip.sourceId===source.id);
  let originalVoices;
  for(const rate of [1,.8,1.25]){
    const score=createScoreComposition({...converted,id:`film-rate-${rate}`,sources:[source],clips:[{...originalClip,start:0,rate,repeats:2,interval:source.line.terminal.elapsed/rate+.5}]}),plan=scoreAudioPlan(score);
    const first=plan.instances[0],second=plan.instances[1],path=prepareChamberPath(source.line);
    close(first.start,0);close(second.start,score.clips[0].interval);assert.ok(plan.preRoll>0);
    close(plan.preRoll,plan.placements[0].anchor.time/rate);close(plan.physicalDuration,second.end);close(plan.duration,plan.physicalDuration+2.4);
    for(const event of plan.events){
      const frame=chamberFilmFrames(plan,event.impact.time).find(frame=>frame.part.id===event.partId);
      assert.equal(frame.instance.id,event.instanceId);assert.ok(frame.impacts.some(impact=>impact.index===event.impactIndex));
      close(frame.localTime,event.originalTime);assert.equal(frame.playbackRate,rate);
    }
    for(const instance of plan.instances)for(const point of source.line.points){
      const frame=chamberFilmFrames(plan,instance.start+point.t/rate).find(frame=>frame.part.id===instance.part.id);
      const actual=chamberPathAt(path,frame.localTime);for(const axis of ['x','y','z'])close(actual[axis],point[axis],`sample ${point.t} ${axis}`);
    }
    const voices=plan.events.map(event=>({hz:event.impact.hz,voice:impactAcoustics(event.impact).voice}));
    if(originalVoices)assert.deepEqual(voices,originalVoices,'rate changes time, not oscillator pitches or resonator envelopes');else originalVoices=voices;
    assert.equal(JSON.stringify(score.sources[0]),sourceBefore);assert.equal(JSON.stringify(source),sourceBefore);
  }
});
