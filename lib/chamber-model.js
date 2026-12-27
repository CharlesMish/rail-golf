// Additive recorded composition data. This module never creates a scene or fires
// a shot; physical records and captured acoustics remain independent of a mix.
import {newWorldcraftId,WORLDCRAFT_STORAGE_PREFIX} from './worldcraft-model.js';
import {validateCounterlinePhysicalLine,validateCounterlineAcoustics,validateCounterlineRecording,importCounterlineCaptures,counterlineRecordingLabel,COUNTERLINE_RECORDINGS_KEY} from './counterline-recording.js';
import {validateCounterlinePair,COUNTERLINE_PAIR_KEY,COUNTERLINE_SHELF_PREFIX} from './counterline.js';
import {validateCounterlineEnsemble,ENSEMBLE_KEY} from './counterline-ensemble.js';
import {validateLoopPlan,LOOP_STORAGE_KEY} from './playability-loops.js';
export const CHAMBER_KEY='rail-golf:chamber-studio:library-v1';
export const CHAMBER_LIMITS=Object.freeze({phrases:24,compositions:8,parts:4,sources:24,clips:64,instances:128,repeats:16,duration:120,bytes:3600000,transpose:12,gain:.45});
const clone=structuredClone;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys;
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const text=(v,label)=>{if(typeof v!=='string'||!v.trim()||v.length>80||/[\u0000-\u001f\u007f]/u.test(v))throw Error(`${label} needs 1–80 readable characters.`);return v;};
const id=(v,label)=>{if(typeof v!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/u.test(v))throw Error(`${label} needs a bounded identifier.`);return v;};
const bounded=(v,max,label)=>{const raw=JSON.stringify(v);if(typeof raw!=='string'||new TextEncoder().encode(raw).length>max)throw Error(`${label} exceeds its bounded storage size.`);return raw;};
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const canonical=v=>Array.isArray(v)?`[${v.map(canonical).join(',')}]`:v&&typeof v==='object'?`{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`:JSON.stringify(v);
const sourceBytes=v=>canonical({line:v.line,acoustics:v.acoustics});
// Identity aid, not authenticity proof. Conflicts also compare full source data.
const fingerprint=bytes=>{let a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<bytes.length;i++){const c=bytes.charCodeAt(i);a=Math.imul(a^c,0x01000193);b=Math.imul(b^c,0x85ebca6b);b^=b>>>13;}return `${(a>>>0).toString(16).padStart(8,'0')}${(b>>>0).toString(16).padStart(8,'0')}`;};
function sourceConflicts(phrases){const ids=new Map(),physical=new Map();for(const phrase of phrases){const data=sourceBytes(phrase),line=canonical(phrase.line);if(ids.has(phrase.id)&&ids.get(phrase.id)!==data)throw Error('A phrase identifier has conflicting source data.');if(physical.has(phrase.line.id)&&physical.get(phrase.line.id)!==line)throw Error('A physical source identifier has conflicting recorded history.');ids.set(phrase.id,data);physical.set(phrase.line.id,line);}}
export function createChamberPhrase(lineInput,acousticsInput=null,name){
 if(['rail-golf-journey-take','rail-golf-yard-recording','rail-golf-journey-arrangement'].includes(lineInput?.format))
  throw Error('This is a Journey. Use Import file in Journeys, or open Six Lines for up to six Exchange Yard shots. Keep the complete file.');
 if(lineInput?.format==='rail-golf-six-lines')throw Error('Open this arrangement in Six Lines.');
 bounded({line:lineInput,acoustics:acousticsInput},300000,'Physical phrase');
 const line=validateCounterlinePhysicalLine(lineInput),acoustics=acousticsInput===null?null:validateCounterlineAcoustics(acousticsInput,line);
 return {id:`phrase-${fingerprint(sourceBytes({line,acoustics}))}`,name:text(name??line.worldSnapshot.world.name,'Phrase name'),line:freeze(line),acoustics:freeze(acoustics)};
}
export function validateChamberPhrase(input){
 if(!exact(input,'acoustics,id,line,name'))throw Error('A phrase needs its name, source identifier, complete physical recording and acoustic provenance.');
 const result=createChamberPhrase(input.line,input.acoustics,input.name);if(input.id!==result.id)throw Error('Phrase identity does not match its immutable physical and acoustic source.');return result;
}
export function chamberPart(partId,name='Part'){return {id:id(partId,'Part'),name:text(name,'Part name'),gain:.25,muted:false,pan:0,transpose:0};}
export function validateChamberPart(input){if(!exact(input,'gain,id,muted,name,pan,transpose')||!finite(input.gain,0,CHAMBER_LIMITS.gain)||typeof input.muted!=='boolean'||!finite(input.pan,-1,1)||!Number.isInteger(input.transpose)||!finite(input.transpose,-CHAMBER_LIMITS.transpose,CHAMBER_LIMITS.transpose))throw Error('A part needs bounded gain (0–45%), mute, pan (−1…1) and integer transpose (−12…12).');return {...input,id:id(input.id,'Part'),name:text(input.name,'Part name')};}
function unique(values,label){if(new Set(values).size!==values.length)throw Error(`Duplicate ${label} identifiers are not supported.`);}
function decodeComposition(input){
 bounded(input,CHAMBER_LIMITS.bytes,'Composition');
 if(!exact(input,'clips,format,id,name,parts,sources,version')||input.format!=='rail-golf-chamber-composition'||input.version!==1)throw Error('Unsupported Chamber composition version.');
 if(!Array.isArray(input.sources)||input.sources.length>CHAMBER_LIMITS.sources||!Array.isArray(input.parts)||input.parts.length<1||input.parts.length>CHAMBER_LIMITS.parts||!Array.isArray(input.clips)||input.clips.length>CHAMBER_LIMITS.clips)throw Error('A composition supports 24 sources, 1–4 parts and at most 64 clips.');
 // Cheap placement bounds precede validation/copying of physical histories.
 let expanded=0;for(const clip of input.clips){if(!exact(clip,'id,interval,partId,repeats,sourceId,start')||!finite(clip.start,0,CHAMBER_LIMITS.duration)||!finite(clip.interval,0,CHAMBER_LIMITS.duration)||!Number.isInteger(clip.repeats)||clip.repeats<1||clip.repeats>CHAMBER_LIMITS.repeats)throw Error('Clips need finite seconds and 1–16 repetitions.');expanded+=clip.repeats;id(clip.id,'Clip');id(clip.sourceId,'Source');id(clip.partId,'Part');}
 if(expanded>CHAMBER_LIMITS.instances)throw Error('A composition supports at most 128 expanded performances.');
 const sources=input.sources.map(validateChamberPhrase),parts=input.parts.map(validateChamberPart),clips=clone(input.clips);unique(sources.map(s=>s.id),'source');unique(parts.map(p=>p.id),'part');unique(clips.map(c=>c.id),'clip');sourceConflicts(sources);
 return {format:'rail-golf-chamber-composition',version:1,id:id(input.id,'Composition'),name:text(input.name,'Composition name'),sources,parts,clips};
}
export function compileChamberComposition(input){
 const composition=decodeComposition(input),sources=new Map(composition.sources.map(s=>[s.id,s])),parts=new Map(composition.parts.map(p=>[p.id,p])),instances=[];
 for(const clip of composition.clips){const source=sources.get(clip.sourceId),part=parts.get(clip.partId);if(!source||!part)throw Error('A clip references a missing physical source or part.');for(let repeat=0;repeat<clip.repeats;repeat++){const start=clip.start+repeat*clip.interval,end=start+source.line.terminal.elapsed;if(!Number.isFinite(end)||end>CHAMBER_LIMITS.duration+1e-9)throw Error('The complete physical timeline must fit within 120 seconds.');instances.push({id:`${clip.id}:${repeat}`,clipId:clip.id,repeat,part,source,start,end});}}
 instances.sort((a,b)=>a.start-b.start||a.part.id.localeCompare(b.part.id)||a.clipId.localeCompare(b.clipId)||a.repeat-b.repeat);
 const previous=new Map();for(const instance of instances){const end=previous.get(instance.part.id);if(end!==undefined&&instance.start<end-1e-9)throw Error(`Part “${instance.part.name}” has overlapping physical flights. Move its entrance after the previous flight or use another part; audio tails may overlap.`);previous.set(instance.part.id,instance.end);}
 return {composition,instances,duration:Math.max(0,...instances.map(i=>i.end))};
}
export function validateChamberComposition(input){return compileChamberComposition(input).composition;}
export function createChamberComposition({id:compositionId=newWorldcraftId('chamber'),name='Untitled chamber',sources=[],parts=Array.from({length:4},(_,i)=>chamberPart(`part-${i+1}`,`Part ${i+1}`)),clips=[]}={}){return validateChamberComposition({format:'rail-golf-chamber-composition',version:1,id:compositionId,name,sources,parts,clips});}
export function chamberPhraseSummary(input){const phrase=validateChamberPhrase(input),impacts=phrase.line.performance?.impacts??[];return {notes:impacts.map(i=>i.note),times:impacts.map(i=>i.time),duration:phrase.line.terminal.elapsed,impacts:impacts.length,instrument:phrase.line.worldSnapshot.world.name,build:phrase.line.worldSnapshot.build,acoustics:counterlineRecordingLabel(phrase.acoustics)};}
export function mergeChamberPhrases(current,incoming){if(!Array.isArray(current)||!Array.isArray(incoming)||current.length>CHAMBER_LIMITS.phrases||incoming.length>CHAMBER_LIMITS.phrases)throw Error('The phrase library supports at most 24 named recordings.');const phrases=[...current,...incoming].map(validateChamberPhrase);sourceConflicts(phrases);const result=[...new Map(phrases.map(p=>[p.id,p])).keys()].map(key=>phrases.find(p=>p.id===key));if(result.length>CHAMBER_LIMITS.phrases)throw Error('All 24 phrase slots are occupied. Export or remove a library phrase first; saved compositions keep their own source copies.');return result;}
function importedArrangement(lines,acoustics,settings,name,placements=null){const sources=[],parts=[],clips=[];lines.forEach((line,i)=>{if(!line)return;const source=createChamberPhrase(line,acoustics[i]??null),part={...chamberPart(`part-${i+1}`,`Part ${i+1}`),...settings[i]};if(!sources.some(s=>s.id===source.id))sources.push(source);parts.push(part);clips.push({id:`clip-${i+1}`,sourceId:source.id,partId:part.id,start:0,repeats:1,interval:0,...placements?.[i]});});const composition=createChamberComposition({name,sources,parts,clips});return {phrases:sources,composition,compositions:[],warnings:[]};}
export function importChamber(input){
 bounded(input,CHAMBER_LIMITS.bytes,'Import');
 if(input?.format==='rail-golf-chamber-composition'){const composition=validateChamberComposition(input);return {phrases:composition.sources,composition,compositions:[],warnings:[]};}
 if(input?.format==='rail-golf-chamber-library'){const store=validateChamberStore(input);return {phrases:store.phrases,composition:store.draft,compositions:store.compositions,warnings:[]};}
 if(input?.format==='rail-golf-chamber-phrase'){if(!exact(input,'format,phrase,version')||input.version!==1)throw Error('Unsupported Chamber phrase export.');return {phrases:[validateChamberPhrase(input.phrase)],composition:null,compositions:[],warnings:[]};}
 if(input?.format==='rail-golf-counterline-ensemble'){const v=validateCounterlineEnsemble(input);return importedArrangement(v.sources,v.acoustics,v.settings.layers,'Imported ensemble');}
 if(input?.format==='rail-golf-counterline-pair'){const v=validateCounterlinePair(input);return importedArrangement(v.sources,v.version===2?v.acoustics:[null,null],v.sources.map((_,i)=>({gain:v.settings.gain,muted:i===0?v.settings.companionMuted:v.settings.liveMuted})),'Imported Counterline pair');}
 if(input?.format==='rail-golf-recorded-contact-pair'){
  const v=validateLoopPlan(input),placements=v.sources.map((_,i)=>({start:i===1&&v.offsetB?v.period/2:0,repeats:v.cycles,interval:v.period}));
  const end=Math.max(...v.sources.map((line,i)=>placements[i].start+(v.cycles-1)*v.period+line.terminal.elapsed));
  if(end>CHAMBER_LIMITS.duration+1e-9)return {phrases:mergeChamberPhrases([],v.sources.map(line=>createChamberPhrase(line))),composition:null,compositions:[],warnings:['The original Contact Loops arrangement extends beyond the 120-second Studio timeline. Its physical phrases were imported unchanged; the longer arrangement was not shortened or imported.']};
  return importedArrangement(v.sources,[null,null],[{gain:.45},{gain:.45}],'Imported Contact Loops',placements);
 }
 if(input?.format==='rail-golf-counterline-recording'||input?.format==='rail-golf-counterline-recordings'){const v=importCounterlineCaptures(input),recorded=new Set(v.recordings.map(r=>r.line.id)),phrases=[...v.recordings.map(r=>createChamberPhrase(r.line,r.acoustics)),...v.lines.filter(l=>!recorded.has(l.id)).map(l=>createChamberPhrase(l))];return {phrases:mergeChamberPhrases([],phrases),composition:null,compositions:[],warnings:[]};}
 if(input?.format==='rail-golf-worldcraft-local-export'){if(!exact(input,'format,lines,version,worlds')||input.version!==1||!Array.isArray(input.lines)||input.lines.length>4||!Array.isArray(input.worlds)||input.worlds.length>4)throw Error('Unsupported historical Worldcraft memory export.');const phrases=input.lines.map(l=>createChamberPhrase(l));return {phrases:mergeChamberPhrases([],phrases),composition:null,compositions:[],warnings:[]};}
 if(exact(input,'acoustics,id,line,name'))return {phrases:[validateChamberPhrase(input)],composition:null,compositions:[],warnings:[]};
 return {phrases:[createChamberPhrase(input)],composition:null,compositions:[],warnings:[]};
}
export function emptyChamberStore(){return {format:'rail-golf-chamber-library',version:1,phrases:[],compositions:[],draft:null};}
export function validateChamberStore(input){
 bounded(input,CHAMBER_LIMITS.bytes,'Chamber library');if(!exact(input,'compositions,draft,format,phrases,version')||input.format!=='rail-golf-chamber-library'||input.version!==1||!Array.isArray(input.phrases)||input.phrases.length>CHAMBER_LIMITS.phrases||!Array.isArray(input.compositions)||input.compositions.length>CHAMBER_LIMITS.compositions)throw Error('The Chamber library supports 24 phrases and eight saved compositions plus one draft.');
 const phrases=input.phrases.map(validateChamberPhrase),compositions=input.compositions.map(validateChamberComposition),draft=input.draft===null?null:validateChamberComposition(input.draft);unique(phrases.map(p=>p.id),'phrase');unique(compositions.map(c=>c.id),'composition');sourceConflicts([...phrases,...compositions.flatMap(c=>c.sources),...(draft?.sources??[])]);return {format:'rail-golf-chamber-library',version:1,phrases,compositions,draft};
}
export function loadChamberStore(storage){
 let raw=null;if(!storage)return {store:emptyChamberStore(),raw,writable:false,warning:'Browser storage is unavailable. Export before leaving.'};
 try{raw=storage.getItem(CHAMBER_KEY);if(raw===null)return {store:emptyChamberStore(),raw,writable:true,warning:''};if(typeof raw!=='string'||new TextEncoder().encode(raw).length>CHAMBER_LIMITS.bytes)throw Error('Oversized library');return {store:validateChamberStore(JSON.parse(raw)),raw,writable:true,warning:''};}
 catch(error){return {store:emptyChamberStore(),raw,writable:false,warning:`Chamber memory could not be read. Original bytes are preserved; export your work before leaving. ${String(error.message??error)}`};}
}
export function saveChamberStore(storage,input,expectedRaw){
 if(!storage)throw Error('Chamber memory is unavailable. Export before leaving.');const valid=validateChamberStore(input),raw=bounded(valid,CHAMBER_LIMITS.bytes,'Chamber library');
 if(storage.getItem(CHAMBER_KEY)!==expectedRaw)throw Error('Another tab changed Chamber memory. Export your work before reloading.');
 // A corrupt existing collection is never replaced merely because its bytes match.
 if(expectedRaw!==null){if(typeof expectedRaw!=='string'||new TextEncoder().encode(expectedRaw).length>CHAMBER_LIMITS.bytes)throw Error('Existing Chamber memory cannot be overwritten.');try{validateChamberStore(JSON.parse(expectedRaw));}catch{throw Error('Existing Chamber memory is unreadable and cannot be overwritten. Export your work.');}}
 try{storage.setItem(CHAMBER_KEY,raw);}catch(error){throw Error(`Chamber was not saved. Existing memory is preserved; export before leaving. ${String(error.message??error)}`);}return raw;
}
export function collectChamberCaptures(storage){
 const warnings=[],phrases=[];if(!storage)return {phrases,warnings:['Browser storage is unavailable. Import a recording or ensemble export.']};
 const read=(key,consume)=>{try{const raw=storage.getItem(key);if(raw===null)return;if(typeof raw!=='string'||new TextEncoder().encode(raw).length>CHAMBER_LIMITS.bytes)throw Error('Oversized historical collection');consume(JSON.parse(raw));}catch(error){warnings.push(`Skipped unreadable ${key}; original bytes untouched. ${String(error.message??error)}`);}};
 const captured=new Map();
 read(COUNTERLINE_RECORDINGS_KEY,values=>{if(!Array.isArray(values)||values.length>4)throw Error('Expected four captured slots');const records=values.map(validateCounterlineRecording);for(const r of records){const p=createChamberPhrase(r.line,r.acoustics);captured.set(canonical(r.line),p);phrases.push(p);}});
 for(const prefix of ['',COUNTERLINE_SHELF_PREFIX])read(prefix+WORLDCRAFT_STORAGE_PREFIX+'lines',value=>{if(!exact(value,'entries,version')||value.version!==1||!Array.isArray(value.entries)||value.entries.length>4)throw Error('Expected four physical Keep slots');const local=value.entries.map(l=>{const line=validateCounterlinePhysicalLine(l);return captured.get(canonical(line))??createChamberPhrase(line);});phrases.push(...local);});
 read(COUNTERLINE_PAIR_KEY,value=>phrases.push(...importChamber(value).phrases));
 read(ENSEMBLE_KEY,values=>{if(!Array.isArray(values)||values.length>4)throw Error('Expected four ensembles');const local=values.flatMap(v=>importChamber(v).phrases);phrases.push(...local);});
 read(LOOP_STORAGE_KEY,value=>phrases.push(...importChamber(value).phrases));
 // Collection may span several old shelves. Explicit overflow is safer than
 // arbitrarily keeping the first 24 and silently losing the rest.
 try{sourceConflicts(phrases);const unique=[...new Map(phrases.map(p=>[p.id,p])).values()];if(unique.length>CHAMBER_LIMITS.phrases)throw Error('More than 24 distinct historical phrases were found. Import selected exports individually.');return {phrases:unique,warnings};}catch(error){return {phrases:[],warnings:[...warnings,String(error.message??error)]};}
}
