import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CHAMBER_RESTORE_KEY,queueChamberRestore,readChamberRestore,acknowledgeChamberRestore,saveChamberCapture} from '../lib/chamber-bridge.js';
import {CHAMBER_KEY,createChamberPhrase,createChamberComposition,loadChamberStore,saveChamberStore} from '../lib/chamber-model.js';
import {validateCounterlineRecording} from '../lib/counterline-recording.js';
import {createWorldcraftStore} from '../lib/worldcraft-model.js';
import {COUNTERLINE_SHELF_PREFIX} from '../lib/counterline.js';

const captures=JSON.parse(await readFile(new URL('../public/refinement/counterline-examples.json',import.meta.url))).recordings.map(validateCounterlineRecording);
const fifth=validateCounterlineRecording(JSON.parse(await readFile(new URL('../public/forms-ensemble/ensemble-examples.json',import.meta.url))).dense);
function memory(){const bytes=new Map();return {bytes,getItem:key=>bytes.get(key)??null,setItem:(key,value)=>bytes.set(key,value),removeItem:key=>bytes.delete(key)};}

test('silent setup handoff preserves original physical and acoustic history and consumes only its own request',()=>{
 const storage=memory(),phrase=createChamberPhrase(captures[0].line,captures[0].acoustics,'An original gesture');
 storage.setItem('legacy shelf','untouched');queueChamberRestore(storage,phrase);
 const loaded=readChamberRestore(storage);
 assert.deepEqual(loaded.phrase,phrase);assert.equal(loaded.warning,'');assert.equal(storage.getItem('legacy shelf'),'untouched');
 assert.equal(acknowledgeChamberRestore(storage,'stale request'),false);assert.equal(storage.getItem(CHAMBER_RESTORE_KEY),loaded.raw);
 queueChamberRestore(storage,createChamberPhrase(captures[1].line,captures[1].acoustics));
 assert.equal(acknowledgeChamberRestore(storage,loaded.raw),false,'a late successful restore must not erase a newer selection');
 const newer=readChamberRestore(storage);assert.equal(acknowledgeChamberRestore(storage,newer.raw),true);assert.equal(readChamberRestore(storage).phrase,null);
});

test('invalid and oversized restoration requests never repair source data or destroy original bytes',()=>{
 const storage=memory();
 for(const raw of ['{bad',JSON.stringify({format:'rail-golf-chamber-restore',version:2,phrase:{}}),'x'.repeat(300001)]){
  storage.setItem(CHAMBER_RESTORE_KEY,raw);const loaded=readChamberRestore(storage);assert.equal(loaded.phrase,null);assert.match(loaded.warning,/preserved/);assert.equal(storage.getItem(CHAMBER_RESTORE_KEY),raw);
 }
 const phrase=structuredClone(createChamberPhrase(captures[0].line,captures[0].acoustics));phrase.line.worldSnapshot.world.objects[0].x++;
 assert.throws(()=>queueChamberRestore(storage,phrase));assert.equal(storage.getItem(CHAMBER_RESTORE_KEY),'x'.repeat(300001));
 assert.throws(()=>queueChamberRestore(null,createChamberPhrase(captures[0].line,captures[0].acoustics)),/unavailable/);
});

test('collecting a completed physical capture is independent of Keep capacity and preserves the current composition',()=>{
 const storage=memory(),first=createChamberPhrase(captures[0].line,captures[0].acoustics,'Renamed in Studio');
 storage.setItem('rail-golf:counterline:legacy-full-shelf','four immutable Keeps');
 const loaded=loadChamberStore(storage),composition=createChamberComposition({id:'bridge-composition',name:'Retained arrangement',sources:[first]});
 saveChamberStore(storage,{...loaded.store,phrases:[first],compositions:[composition],draft:composition},loaded.raw);
 const original=JSON.stringify(captures[1]);const added=saveChamberCapture(storage,captures[1]);
 assert.equal(added.added,true);assert.equal(added.count,2);assert.equal(JSON.stringify(captures[1]),original);
 const saved=loadChamberStore(storage).store;assert.deepEqual(saved.compositions,[composition]);assert.deepEqual(saved.draft,composition);assert.equal(saved.phrases[0].name,'Renamed in Studio');
 const duplicate=saveChamberCapture(storage,captures[0]);assert.equal(duplicate.added,false);assert.equal(duplicate.count,2);assert.equal(loadChamberStore(storage).store.phrases[0].name,'Renamed in Studio');
 assert.equal(storage.getItem('rail-golf:counterline:legacy-full-shelf'),'four immutable Keeps');
});

test('capture failures preserve stored composition and expose interrupted, corrupt and unavailable storage',()=>{
 const storage=memory();saveChamberCapture(storage,captures[0]);const raw=storage.getItem(CHAMBER_KEY);
 const interrupted=structuredClone(captures[1]);interrupted.line.terminal.reason='interrupted';assert.throws(()=>saveChamberCapture(storage,interrupted),/Finish a physical shot/);assert.equal(storage.getItem(CHAMBER_KEY),raw);
 const damaged=structuredClone(captures[1]);damaged.acoustics.normalSpeeds=[];assert.throws(()=>saveChamberCapture(storage,damaged));assert.equal(storage.getItem(CHAMBER_KEY),raw);
 storage.setItem(CHAMBER_KEY,'{corrupt');assert.throws(()=>saveChamberCapture(storage,captures[1]));assert.equal(storage.getItem(CHAMBER_KEY),'{corrupt');
 assert.throws(()=>saveChamberCapture(null,captures[1]));
 const quota={getItem:()=>raw,setItem:()=>{throw Error('quota exceeded');}};assert.throws(()=>saveChamberCapture(quota,captures[1]),/quota/);
});

test('a fifth genuine capture is collected while the original four-Keep shelf remains full and byte-identical',()=>{
 const storage=memory(),shelf=createWorldcraftStore({getItem:key=>storage.getItem(COUNTERLINE_SHELF_PREFIX+key),setItem:(key,value)=>storage.setItem(COUNTERLINE_SHELF_PREFIX+key,value)});
 for(const capture of captures){assert.equal(shelf.keepLine(capture.line).persisted,true);saveChamberCapture(storage,capture);}
 assert.equal(shelf.lines().length,4);const legacy=[...storage.bytes].filter(([key])=>key.startsWith(COUNTERLINE_SHELF_PREFIX));
 assert.ok(legacy.length>0);const result=saveChamberCapture(storage,fifth);assert.equal(result.count,5);assert.equal(result.added,true);assert.equal(shelf.lines().length,4);
 for(const [key,value]of legacy)assert.equal(storage.getItem(key),value);
});
