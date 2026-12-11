// Opt-in collection. Historical Chamber/Worldcraft limits and keys are untouched.
import {createChamberPhrase,validateChamberPhrase,emptyChamberStore,loadChamberStore,collectChamberCaptures,chamberPart} from './chamber-model.js';
import {validateCounterlineRecording} from './counterline-recording.js';
import {createScoreComposition,assertScoreSourceCompatibility} from './counterline-score-model.js';
import {interpretationFor,validateAcousticStore,LISTENING_KEY} from './acoustic-studio.js';
export const COLLECTION_KEY='rail-golf:phrase-collection:v1';
export const COLLECTION_STUDIO_KEY='rail-golf:collection-studio:v1';
export const COLLECTION_LIMITS=Object.freeze({phrases:64,bytes:3600000,pins:12,backupBytes:8000000});
const canonical=v=>Array.isArray(v)?`[${v.map(canonical).join(',')}]`:v&&typeof v==='object'?`{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`:JSON.stringify(v);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k;
export const emptyCollection=()=>({format:'rail-golf-phrase-collection',version:1,phrases:[],pins:[]});
export function collectionSize(value){const raw=JSON.stringify(value);return {utf8:new TextEncoder().encode(raw).length,utf16:raw.length*2};}
export function mergeCollectionPhrases(current,incoming){
 if(!Array.isArray(current)||!Array.isArray(incoming)||current.length>64||incoming.length>64)throw Error('Collection supports up to 64 phrases. Nothing was removed.');
 const sources=new Map(),physical=new Map(),result=[];
 for(const input of [...current,...incoming]){const p=validateChamberPhrase(input),line=canonical(p.line),source=canonical({line:p.line,acoustics:p.acoustics});
  if(physical.has(p.line.id)&&physical.get(p.line.id)!==line)throw Error('Conflicting physical history under the same identifier. Original preserved.');
  if(sources.has(p.id)&&sources.get(p.id)!==source)throw Error('Conflicting phrase identity. Original preserved.');
  physical.set(p.line.id,line);if(!sources.has(p.id)){sources.set(p.id,source);result.push(p);}
 }
 if(result.length>64)throw Error('All 64 collection places are occupied. Export or explicitly remove a phrase; nothing was evicted.');
 return result;
}
export function validateCollection(input){
 if(!exact(input,'format,phrases,pins,version')||input.format!=='rail-golf-phrase-collection'||input.version!==1||!Array.isArray(input.pins)||input.pins.length>12||new Set(input.pins).size!==input.pins.length)throw Error('Expected phrase collection v1, with at most 12 unique pins.');
 if(collectionSize(input).utf8>COLLECTION_LIMITS.bytes)throw Error('Collection exceeds 3.6 MB. Export or explicitly remove material; nothing was evicted.');
 const phrases=mergeCollectionPhrases([],input.phrases);if(phrases.length!==input.phrases.length)throw Error('Duplicate phrase entries in collection.');
 if(input.pins.some(id=>!phrases.some(p=>p.id===id)))throw Error('A pin refers to a missing phrase.');
 return {...emptyCollection(),phrases,pins:[...input.pins]};
}
export function loadCollection(storage){let raw=null;try{if(!storage)throw Error('Browser storage unavailable.');raw=storage.getItem(COLLECTION_KEY);if(raw!==null&&new TextEncoder().encode(raw).length>COLLECTION_LIMITS.bytes)throw Error('Oversized collection.');return {value:raw===null?emptyCollection():validateCollection(JSON.parse(raw)),raw,writable:true,warning:''};}catch(e){return {value:emptyCollection(),raw,writable:false,warning:`Collection unreadable; original bytes preserved. ${e.message}`};}}
export function saveCollection(storage,input,expectedRaw){
 requireWriter();const value=validateCollection(input),raw=JSON.stringify(value);if(!storage)throw Error('Browser storage unavailable. Export before leaving.');
 if(storage.getItem(COLLECTION_KEY)!==expectedRaw)throw Error('Another tab changed the collection. Export your page copy before reloading.');
 if(expectedRaw!==null)validateCollection(JSON.parse(expectedRaw));
 try{storage.setItem(COLLECTION_KEY,raw);}catch{throw Error('Collection was not saved (storage full or unavailable). Existing saved phrases are intact. Export before leaving.');}return raw;
}
export function addCollectionCapture(value,input){const r=validateCounterlineRecording(input);if(r.line.terminal.reason==='interrupted')throw Error('Finish the shot before collecting.');const phrase=createChamberPhrase(r.line,r.acoustics);return {value:validateCollection({...value,phrases:mergeCollectionPhrases(value.phrases,[phrase])}),phrase};}
export function recoverHistoricalCollection(storage,current){
 const old=loadChamberStore(storage),keeps=collectChamberCaptures(storage),warnings=[old.warning,...keeps.warnings].filter(Boolean);
 const phrases=mergeCollectionPhrases(current.phrases,mergeCollectionPhrases(old.store.phrases,keeps.phrases));
 return {value:validateCollection({...current,phrases}),warnings};
}
// Studio adapter uses the existing view shape, never its old 24-phrase validator.
export function collectionLibrary(input){const phrases=mergeCollectionPhrases([],input.phrases);validateCollection({...emptyCollection(),phrases});return {...emptyChamberStore(),phrases};}
export function loadCollectionLibrary(storage){const loaded=loadCollection(storage);return {...loaded,store:collectionLibrary(loaded.value)};}
export function saveCollectionLibrary(storage,input,expectedRaw){const old=loadCollection(storage);if(!old.writable)throw Error(old.warning);return saveCollection(storage,{...old.value,phrases:input.phrases,pins:old.value.pins.filter(id=>input.phrases.some(p=>p.id===id))},expectedRaw);}
// Fork on first write: the historical acoustic workspace is never overwritten.
export function collectionStudioStorage(storage){if(!storage)return null;return {getItem:key=>key===LISTENING_KEY?(storage.getItem(COLLECTION_STUDIO_KEY)??storage.getItem(LISTENING_KEY)):storage.getItem(key),setItem:(key,value)=>{requireWriter();storage.setItem(key===LISTENING_KEY?COLLECTION_STUDIO_KEY:key,value);}};}
export function collectionWorkspace(studio,collection){const result={format:'rail-golf-collection-workspace',version:1,studio:validateAcousticStore(studio),collection:validateCollection(collection)};assertCollectionSourceCompatibility(result.studio.score,result.collection.phrases);if(collectionSize(result).utf8>COLLECTION_LIMITS.backupBytes)throw Error('Workspace exceeds 8 MB. Export collection and studio separately.');return result;}
export function validateCollectionWorkspace(input){if(!exact(input,'collection,format,studio,version')||input.format!=='rail-golf-collection-workspace'||input.version!==1)throw Error('Expected collection workspace v1.');return collectionWorkspace(input.studio,input.collection);}
export function phraseInterpretation(input,voiceId='original-v1'){
 const phrase=validateChamberPhrase(input),score=createScoreComposition({name:phrase.name,sources:[phrase],parts:[chamberPart('solo','Phrase audition')],clips:[{id:'solo-clip',sourceId:phrase.id,partId:'solo',start:0,repeats:1,interval:phrase.line.terminal.elapsed,anchor:'launch',tuningId:null,rate:1}]});
 return interpretationFor(score,[{partId:'solo',voiceId}]);
}
// Hold one origin-wide editor lease for the page lifetime. All candidate writers
// share it, so the synchronous localStorage compare/write cannot race another tab.
let writer=false;
export function beginCollectionSession(onStatus,locks=globalThis.navigator?.locks){
 let cancelled=false,release=null;
 if(!locks){onStatus('This browser has no safe cross-tab write lock. Collection edits are in memory only; export before leaving.');return ()=>{};}
 locks.request('rail-golf:collection-editor:v1',{ifAvailable:true},async lock=>{
  if(cancelled)return;
  if(!lock){onStatus('Another collection tab is editing. This page is read-only; close it and reload here to save.');return;}
  writer=true;onStatus('Collection storage ready.');
  try{await new Promise(resolve=>{release=resolve;if(cancelled)resolve();});}finally{writer=false;}
 }).catch(()=>onStatus('Could not acquire the collection write lock. Export page changes before leaving.'));
 return ()=>{cancelled=true;release?.();};
}
function requireWriter(){if(typeof window!=='undefined'&&!writer)throw Error('This page does not hold the collection write lock. Changes are in memory only; export before leaving.');}

export function assertCollectionSourceCompatibility(score,phrases){mergeCollectionPhrases([],phrases);for(let i=0;i<phrases.length;i+=24)assertScoreSourceCompatibility(score,phrases.slice(i,i+24));if(!phrases.length)assertScoreSourceCompatibility(score,[]);return true;}
