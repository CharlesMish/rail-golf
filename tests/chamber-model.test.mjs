import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CHAMBER_KEY,CHAMBER_LIMITS,createChamberPhrase,validateChamberPhrase,chamberPart,createChamberComposition,validateChamberComposition,compileChamberComposition,chamberPhraseSummary,mergeChamberPhrases,importChamber,emptyChamberStore,validateChamberStore,loadChamberStore,saveChamberStore,collectChamberCaptures} from '../lib/chamber-model.js';
import {validateCounterlineRecording,COUNTERLINE_RECORDINGS_KEY} from '../lib/counterline-recording.js';
import {createCounterlineEnsemble,ENSEMBLE_KEY} from '../lib/counterline-ensemble.js';
import {createCounterlinePair,COUNTERLINE_PAIR_KEY,COUNTERLINE_SHELF_PREFIX} from '../lib/counterline.js';
import {createLoopPlan,LOOP_STORAGE_KEY} from '../lib/playability-loops.js';
import {WORLDCRAFT_STORAGE_PREFIX} from '../lib/worldcraft-model.js';
const captures=JSON.parse(await readFile(new URL('../public/refinement/counterline-examples.json',import.meta.url))).recordings.map(validateCounterlineRecording);
const copy=structuredClone;
const phrase=(i=0)=>createChamberPhrase(captures[i].line,captures[i].acoustics,`Phrase ${i+1}`);
const composition=()=>{const source=phrase();return createChamberComposition({id:'study',name:'Quiet answers',sources:[source],parts:[chamberPart('one','One'),{...chamberPart('two','Two'),transpose:12,pan:.6}],clips:[{id:'first',sourceId:source.id,partId:'one',start:.25,repeats:2,interval:10},{id:'answer',sourceId:source.id,partId:'two',start:4,repeats:1,interval:0}]});};
const storageFixture=()=>{const bytes=new Map();let writes=0;return {bytes,get writes(){return writes;},storage:{getItem:key=>bytes.get(key)??null,setItem:(key,value)=>{writes++;bytes.set(key,value);}}};};

test('phrase captures retain physical and acoustic provenance exactly and freeze only historical data',()=>{
 const source=copy(captures[0]),before=JSON.stringify(source),p=createChamberPhrase(source.line,source.acoustics,'A retained phrase');
 assert.deepEqual(p.line,source.line);assert.deepEqual(p.acoustics,source.acoustics);assert.notEqual(p.line,source.line);assert.notEqual(p.acoustics,source.acoustics);
 assert.throws(()=>p.line.points[0].x++);assert.throws(()=>p.acoustics.profile.dynamics='total-speed');
 p.name='My renamed phrase';assert.equal(validateChamberPhrase(p).id,p.id);
 source.line.points[0].x++;assert.notEqual(source.line.points[0].x,p.line.points[0].x);assert.notEqual(JSON.stringify(source),before);
 assert.equal(JSON.stringify({format:'rail-golf-counterline-recording',version:1,line:p.line,acoustics:p.acoustics}),before);
});

test('source identity is stable across object-key order and changes with captured acoustic interpretation',()=>{
 const a=phrase(),reordered=JSON.parse(JSON.stringify(captures[0],(key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).reverse()):value));
 const b=createChamberPhrase(reordered.line,reordered.acoustics,'Another name'),legacy=createChamberPhrase(captures[0].line,null);
 assert.equal(a.id,b.id);assert.notEqual(a.id,legacy.id);assert.deepEqual(legacy.line,a.line);assert.match(chamberPhraseSummary(legacy).acoustics,/unknown/);
 const altered=copy(a);altered.acoustics=null;assert.throws(()=>validateChamberPhrase(altered),/identity/);
});

test('free entrances and repetitions preserve physical times, adjacent impacts and original pitch history',()=>{
 const original=composition(),bytes=JSON.stringify(original.sources),plan=compileChamberComposition(original);
 assert.deepEqual(plan.instances.map(i=>[i.start,i.part.id,i.repeat]),[[.25,'one',0],[4,'two',0],[10.25,'one',1]]);
 assert.equal(plan.duration,10.25+Number(captures[0].line.terminal.elapsed));
 for(const instance of plan.instances){assert.deepEqual(instance.source.line,captures[0].line);assert.equal(instance.end,instance.start+Number(captures[0].line.terminal.elapsed));}
 assert.equal(JSON.stringify(original.sources),bytes);assert.equal(plan.instances[1].part.transpose,12);assert.equal(plan.instances[1].part.pan,.6);
 const summary=chamberPhraseSummary(original.sources[0]);assert.deepEqual(summary.times,captures[0].line.performance.impacts.map(i=>i.time));assert.deepEqual(summary.notes,captures[0].line.performance.impacts.map(i=>i.note));
});

test('physical flight overlap is refused on one part but overlapping tails and different parts are valid',()=>{
 const p=phrase(),duration=Number(p.line.terminal.elapsed),base=composition();base.clips=[{id:'repeat',sourceId:p.id,partId:'one',start:0,repeats:2,interval:duration}];
 assert.equal(compileChamberComposition(base).instances.length,2);
 const overlapping=copy(base);overlapping.clips[0].interval=duration-.01;assert.throws(()=>compileChamberComposition(overlapping),/overlapping physical flights/);
 const separate=copy(base);separate.clips[0].repeats=1;separate.clips.push({...separate.clips[0],id:'together',partId:'two'});assert.equal(compileChamberComposition(separate).instances.length,2);
 const mute=copy(overlapping);mute.parts[0].muted=true;assert.throws(()=>compileChamberComposition(mute),/overlapping physical flights/);
});

test('composition validator rejects missing sources, unsafe fields, unbounded controls and unsupported versions',()=>{
 const changes=[v=>v.version=2,v=>v.script='remote',v=>v.sources[0].remoteAsset='url',v=>v.parts[0].gain=.451,v=>v.parts[0].pan=1.01,v=>v.parts[0].transpose=1.5,v=>v.parts[0].transpose=13,v=>v.parts[0].muted=1,v=>v.parts[0].name='\nHidden',v=>v.parts[0].id='bad id',v=>v.parts.push(...Array(3).fill(copy(v.parts[0]))),v=>v.clips[0].start=NaN,v=>v.clips[0].start=-.1,v=>v.clips[0].interval=Infinity,v=>v.clips[0].repeats=0,v=>v.clips[0].repeats=17,v=>v.clips[0].repeats=1.5,v=>v.clips[0].sourceId='missing',v=>v.clips[0].partId='missing',v=>v.clips.push(copy(v.clips[0])),v=>v.sources.push(copy(v.sources[0])),v=>v.clips[0].start=119];
 for(const mutate of changes){const bad=copy(composition());mutate(bad);assert.throws(()=>validateChamberComposition(bad));}
});

test('expanded instance and physical duration limits are enforced before playback',()=>{
 const v=composition();v.clips=Array.from({length:9},(_,i)=>({...v.clips[0],id:`many-${i}`,repeats:16,interval:1}));assert.throws(()=>validateChamberComposition(v),/128 expanded/);
 const over=composition();over.clips=[{...over.clips[0],start:120,repeats:1}];assert.throws(()=>validateChamberComposition(over),/120 seconds/);
 const endpoint=composition();endpoint.clips=[{...endpoint.clips[0],start:120-Number(endpoint.sources[0].line.terminal.elapsed),repeats:1}];assert.equal(compileChamberComposition(endpoint).duration,120);
});

test('library merging is explicit, deduplicated and preserves an existing user name',()=>{
 const a=phrase(),again={...phrase(),name:'Unwanted replacement'};const merged=mergeChamberPhrases([a],[again]);assert.equal(merged.length,1);assert.equal(merged[0].name,a.name);
 const bad=copy(a);bad.line.id='different-physical-id';assert.throws(()=>mergeChamberPhrases([a],[bad]),/identity/);
 const history=copy(captures[0].line);history.createdAt='2026-11-29T12:34:56.000Z';const conflict=createChamberPhrase(history,captures[0].acoustics);
 assert.throws(()=>mergeChamberPhrases([a],[conflict]),/conflicting recorded history/);
});

test('24 bounded phrase slots never silently evict an existing source',()=>{
 const originals=Array.from({length:24},(_,i)=>{const line=copy(captures[0].line);line.id=`line-${i}`;return createChamberPhrase(line,captures[0].acoustics);});assert.equal(mergeChamberPhrases([],originals).length,24);
 const extra=copy(captures[0].line);extra.id='line-extra';assert.throws(()=>mergeChamberPhrases(originals,[createChamberPhrase(extra,captures[0].acoustics)]),/24 phrase slots/);assert.equal(originals.length,24);
});

test('old ensembles import independent sources with original levels, mute and acoustic sidecars',()=>{
 const settings={layers:[{gain:.15,muted:false},{gain:.35,muted:true},{gain:.45,muted:false}]},old=createCounterlineEnsemble(captures.slice(0,3).map(r=>r.line),captures.slice(0,3).map(r=>r.acoustics),settings),bytes=JSON.stringify(old),result=importChamber(old);
 assert.equal(result.phrases.length,3);assert.equal(result.composition.parts.length,3);assert.deepEqual(result.composition.parts.map(({gain,muted})=>({gain,muted})),settings.layers);assert.ok(result.composition.clips.every(c=>c.start===0&&c.repeats===1));
 result.phrases.forEach((p,i)=>{assert.deepEqual(p.line,old.sources[i]);assert.deepEqual(p.acoustics,old.acoustics[i]);});assert.equal(JSON.stringify(old),bytes);
 const sparse=createCounterlineEnsemble([null,captures[1].line,captures[2].line],[null,captures[1].acoustics,captures[2].acoustics],{});assert.deepEqual(importChamber(sparse).composition.parts.map(p=>p.id),['part-2','part-3']);
});

test('old paired formats preserve unknown timbre honestly and retain captured policies when present',()=>{
 const sources=captures.slice(0,2),legacy=createCounterlinePair(...sources.map(r=>r.line),{companionMuted:true}),captured=createCounterlinePair(...sources.map(r=>r.line),{liveMuted:true},sources.map(r=>r.acoustics));
 for(const input of [legacy,captured]){const bytes=JSON.stringify(input),result=importChamber(input);assert.equal(JSON.stringify(input),bytes);assert.deepEqual(result.composition.parts.map(p=>p.gain),[.45,.45]);assert.equal(result.composition.parts[0].muted,input.settings.companionMuted);assert.equal(result.composition.parts[1].muted,input.settings.liveMuted);result.phrases.forEach((p,i)=>assert.deepEqual(p.acoustics,input.version===2?input.acoustics[i]:null));}
});

test('Contact Loops import preserves complete phrase repetition and half-period launch offset',()=>{
 const plan=createLoopPlan(captures.slice(0,2).map(r=>r.line),true),result=importChamber(plan),instances=compileChamberComposition(result.composition).instances;
 assert.equal(instances.length,plan.cycles*2);assert.equal(result.composition.clips[1].start,plan.period/2);assert.ok(result.composition.clips.every(c=>c.interval===plan.period&&c.repeats===plan.cycles));assert.ok(result.phrases.every(p=>p.acoustics===null));
});

test('individual captures, Keep exports and phrase exports import without pretending a recording is another shot',()=>{
 const recording=captures[0],single=importChamber(recording);assert.equal(single.composition,null);assert.deepEqual(single.phrases[0].acoustics,recording.acoustics);
 const local={format:'rail-golf-worldcraft-local-export',version:1,worlds:[],lines:[recording.line]};assert.equal(importChamber(local).phrases[0].acoustics,null);
 const bundle={format:'rail-golf-counterline-recordings',version:1,recordings:[recording],legacyLines:[captures[1].line]};const result=importChamber(bundle);assert.equal(result.phrases.length,2);assert.deepEqual(result.phrases[0].acoustics,recording.acoustics);assert.equal(result.phrases[1].acoustics,null);
 const exportPhrase={format:'rail-golf-chamber-phrase',version:1,phrase:phrase()};assert.deepEqual(importChamber(exportPhrase).phrases,[phrase()]);
});

test('source removal leaves saved compositions and the draft completely self-contained',()=>{
 const p=phrase(),c=composition(),store={...emptyChamberStore(),phrases:[p],compositions:[c],draft:copy(c)},valid=validateChamberStore(store);valid.phrases=[];
 const restored=validateChamberStore(JSON.parse(JSON.stringify(valid)));assert.equal(restored.phrases.length,0);assert.deepEqual(restored.compositions[0].sources[0],p);assert.deepEqual(restored.draft.sources[0],p);assert.equal(compileChamberComposition(restored.compositions[0]).instances.length,3);
});

test('storage round-trips library, draft and saved arrangement atomically under a new key',()=>{
 const f=storageFixture(),value={...emptyChamberStore(),phrases:[phrase()],compositions:[composition()],draft:composition()};f.bytes.set(ENSEMBLE_KEY,'historical bytes');let loaded=loadChamberStore(f.storage);assert.equal(loaded.writable,true);const raw=saveChamberStore(f.storage,value,loaded.raw);loaded=loadChamberStore(f.storage);assert.equal(loaded.raw,raw);assert.deepEqual(loaded.store,value);assert.equal(f.bytes.get(ENSEMBLE_KEY),'historical bytes');assert.equal(f.writes,1);
 const imported=importChamber(JSON.parse(raw));assert.deepEqual(imported.phrases,value.phrases);assert.deepEqual(imported.compositions,value.compositions);assert.deepEqual(imported.composition,value.draft);
});

test('corrupt, oversized, stale and quota-limited storage preserve old bytes and never claim success',()=>{
 const f=storageFixture(),value={...emptyChamberStore(),phrases:[phrase()]};f.bytes.set(CHAMBER_KEY,'{bad');assert.equal(loadChamberStore(f.storage).writable,false);assert.throws(()=>saveChamberStore(f.storage,value,'{bad'),/unreadable/);assert.equal(f.bytes.get(CHAMBER_KEY),'{bad');assert.equal(f.writes,0);
 f.bytes.delete(CHAMBER_KEY);const raw=saveChamberStore(f.storage,value,null);assert.throws(()=>saveChamberStore(f.storage,emptyChamberStore(),null),/Another tab/);assert.equal(f.bytes.get(CHAMBER_KEY),raw);
 const quota={getItem:f.storage.getItem,setItem(){throw Error('QuotaExceededError');}};assert.throws(()=>saveChamberStore(quota,emptyChamberStore(),raw),/not saved/);assert.equal(f.bytes.get(CHAMBER_KEY),raw);
 f.bytes.set(CHAMBER_KEY,'x'.repeat(CHAMBER_LIMITS.bytes+1));assert.equal(loadChamberStore(f.storage).writable,false);assert.equal(f.bytes.get(CHAMBER_KEY).length,CHAMBER_LIMITS.bytes+1);
 assert.equal(loadChamberStore(null).writable,false);assert.throws(()=>saveChamberStore(null,value,null),/unavailable/);
});

test('store enforces saved composition and source consistency limits without trimming',()=>{
 const store={...emptyChamberStore(),compositions:Array.from({length:9},(_,i)=>({...composition(),id:`song-${i}`}))};assert.throws(()=>validateChamberStore(store),/eight saved/);
 const duplicate={...emptyChamberStore(),compositions:[composition(),composition()]};assert.throws(()=>validateChamberStore(duplicate),/Duplicate composition/);
 const huge={...emptyChamberStore(),extra:'é'.repeat(1800001)};assert.throws(()=>validateChamberStore(huge),/bounded storage/);
});

test('collection reads historical shelves without writes and uses captured acoustics for matching Keeps',()=>{
 const f=storageFixture(),a=captures[0],b=captures[1];f.bytes.set(COUNTERLINE_RECORDINGS_KEY,JSON.stringify([a]));f.bytes.set(COUNTERLINE_SHELF_PREFIX+WORLDCRAFT_STORAGE_PREFIX+'lines',JSON.stringify({version:1,entries:[a.line,b.line]}));f.bytes.set(COUNTERLINE_PAIR_KEY,JSON.stringify(createCounterlinePair(a.line,b.line,{},[a.acoustics,null])));
 const before=JSON.stringify([...f.bytes]),result=collectChamberCaptures(f.storage);assert.equal(result.warnings.length,0);assert.equal(result.phrases.length,2);assert.deepEqual(result.phrases.find(p=>p.line.id===a.line.id).acoustics,a.acoustics);assert.equal(result.phrases.find(p=>p.line.id===b.line.id).acoustics,null);assert.equal(JSON.stringify([...f.bytes]),before);assert.equal(f.writes,0);
});

test('malformed historical shelves are isolated with explicit warnings while valid ensembles remain available',()=>{
 const f=storageFixture();f.bytes.set(COUNTERLINE_RECORDINGS_KEY,'{invalid');f.bytes.set(ENSEMBLE_KEY,JSON.stringify([createCounterlineEnsemble([null,captures[0].line,captures[1].line],[null,captures[0].acoustics,captures[1].acoustics],{})]));f.bytes.set(LOOP_STORAGE_KEY,'{invalid');const result=collectChamberCaptures(f.storage);assert.equal(result.phrases.length,2);assert.equal(result.warnings.length,2);assert.equal(f.bytes.get(COUNTERLINE_RECORDINGS_KEY),'{invalid');assert.equal(f.writes,0);
});


test('a historical Contact Loops arrangement beyond 120 seconds imports sources with a warning rather than clipping repetitions',()=>{
 // Deliberately extended terminal timestamp is a validator fixture, not Havok evidence.
 const line=copy(captures[0].line);line.id='long-validator-fixture';line.terminal.elapsed=29;line.points.at(-1).t=29;
 const old=createLoopPlan([line,line],true),bytes=JSON.stringify(old),result=importChamber(old);
 assert.ok((old.cycles-1)*old.period+old.period/2+29>120);assert.equal(result.phrases.length,1);assert.equal(result.composition,null);assert.match(result.warnings[0],/not shortened/);assert.equal(JSON.stringify(old),bytes);assert.equal(result.phrases[0].line.terminal.elapsed,29);
});
