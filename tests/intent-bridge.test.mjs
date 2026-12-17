import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {INTENT_RESTORE_KEY,INTENT_COLLECTION_KEY,queueIntentRestore,readIntentRestore,acknowledgeIntentRestore,readLatestIntentCollection,saveIntentCapture} from '../lib/intent-bridge.js';
import {CHAMBER_RESTORE_KEY,queueChamberRestore} from '../lib/chamber-bridge.js';
import {CHAMBER_KEY,createChamberPhrase,createChamberComposition,loadChamberStore,saveChamberStore} from '../lib/chamber-model.js';
import {validateCounterlineRecording} from '../lib/counterline-recording.js';

const captures=JSON.parse(await readFile(new URL('../public/refinement/counterline-examples.json',import.meta.url))).recordings.map(validateCounterlineRecording);
function memory(){const bytes=new Map();return {bytes,getItem:key=>bytes.get(key)??null,setItem:(key,value)=>bytes.set(key,value),removeItem:key=>bytes.delete(key)};}
function put(storage,store){saveChamberStore(storage,store,storage.getItem(CHAMBER_KEY));}

test('intent restore is an isolated, silent handoff and cannot consume Chamber or a newer intent request',()=>{
 const storage=memory(),phrase=createChamberPhrase(captures[0].line,captures[0].acoustics,'Original gesture');
 queueChamberRestore(storage,phrase);const chamber=storage.getItem(CHAMBER_RESTORE_KEY);
 queueIntentRestore(storage,phrase);const request=readIntentRestore(storage);
 assert.deepEqual(request.phrase,phrase);assert.equal(request.warning,'');
 assert.equal(acknowledgeIntentRestore(storage,'stale bytes'),false);
 queueIntentRestore(storage,createChamberPhrase(captures[1].line,captures[1].acoustics));
 assert.equal(acknowledgeIntentRestore(storage,request.raw),false);
 assert.equal(acknowledgeIntentRestore(storage,readIntentRestore(storage).raw),true);
 assert.equal(readIntentRestore(storage).phrase,null);assert.equal(storage.getItem(CHAMBER_RESTORE_KEY),chamber);
 assert.equal(storage.getItem(CHAMBER_KEY),null,'restoring does not modify a recording or launch state');
});

test('unreadable intent restore is retained and does not masquerade as an original physical source',()=>{
 const storage=memory();
 for(const raw of ['{bad',JSON.stringify({format:'rail-golf-chamber-restore',version:1,phrase:{}}),'x'.repeat(300001)]){
  storage.setItem(INTENT_RESTORE_KEY,raw);assert.equal(readIntentRestore(storage).phrase,null);assert.match(readIntentRestore(storage).warning,/preserved/);assert.equal(storage.getItem(INTENT_RESTORE_KEY),raw);
 }
 const changed=structuredClone(createChamberPhrase(captures[0].line,captures[0].acoustics));changed.line.worldSnapshot.world.objects[0].x++;
 assert.throws(()=>queueIntentRestore(storage,changed));assert.throws(()=>queueIntentRestore(null,createChamberPhrase(captures[0].line,captures[0].acoustics)),/unavailable/);
});

test('collect receipt resolves the saved phrase name, preserves original sources and keeps Chamber compositions',()=>{
 const storage=memory(),first=createChamberPhrase(captures[0].line,captures[0].acoustics,'My renamed opening'),composition=createChamberComposition({id:'retain-old-studio',sources:[first]});
 put(storage,{...loadChamberStore(storage).store,phrases:[first],compositions:[composition],draft:composition});
 const original=JSON.stringify(captures),result=saveIntentCapture(storage,captures[0]);
 assert.equal(result.added,false);assert.equal(result.phrase.name,first.name);assert.equal(result.count,1);assert.equal(result.warning,'');
 assert.deepEqual(readLatestIntentCollection(storage),{phrase:first,count:1,warning:''});
 const second=saveIntentCapture(storage,captures[1]);assert.equal(second.added,true);assert.equal(second.count,2);assert.deepEqual(readLatestIntentCollection(storage).phrase,second.phrase);
 const loaded=loadChamberStore(storage);assert.deepEqual(loaded.store.compositions,[composition]);assert.deepEqual(loaded.store.draft,composition);assert.equal(JSON.stringify(captures),original);
 const renamed={...second.phrase,name:'Answer renamed later'};put(storage,{...loaded.store,phrases:[first,renamed]});assert.equal(readLatestIntentCollection(storage).phrase.name,renamed.name,'receipt looks up the current name; it does not duplicate a phrase');
 put(storage,{...loaded.store,phrases:[first]});assert.equal(readLatestIntentCollection(storage).phrase,null,'a stale receipt cannot resurrect a deleted library phrase');
});

test('marker quota failure still reports a successful physical collection; library failure does not write a marker',()=>{
 const storage=memory();
 const markerFailure={getItem:storage.getItem,setItem:(key,value)=>{if(key===INTENT_COLLECTION_KEY)throw Error('marker quota');storage.setItem(key,value);}};
 const saved=saveIntentCapture(markerFailure,captures[0]);assert.equal(saved.count,1);assert.match(saved.warning,/phrase was saved/);assert.equal(loadChamberStore(storage).store.phrases[0].id,saved.phrase.id);
 const prior=storage.getItem(CHAMBER_KEY);const libraryFailure={getItem:storage.getItem,setItem:(key)=>{assert.equal(key,CHAMBER_KEY);throw Error('library quota');}};
 assert.throws(()=>saveIntentCapture(libraryFailure,captures[1]),/quota/);assert.equal(storage.getItem(CHAMBER_KEY),prior);assert.equal(storage.getItem(INTENT_COLLECTION_KEY),null);
});

test('invalid receipts and captures fail clearly without destroying library or historical key bytes',()=>{
 const storage=memory();saveIntentCapture(storage,captures[0]);const physical=storage.getItem(CHAMBER_KEY);storage.setItem('historical-keeps','unchanged');
 for(const raw of ['{broken',JSON.stringify({format:'rail-golf-musical-intent-collection',version:1,phraseId:'external-script'}),'x'.repeat(513)]){
  storage.setItem(INTENT_COLLECTION_KEY,raw);const receipt=readLatestIntentCollection(storage);assert.equal(receipt.phrase,null);assert.equal(receipt.count,1);assert.match(receipt.warning,/marker/);assert.equal(storage.getItem(INTENT_COLLECTION_KEY),raw);assert.equal(storage.getItem(CHAMBER_KEY),physical);
 }
 const interrupted=structuredClone(captures[1]);interrupted.line.terminal.reason='interrupted';assert.throws(()=>saveIntentCapture(storage,interrupted),/Finish/);
 const damaged=structuredClone(captures[1]);damaged.acoustics.normalSpeeds=[];assert.throws(()=>saveIntentCapture(storage,damaged));
 assert.equal(storage.getItem(CHAMBER_KEY),physical);assert.equal(storage.getItem('historical-keeps'),'unchanged');
 storage.setItem(CHAMBER_KEY,'{broken');assert.throws(()=>saveIntentCapture(storage,captures[1]));assert.equal(readLatestIntentCollection(storage).phrase,null);assert.equal(storage.getItem(CHAMBER_KEY),'{broken');
 assert.throws(()=>saveIntentCapture(null,captures[0]));assert.match(readLatestIntentCollection(null).warning,/unavailable/);
});

test('the existing 24 phrase bound applies before a receipt can claim collection',()=>{
 const storage=memory(),phrases=Array.from({length:24},(_,i)=>{const line=structuredClone(captures[0].line);line.id=`synthetic-capacity-${i}`;return createChamberPhrase(line,captures[0].acoustics);});
 put(storage,{...loadChamberStore(storage).store,phrases});const physical=storage.getItem(CHAMBER_KEY);
 assert.throws(()=>saveIntentCapture(storage,captures[1]),/24 phrase slots/);assert.equal(storage.getItem(CHAMBER_KEY),physical);assert.equal(storage.getItem(INTENT_COLLECTION_KEY),null);
});
