// A silent, one-use handoff to the existing single-projectile player. This
// module never advances physics or starts audio, and never writes legacy keys.
import {createChamberPhrase,validateChamberPhrase,loadChamberStore,saveChamberStore,mergeChamberPhrases} from './chamber-model.js';
import {validateCounterlineRecording} from './counterline-recording.js';

export const CHAMBER_RESTORE_KEY='rail-golf:chamber:restore-v1';
const MAX_RESTORE_BYTES=300000;

export function queueChamberRestore(storage,input){
 if(!storage)throw Error('Session storage is unavailable. Export the phrase and import its recording in the instrument player.');
 const phrase=validateChamberPhrase(input);
 const raw=JSON.stringify({format:'rail-golf-chamber-restore',version:1,phrase});
 if(raw.length>MAX_RESTORE_BYTES)throw Error('The physical restoration request exceeds its supported size.');
 storage.setItem(CHAMBER_RESTORE_KEY,raw);
}

export function readChamberRestore(storage){
 let raw=null;
 try{
  raw=storage?.getItem(CHAMBER_RESTORE_KEY)??null;
  if(raw===null)return {phrase:null,raw:null,warning:''};
  if(raw.length>MAX_RESTORE_BYTES)throw Error('Oversized restoration request');
  const input=JSON.parse(raw);
  if(!input||input.format!=='rail-golf-chamber-restore'||input.version!==1||Object.keys(input).sort().join(',')!=='format,phrase,version')throw Error('Unsupported restoration request');
  return {phrase:validateChamberPhrase(input.phrase),raw,warning:''};
 }catch{return {phrase:null,raw,warning:'The Chamber restoration request could not be read. Its bytes are preserved; choose Restore again in the Studio.'};}
}

export function acknowledgeChamberRestore(storage,expectedRaw){
 if(!storage||expectedRaw===null||storage.getItem(CHAMBER_RESTORE_KEY)!==expectedRaw)return false;
 storage.removeItem(CHAMBER_RESTORE_KEY);
 return true;
}

export function saveChamberCapture(storage,input){
 const recording=validateCounterlineRecording(input);
 if(recording.line.terminal.reason==='interrupted')throw Error('Finish a physical shot before collecting its phrase.');
 const phrase=createChamberPhrase(recording.line,recording.acoustics);
 const loaded=loadChamberStore(storage);
 if(!loaded.writable)throw Error(loaded.warning);
 const added=!loaded.store.phrases.some(value=>value.id===phrase.id);
 const phrases=mergeChamberPhrases(loaded.store.phrases,[phrase]);
 saveChamberStore(storage,{...loaded.store,phrases},loaded.raw);
 return {phrase,count:phrases.length,added};
}
