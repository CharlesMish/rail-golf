// Musical Intent's opt-in handoff. Physical phrases remain in the established
// Chamber library; these small keys hold only a silent setup request and a
// reference to the most recently collected phrase. Nothing starts playback.
import {createChamberPhrase,validateChamberPhrase,loadChamberStore,saveChamberStore,mergeChamberPhrases} from './chamber-model.js';
import {validateCounterlineRecording} from './counterline-recording.js';

export const INTENT_RESTORE_KEY='rail-golf:musical-intent:restore-v1';
export const INTENT_COLLECTION_KEY='rail-golf:musical-intent:latest-collection-v1';
const MAX_RESTORE_BYTES=300000;
const restoreFormat='rail-golf-musical-intent-restore';
const receiptFormat='rail-golf-musical-intent-collection';
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===keys;

export function queueIntentRestore(storage,input){
 if(!storage)throw Error('Session storage is unavailable. Export the phrase and import its recording in the instrument player.');
 const phrase=validateChamberPhrase(input),raw=JSON.stringify({format:restoreFormat,version:1,phrase});
 if(new TextEncoder().encode(raw).length>MAX_RESTORE_BYTES)throw Error('The physical restoration request exceeds its supported size.');
 storage.setItem(INTENT_RESTORE_KEY,raw);
}

export function readIntentRestore(storage){
 let raw=null;
 try{
  raw=storage?.getItem(INTENT_RESTORE_KEY)??null;
  if(raw===null)return {phrase:null,raw:null,warning:''};
  if(new TextEncoder().encode(raw).length>MAX_RESTORE_BYTES)throw Error('Oversized restoration request');
  const input=JSON.parse(raw);
  if(!exact(input,'format,phrase,version')||input.format!==restoreFormat||input.version!==1)throw Error('Unsupported restoration request');
  return {phrase:validateChamberPhrase(input.phrase),raw,warning:''};
 }catch{return {phrase:null,raw,warning:'The Musical Intent restoration request could not be read. Its bytes are preserved; choose Restore again in the Phrase Library.'};}
}

export function acknowledgeIntentRestore(storage,expectedRaw){
 if(!storage||expectedRaw===null||storage.getItem(INTENT_RESTORE_KEY)!==expectedRaw)return false;
 storage.removeItem(INTENT_RESTORE_KEY);return true;
}

export function readLatestIntentCollection(storage){
 const loaded=loadChamberStore(storage),count=loaded.store.phrases.length;
 if(!loaded.writable)return {phrase:null,count,warning:loaded.warning};
 try{
  const raw=storage?.getItem(INTENT_COLLECTION_KEY)??null;
  if(raw===null)return {phrase:null,count,warning:''};
  if(new TextEncoder().encode(raw).length>512)throw Error('Oversized collection receipt');
  const input=JSON.parse(raw);
  if(!exact(input,'format,phraseId,version')||input.format!==receiptFormat||input.version!==1||typeof input.phraseId!=='string'||!/^phrase-[a-f0-9]{16}$/u.test(input.phraseId))throw Error('Unsupported collection receipt');
  // A receipt never recreates a removed phrase or trusts a copied source/name.
  return {phrase:loaded.store.phrases.find(phrase=>phrase.id===input.phraseId)??null,count,warning:''};
 }catch{return {phrase:null,count,warning:'The latest-phrase marker could not be read. The Phrase Library is intact; its original marker bytes are preserved.'};}
}

export function saveIntentCapture(storage,input){
 const recording=validateCounterlineRecording(input);
 if(recording.line.terminal.reason==='interrupted')throw Error('Finish a physical shot before collecting its phrase.');
 const candidate=createChamberPhrase(recording.line,recording.acoustics),loaded=loadChamberStore(storage);
 if(!loaded.writable)throw Error(loaded.warning);
 const added=!loaded.store.phrases.some(phrase=>phrase.id===candidate.id),phrases=mergeChamberPhrases(loaded.store.phrases,[candidate]);
 saveChamberStore(storage,{...loaded.store,phrases},loaded.raw);
 const phrase=phrases.find(value=>value.id===candidate.id);
 let warning='';
 try{storage.setItem(INTENT_COLLECTION_KEY,JSON.stringify({format:receiptFormat,version:1,phraseId:phrase.id}));}
 catch{warning='The phrase was saved, but the recent-phrase marker could not be saved. It is still in your Phrase Library.';}
 return {phrase,count:phrases.length,added,warning};
}
