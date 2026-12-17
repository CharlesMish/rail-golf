import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {shortlistInstruments,researchStudyInstruments,shortlistRestorePath} from '../lib/shortlist-audition.js';
import {exhibitionInstruments} from '../lib/instrument-exhibition.js';
import {registeredInstruments} from '../lib/instrument-catalog.js';
import {musicalIntentInstruments} from '../lib/musical-intent-instruments.js';
import {appendInstrument,INSTRUMENT_IMPORT_LIMIT,instrumentReferences} from '../lib/instrument-foundry.js';

const shortlist=['plain-song-v1','exchange-departure-v1','clap-wicket-v1','open-span-v1','far-bells-v1','rain-step-v1'];
const studies=['glass-shelves-v1','faceted-arc-v1'];
const originals=['descending-resonance','chime-terraces','exchange','hairpin-fable-v1','antiphonal-arc-v1','rain-court-v1','reply-benches-v1'];

test('the recommended collection is the six shortlisted instruments and nothing else',()=>{
 const catalog=shortlistInstruments();
 assert.equal(INSTRUMENT_IMPORT_LIMIT,6);
 assert.deepEqual(catalog.map(item=>item.preset.id),shortlist);
 assert.deepEqual(catalog.map(item=>item.preset.name),['Plain Song','Departure','Clap Wicket','Open Span','Far Bells','Rain Step']);
 assert.equal(catalog.some(item=>studies.includes(item.preset.id)),false);
 const extra=structuredClone(catalog[0]);
 extra.preset.id='shortlist-overflow';
 assert.throws(()=>appendInstrument(catalog,extra),/six additional/);
});

test('research studies stay off the recommended collection',()=>{
 const catalog=researchStudyInstruments();
 assert.deepEqual(catalog.map(item=>item.preset.id),studies);
 assert.equal(catalog.length<INSTRUMENT_IMPORT_LIMIT,true);
});

test('curated lists do not replace the original seven or the foundry registry',()=>{
 const before={registered:registeredInstruments().map(item=>item.preset.id),exhibition:exhibitionInstruments().map(item=>item.preset.id),intent:musicalIntentInstruments().map(item=>item.preset.id),references:instrumentReferences().map(item=>item.preset.id)};
 shortlistInstruments();
 researchStudyInstruments();
 assert.deepEqual(registeredInstruments().map(item=>item.preset.id),before.registered);
 assert.deepEqual(exhibitionInstruments().map(item=>item.preset.id),before.exhibition);
 assert.deepEqual(musicalIntentInstruments().map(item=>item.preset.id),before.intent);
 assert.deepEqual(before.intent,originals);
 assert.deepEqual(instrumentReferences().map(item=>item.preset.id),before.references);
});

test('restore returns a collected phrase to the page that already contains its instrument',()=>{
 assert.equal(shortlistRestorePath('clap-wicket-v1'),'/lab/counterline-placement/shortlist');
 assert.equal(shortlistRestorePath('rain-step-v1'),'/lab/counterline-placement/shortlist');
 assert.equal(shortlistRestorePath('glass-shelves-v1'),'/lab/counterline-placement/studies');
 assert.equal(shortlistRestorePath('faceted-arc-v1'),'/lab/counterline-placement/studies');
 assert.equal(shortlistRestorePath('exchange'),'/lab/counterline-placement/discover');
 assert.equal(shortlistRestorePath('rain-court-v1'),'/lab/counterline-placement/discover');
});

test('the shortlist page pins the collection and does not ask for a JSON import',async()=>{
 const page=await readFile(new URL('../app/lab/counterline-placement/shortlist/page.tsx',import.meta.url),'utf8');
 const studies=await readFile(new URL('../app/lab/counterline-placement/studies/page.tsx',import.meta.url),'utf8');
 const discover=await readFile(new URL('../app/lab/counterline-placement/discover/page.tsx',import.meta.url),'utf8');
 assert.match(page,/shortlistInstruments\(\)/);
 assert.match(page,/allowInstrumentImport=\{false\}/);
 assert.match(page,/intentDestination="\/lab\/counterline-placement"/);
 assert.doesNotMatch(page,/researchStudyInstruments|glass-shelves|faceted-arc/);
 assert.match(studies,/researchStudyInstruments\(\)/);
 assert.match(studies,/not the recommended collection/);
 assert.match(discover,/musicalIntentInstruments\(\)/);
 assert.doesNotMatch(discover,/shortlistInstruments/);
});
