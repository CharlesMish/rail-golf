import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {COLLECTION_KEY,COLLECTION_STUDIO_KEY,emptyCollection,validateCollection,loadCollection,saveCollection,mergeCollectionPhrases,addCollectionCapture,recoverHistoricalCollection,collectionSize,collectionLibrary,loadCollectionLibrary,saveCollectionLibrary,collectionWorkspace,validateCollectionWorkspace,collectionStudioStorage,phraseInterpretation,beginCollectionSession} from '../lib/phrase-collection.js';
import {createChamberPhrase,CHAMBER_KEY,CHAMBER_LIMITS,saveChamberStore,emptyChamberStore} from '../lib/chamber-model.js';
import {emptyAcousticStore,LISTENING_KEY,saveAcousticStore,loadAcousticStore} from '../lib/acoustic-studio.js';
import {acousticPlan} from '../lib/acoustic-foundry.js';
import {COLLECTION_REPERTOIRE,collectionInstruments,collectionRestorePath} from '../lib/collection-repertoire.js';
import {musicalIntentInstruments} from '../lib/musical-intent-instruments.js';
import {playableInstruments} from '../lib/playable-collection.js';
import {shortlistInstruments,researchStudyInstruments} from '../lib/shortlist-audition.js';
const fixture=JSON.parse(await readFile(new URL('../public/play-compose/bow-and-answer.json',import.meta.url),'utf8'));
const phrase=fixture.score.sources[0],capture={format:'rail-golf-counterline-recording',version:1,line:phrase.line,acoustics:phrase.acoustics};
const storage=()=>{const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
const many=n=>Array.from({length:n},(_,i)=>createChamberPhrase({...phrase.line,id:`test-collection-${i}`},phrase.acoustics,`Entry ${i}`));

test('64 collected phrases roundtrip without changing historical or ensemble limits',()=>{
 const s=storage(),value={...emptyCollection(),phrases:many(64)};const raw=saveCollection(s,value,null);
 assert.equal(loadCollection(s).value.phrases.length,64);assert.deepEqual(validateCollection(JSON.parse(raw)),value);
 assert.equal(loadCollectionLibrary(s).store.phrases.length,64);assert.equal(collectionLibrary(value).phrases.length,64);
 assert.equal(CHAMBER_LIMITS.phrases,24);assert.equal(CHAMBER_LIMITS.parts,4);
 assert.throws(()=>saveCollection(s,{...value,phrases:[...value.phrases,createChamberPhrase({...phrase.line,id:'overflow'},phrase.acoustics)]},raw),/64/);
 assert.equal(s.getItem(COLLECTION_KEY),raw);
});
test('collect is idempotent, preserves edited names and immutable physical history',()=>{
 const once=addCollectionCapture(emptyCollection(),capture),named={...once.value,phrases:[{...once.phrase,name:'My bow'}]};
 const twice=addCollectionCapture(named,capture);assert.equal(twice.value.phrases.length,1);assert.equal(twice.value.phrases[0].name,'My bow');assert.deepEqual(twice.phrase.line,phrase.line);
 assert.throws(()=>mergeCollectionPhrases([phrase],[{...phrase,id:'phrase-0000000000000000'}]),/identity/i);
 const alternate=createChamberPhrase({...phrase.line,setup:{...phrase.line.setup,yaw:phrase.line.setup.yaw+1}},phrase.acoustics);
 assert.throws(()=>mergeCollectionPhrases([phrase],[alternate]),/physical history/);
});
test('same physical line with distinct acoustic provenance stays two explicit interpretations',()=>{
 const historical=createChamberPhrase(phrase.line,null);assert.equal(mergeCollectionPhrases([phrase],[historical]).length,2);
});
test('quota failure and stale writes never replace saved bytes',()=>{
 const s=storage(),value={...emptyCollection(),phrases:[phrase]},raw=saveCollection(s,value,null);
 assert.throws(()=>saveCollection(s,emptyCollection(),null),/Another tab/);assert.equal(s.getItem(COLLECTION_KEY),raw);
 const fail={getItem:s.getItem,setItem(){throw Error('QuotaExceededError');}};
 assert.throws(()=>saveCollection(fail,emptyCollection(),raw),/not saved/);assert.equal(s.getItem(COLLECTION_KEY),raw);
});
test('malformed and oversized storage remains untouched, including attempted same-raw writes',()=>{
 const s=storage();s.setItem(COLLECTION_KEY,'{broken');assert.equal(loadCollection(s).writable,false);assert.throws(()=>saveCollection(s,emptyCollection(),'{broken'));assert.equal(s.getItem(COLLECTION_KEY),'{broken');
 s.setItem(COLLECTION_KEY,'x'.repeat(3600001));assert.equal(loadCollection(s).writable,false);
 assert.equal(loadCollection(null).writable,false);
});
test('pins are bounded references, retained by library saves and pruned only with explicit removal',()=>{
 const s=storage(),phrases=many(13),value={...emptyCollection(),phrases,pins:phrases.slice(0,12).map(p=>p.id)};let raw=saveCollection(s,value,null);
 assert.throws(()=>validateCollection({...value,pins:phrases.map(p=>p.id)}),/12/);
 assert.throws(()=>validateCollection({...value,pins:['missing']}),/missing/);
 raw=saveCollectionLibrary(s,collectionLibrary({...value,phrases:phrases.slice(1)}),raw);assert.equal(JSON.parse(raw).pins.length,11);
});
test('historical recovery is explicit, deduplicates and does not write old storage',()=>{
 const s=storage();saveChamberStore(s,{...emptyChamberStore(),phrases:[phrase]},null);const before=s.getItem(CHAMBER_KEY);
 assert.equal(loadCollection(s).value.phrases.length,0);const recovered=recoverHistoricalCollection(s,emptyCollection());assert.equal(recovered.value.phrases.length,1);assert.equal(s.getItem(CHAMBER_KEY),before);assert.equal(s.getItem(COLLECTION_KEY),null);
 saveCollection(s,recovered.value,null);assert.equal(recoverHistoricalCollection(s,recovered.value).value.phrases.length,1);
});
test('complete collection workspace supports 64 phrases and pinned names with exact voice snapshots',()=>{
 const collection={...emptyCollection(),phrases:many(64),pins:[]};collection.pins=[collection.phrases[1].id];
 const studio={...emptyAcousticStore(),score:{...emptyAcousticStore().score,draft:fixture.score},draftVoices:fixture.assignments};
 const bundle=collectionWorkspace(studio,collection);assert.deepEqual(validateCollectionWorkspace(JSON.parse(JSON.stringify(bundle))),bundle);
 assert.equal(bundle.collection.phrases.length,64);assert.deepEqual(bundle.studio.draftVoices,fixture.assignments);
});
test('candidate studio forks on first write and preserves historical studio bytes',()=>{
 const s=storage(),old=emptyAcousticStore();saveAcousticStore(s,old,null);const before=s.getItem(LISTENING_KEY),adapter=collectionStudioStorage(s);
 assert.equal(loadAcousticStore(adapter).raw,before);saveAcousticStore(adapter,old,before);assert.equal(s.getItem(LISTENING_KEY),before);assert.equal(s.getItem(COLLECTION_STUDIO_KEY),before);
});
test('in-place phrase auditions share composition admission and retain original capture',()=>{
 const bytes=JSON.stringify(phrase),plans=['original-v1','heartwood-marimba-dry-v1','heartwood-rosewood-dry-v1','heartwood-marimba-damped-v1'].map(v=>acousticPlan(phraseInterpretation(phrase,v)));
 for(const plan of plans){assert.deepEqual(plan.events.map(e=>[e.impact.time,e.impact.hz,e.impact.piece]),plans[0].events.map(e=>[e.impact.time,e.impact.hz,e.impact.piece]));assert.ok(plan.duration>=plan.physicalDuration);assert.deepEqual(plan.score.sources[0],phrase);assert.ok(plan.peakSources<=256);assert.ok(plan.peakNodes<=800);}
 assert.equal(JSON.stringify(phrase),bytes);assert.throws(()=>phraseInterpretation(phrase,'invented-music-box'),/assignment/i);
});
test('repertoire rearranges all twenty identities with byte-identical definitions and correct restore groups',()=>{
 const previous=[...musicalIntentInstruments(),...playableInstruments(),...shortlistInstruments(),...researchStudyInstruments()],seen=new Set();
 for(const group of COLLECTION_REPERTOIRE){const values=collectionInstruments(group.id);assert.ok(values.length<=6);for(const instrument of values){const id=instrument.preset.id;assert.ok(!seen.has(id));seen.add(id);assert.deepEqual(instrument,previous.find(i=>i.preset.id===id));assert.equal(collectionRestorePath(id),group.href);}}
 assert.equal(seen.size,20);assert.deepEqual(COLLECTION_REPERTOIRE[0].ids,['descending-resonance','chime-terraces','hairpin-fable-v1','ricochet-hall-v1','open-span-floor-v1','cloister-v1']);
});
test('browser write lease fails closed when unavailable and is released at page exit',async()=>{
 const statuses=[];let callback,done=false;const release=beginCollectionSession(s=>statuses.push(s),{request:async(name,options,cb)=>{assert.equal(name,'rail-golf:collection-editor:v1');assert.equal(options.ifAvailable,true);callback=cb;await cb({name});done=true;}});
 await Promise.resolve();assert.ok(statuses.includes('Collection storage ready.'));assert.equal(done,false);release();await new Promise(r=>setImmediate(r));assert.equal(done,true);
 await callback(null);assert.match(statuses.at(-1),/ready/); // cancelled lease cannot change the view
 beginCollectionSession(s=>statuses.push(s),null);assert.match(statuses.at(-1),/no safe cross-tab/);
});
test('serialized size distinguishes actual UTF-8 bytes from browser UTF-16 estimate',()=>{
 const value={...emptyCollection(),phrases:[{...phrase,name:'弓の響き'}]};const raw=JSON.stringify(value),size=collectionSize(value);assert.equal(size.utf8,Buffer.byteLength(raw));assert.equal(size.utf16,raw.length*2);assert.ok(size.utf8<3600000);
});

test('muted bronze matches the pinned donor preset at measured speed, with full natural lifetime',async()=>{
 const {acousticNote}=await import('../lib/acoustic-voices.js'),{notePlan5}=await import('../lib/acoustic-donors/heartwood/engine5.js');
 const evidence=JSON.parse(await readFile(new URL('../docs/experiments/collection-expression/measurements.json',import.meta.url),'utf8'));
 for(const midi of [36,60,84])for(const velocity of [.02,.45,1]){
  const hz=440*2**((midi-69)/12),expected=notePlan5({...evidence.presets['Bronze — muted'],room:0,spread:0,velocity},midi,44100);expected.amplitude*=.25;
  const actual=acousticNote('heartwood-muted-bronze-dry-v1',hz,velocity*32,.8,.25);
  assert.deepEqual(actual.plan,expected);assert.equal(actual.duration,expected.duration);assert.equal(actual.sources,expected.partials.length+(expected.strike?1:0));
 }
 const p=acousticPlan(phraseInterpretation(phrase,'heartwood-muted-bronze-dry-v1'));assert.deepEqual(p.score.sources[0],phrase);assert.ok(p.duration>p.physicalDuration);
});
