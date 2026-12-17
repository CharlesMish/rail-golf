// Additive workspace: existing Score and physical Phrase schemas are embedded unchanged.
import {validateScoreStore,emptyScoreStore,validateScoreWorkspace} from './counterline-score-model.js';
import {acousticInterpretation,validateAcoustic,ACOUSTIC_VOICES} from './acoustic-foundry.js';
export const LISTENING_KEY='rail-golf:acoustic-studio:v1';
export const LISTENING_BYTES=4000000;
export function assignmentsFor(score,previous=[]){return score.parts.map(p=>({partId:p.id,voiceId:previous.find(a=>a.partId===p.id)?.voiceId??'original-v1'}));}
export function interpretationFor(score,assignments=[],original=false){return validateAcoustic({...acousticInterpretation(score),assignments:assignmentsFor(score,original?[]:assignments)});}
export function emptyAcousticStore(){return {format:'rail-golf-acoustic-studio',version:1,score:emptyScoreStore(),draftVoices:[],savedVoices:[]};}
export function validateAcousticStore(input){
 if(!input||Object.keys(input).sort().join(',')!=='draftVoices,format,savedVoices,score,version'||input.format!=='rail-golf-acoustic-studio'||input.version!==1)throw Error('Expected acoustic studio v1.');
 if(new TextEncoder().encode(JSON.stringify(input)).length>LISTENING_BYTES)throw Error('Acoustic workspace exceeds 4 MB.');
 const score=validateScoreStore(input.score);
 const check=(composition,voices)=>{if(!Array.isArray(voices))throw Error('Missing voice assignments.');if(!composition){if(voices.length)throw Error('No draft for voice assignments.');return [];}return validateAcoustic({format:'rail-golf-acoustic-interpretation',version:1,score:composition,assignments:voices}).assignments;};
 const draftVoices=check(score.draft,input.draftVoices);
 if(!Array.isArray(input.savedVoices)||input.savedVoices.length!==score.compositions.length)throw Error('Saved voice snapshots must match compositions.');
 const seen=new Set(),savedVoices=input.savedVoices.map(v=>{if(!v||Object.keys(v).sort().join(',')!=='assignments,id'||seen.has(v.id))throw Error('Invalid saved voice snapshot.');seen.add(v.id);const c=score.compositions.find(c=>c.id===v.id);if(!c)throw Error('Unknown saved composition.');return {id:v.id,assignments:check(c,v.assignments)};});
 return {format:input.format,version:1,score,draftVoices,savedVoices};
}
export function voiceStoreUpdate(current,nextScore,draftVoices,saveId=null){
 const score=validateScoreStore(nextScore);
 return validateAcousticStore({format:'rail-golf-acoustic-studio',version:1,score,draftVoices:score.draft?assignmentsFor(score.draft,draftVoices):[],savedVoices:score.compositions.map(c=>({id:c.id,assignments:assignmentsFor(c,c.id===saveId?draftVoices:current.savedVoices.find(v=>v.id===c.id)?.assignments)}))});
}
export function loadAcousticStore(storage){let raw=null;try{raw=storage?.getItem(LISTENING_KEY)??null;return {store:raw?validateAcousticStore(JSON.parse(raw)):emptyAcousticStore(),raw,writable:true,warning:''};}catch{return {store:emptyAcousticStore(),raw,writable:false,warning:'Unreadable acoustic studio storage is preserved. Export changes before leaving.'};}}
export function saveAcousticStore(storage,input,expectedRaw){const value=validateAcousticStore(input);if(!storage)throw Error('Local storage unavailable.');if(storage.getItem(LISTENING_KEY)!==expectedRaw)throw Error('Another tab changed the acoustic studio. Export before reloading.');const raw=JSON.stringify(value);storage.setItem(LISTENING_KEY,raw);return raw;}
export function acousticWorkspace(store,phrases){const value=validateAcousticStore(store);const workspace=validateScoreWorkspace({format:'rail-golf-counterline-score-workspace',version:1,score:value.score,phrases});const result={format:'rail-golf-acoustic-workspace',version:1,studio:value,phrases:workspace.phrases};if(new TextEncoder().encode(JSON.stringify(result)).length>LISTENING_BYTES)throw Error('Workspace exceeds 4 MB; export compositions separately.');return result;}
export function validateAcousticWorkspace(input){if(!input||Object.keys(input).sort().join(',')!=='format,phrases,studio,version'||input.format!=='rail-golf-acoustic-workspace'||input.version!==1)throw Error('Expected acoustic workspace v1.');return acousticWorkspace(input.studio,input.phrases);}
export function validVoice(id){return ACOUSTIC_VOICES.some(v=>v.id===id);}
