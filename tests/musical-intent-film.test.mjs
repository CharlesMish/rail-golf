import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chamberToIntent,createSurfaceTuning,originalIntentInterpretation} from '../lib/musical-intent-model.js';
import {intentAudioPlan} from '../lib/musical-intent-audio.js';
import {intentFilmImpactLabels} from '../lib/musical-intent-film.js';
test('film pitch labels follow actual tuned and transposed audio without changing captured histories',()=>{
 const input=JSON.parse(readFileSync(new URL('../public/chamber-studio/room-for-answers.json',import.meta.url))),base=chamberToIntent(input);
 const source=base.sources.find(s=>s.line.performance.impacts.length===5&&s.line.performance.impacts[0].note==='D4'&&s.line.performance.impacts[1].note==='E4');
 const originalBytes=JSON.stringify(base.sources),tuning=createSurfaceTuning(source,{pitches:[{piece:source.line.performance.impacts[0].piece,midi:48}]});
 const tuned={...base,tunings:[tuning],clips:base.clips.map(c=>c.sourceId===source.id?{...c,tuningId:tuning.id}:c)};
 const plan=intentAudioPlan(tuned),labels=intentFilmImpactLabels(plan),events=plan.events.filter(e=>e.sourceId===source.id&&e.impactIndex===0);
 assert.ok(events.length);for(const e of events)assert.equal(labels[`${e.instanceId}:${e.impactIndex}`],'C3');
 const oldLabels=intentFilmImpactLabels(intentAudioPlan(originalIntentInterpretation(tuned)));for(const e of events)assert.equal(oldLabels[`${e.instanceId}:${e.impactIndex}`],'D4');
 const lower=intentAudioPlan({...tuned,parts:tuned.parts.map(p=>({...p,transpose:-12}))}),lowerLabels=intentFilmImpactLabels(lower);for(const e of events)assert.equal(lowerLabels[`${e.instanceId}:${e.impactIndex}`],'C2');
 assert.equal(intentFilmImpactLabels({events:[{instanceId:'x',impactIndex:0,impact:{hz:82,material:'thunk'}}]})['x:0'],'thunk');
 assert.equal(JSON.stringify(base.sources),originalBytes);
});
