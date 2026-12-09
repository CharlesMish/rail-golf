import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {playableInstruments,isPlayableInstrument} from '../lib/playable-collection.js';
import {shortlistRestorePath,shortlistInstruments} from '../lib/shortlist-audition.js';
import {musicalIntentInstruments} from '../lib/musical-intent-instruments.js';
import {validateInstrument,INSTRUMENT_IMPORT_LIMIT} from '../lib/instrument-foundry.js';
import {validateInstrumentProbes} from '../scripts/instrument-foundry/validate.mjs';
import {beats,relationship} from '../scripts/playable-instruments/survey.mjs';

const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const ids=['answering-bow-v1','ricochet-hall-v1','open-span-floor-v1','cloister-v1','rain-garden-v1'];
const dir=id=>id==='answering-bow-v1'?'curved':'playable';

test('the playable workshop holds only the new and revised instruments',()=>{
 const catalog=playableInstruments();
 assert.deepEqual(catalog.map(item=>item.preset.id),ids);
 assert.deepEqual(catalog.map(item=>item.preset.name),['Answering Bow','Ricochet Hall','Open Span, Far Floor','Cloister','Rain Garden']);
 assert.ok(catalog.length<=INSTRUMENT_IMPORT_LIMIT);
 const elsewhere=[...shortlistInstruments(),...musicalIntentInstruments()].map(item=>item.preset.id);
 assert.equal(ids.some(id=>elsewhere.includes(id)),false,'no existing collection changes');
 for(const id of ids)assert.equal(shortlistRestorePath(id),'/lab/counterline-playable');
 assert.equal(isPlayableInstrument('rain-step-v1'),false);
 assert.equal(shortlistRestorePath('rain-step-v1'),'/lab/counterline-placement/shortlist');
});

test('each instrument and its probes pass the unchanged foundry validators',async()=>{
 for(const id of ids){
  const instrument=validateInstrument(await json(`../worlds/instruments/${dir(id)}/${id}/instrument.json`));
  const probes=validateInstrumentProbes(instrument,await json(`../worlds/instruments/${dir(id)}/${id}/probes.json`));
  assert.ok(probes.cases.some(c=>c.kind==='negative'),'unsuccessful cases are part of the evidence');
  assert.ok(instrument.preset.objects.length<=12,'no extra capacity was needed');
 }
});

test('Rain Garden is a revision: every Rain Step piece is present unchanged and Rain Step itself is untouched',async()=>{
 const step=await json('../worlds/instruments/studies/rain-step-v1/instrument.json');
 const garden=await json('../worlds/instruments/playable/rain-garden-v1/instrument.json');
 assert.equal(step.preset.id,'rain-step-v1');assert.equal(step.preset.name,'Rain Step');
 assert.equal(step.preset.objects.length,5);
 for(const piece of step.preset.objects)assert.deepEqual(garden.preset.objects.find(other=>other.id===piece.id),piece);
 assert.deepEqual(garden.preset.rules.launcher,step.preset.rules.launcher,'the original opening is still available');
 assert.notEqual(garden.preset.id,step.preset.id);
});

test('survey reduction merges seam hits into one beat and collapses immediate repeats',()=>{
 const notes=[{piece:'a',note:'C4',time:1,gain:.4},{piece:'b',note:'D4',time:1.05,gain:.3},{piece:'a',note:'C4',time:2,gain:.2},{piece:'a',note:'C4',time:3,gain:.2},{piece:'c',note:'E4',time:4,gain:.01}];
 const b=beats(notes);
 assert.equal(b.length,3,'the 50 ms pair is one attack; the inaudible strike is not counted');
 assert.equal(relationship(b),'a+b > a');
 assert.equal(relationship([]),'(silent)');
});

test('Open Span, Far Floor is a successor: Open Span\'s pieces and opening are unchanged and Open Span itself is untouched',async()=>{
 const span=await json('../worlds/instruments/studies/open-span-v1/instrument.json');
 const next=await json('../worlds/instruments/playable/open-span-floor-v1/instrument.json');
 assert.equal(span.preset.id,'open-span-v1');assert.equal(span.preset.objects.length,3);
 for(const piece of span.preset.objects)assert.deepEqual(next.preset.objects.find(other=>other.id===piece.id),piece);
 assert.deepEqual(next.preset.objects.map(piece=>piece.id).sort(),['far-floor','step-1','step-2','step-3']);
 assert.deepEqual(next.preset.rules.launcher,span.preset.rules.launcher,'the original opening is still available');
});
