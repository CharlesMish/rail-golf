// Additive musical interpretations. Historical physical sources and acoustic
// sidecars are validated by Chamber and never rewritten into retuned captures.
import {CHAMBER_LIMITS, chamberPart, compileChamberComposition, validateChamberPhrase, validateChamberComposition, importChamber, mergeChamberPhrases} from './chamber-model.js';
import {newWorldcraftId,worldcraftIdentity,WORLDCRAFT_FORMAT} from './worldcraft-model.js';
import {counterlineRecordedImpacts} from './counterline-recording.js';
export const INTENT_KEY='rail-golf:musical-intent:library-v1';
export const INTENT_ANCHOR_GAIN=.02;
export const INTENT_LIMITS=Object.freeze({tunings:24,surfaces:24,midiMin:48,midiMax:72,compositions:8,bytes:3600000});
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys;
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const id=(v,label)=>{if(typeof v!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/u.test(v))throw Error(`${label} needs a bounded identifier.`);return v;};
const name=(v,label)=>{if(typeof v!=='string'||!v.trim()||v.length>80||/[\u0000-\u001f\u007f]/u.test(v))throw Error(`${label} needs 1–80 readable characters.`);return v;};
const bounded=(v,label)=>{const raw=JSON.stringify(v);if(typeof raw!=='string'||new TextEncoder().encode(raw).length>INTENT_LIMITS.bytes)throw Error(`${label} exceeds its 3.6 MB storage bound.`);return raw;};
const unique=(values,label)=>{if(new Set(values).size!==values.length)throw Error(`Duplicate ${label} identifiers are not supported.`);};
const canonical=v=>Array.isArray(v)?`[${v.map(canonical).join(',')}]`:v&&typeof v==='object'?`{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`:JSON.stringify(v);
const pitchMidi=n=>{if(!Number.isInteger(n)||!finite(n,INTENT_LIMITS.midiMin,INTENT_LIMITS.midiMax))throw Error('Surface pitch must be an integer MIDI note from 48 (C3) through 72 (C5).');return n;};
export function intentMidiNote(midi){pitchMidi(midi);return `${['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi%12]}${Math.floor(midi/12)-1}`;}
export function intentMidiHz(midi){return 440*2**((pitchMidi(midi)-69)/12);}
export function validateSurfaceTuning(input,source){
 if(!exact(input,'format,id,name,pitches,version,worldIdentity')||input.format!=='rail-golf-surface-tuning'||input.version!==1||typeof input.worldIdentity!=='string'||input.worldIdentity.length<1||input.worldIdentity.length>32768||!Array.isArray(input.pitches)||input.pitches.length>INTENT_LIMITS.surfaces)throw Error('A surface tuning needs its exact world identity and at most 24 bounded surface pitches.');
 let identity;try{identity=JSON.parse(input.worldIdentity);}catch{throw Error('A tuning needs a serialized physical world identity.');}
 if(!Array.isArray(identity?.objects)||identity.objects.length>INTENT_LIMITS.surfaces)throw Error('A tuning needs a supported physical world identity.');
 const reconstructed={format:WORLDCRAFT_FORMAT,version:1,id:'tuning-identity',name:'Tuning identity',environment:identity.environment,objects:identity.objects,launcher:identity.launcher,rules:identity.rules,...(identity.capacity===undefined?{}:{capacity:identity.capacity}),...(identity.geometry===undefined?{}:{geometry:identity.geometry})};
 if(worldcraftIdentity(reconstructed)!==input.worldIdentity)throw Error('A tuning needs the exact canonical physical world identity.');
 const surfaces=new Set(identity.objects.filter(object=>['metal','timber'].includes(object.voice?.material)).map(object=>object.id));
 const pitches=input.pitches.map(p=>{if(!exact(p,'midi,piece')||!surfaces.has(p.piece))throw Error('A tuning references a missing physical surface.');return {piece:id(p.piece,'Surface'),midi:pitchMidi(p.midi)};});unique(pitches.map(p=>p.piece),'surface pitch');
 if(source&&validateChamberPhrase(source).line.worldSnapshot.worldIdentity!==input.worldIdentity)throw Error('This tuning belongs to a different physical world. The source was not changed.');
 return {format:'rail-golf-surface-tuning',version:1,id:id(input.id,'Tuning'),name:name(input.name,'Tuning name'),worldIdentity:input.worldIdentity,pitches};
}
export function createSurfaceTuning(source,options={}){const phrase=validateChamberPhrase(source);return validateSurfaceTuning({format:'rail-golf-surface-tuning',version:1,id:options.id??newWorldcraftId('tuning'),name:options.name??`${phrase.name.slice(0,65)} tuning`,worldIdentity:phrase.line.worldSnapshot.worldIdentity,pitches:options.pitches??[]},phrase);}
export function intentSourceSurfaces(input){const source=validateChamberPhrase(input),surfaces=new Map();for(const impact of source.line.performance?.impacts??[]){if(!['bank','ramp','plate','block'].includes(impact.role))continue;const surface=surfaces.get(impact.piece)??{piece:impact.piece,note:impact.note,hz:impact.hz,impacts:0,times:[]};surface.impacts++;surface.times.push(impact.time);surfaces.set(impact.piece,surface);}return [...surfaces.values()];}
export function intentPhraseAnchor(input){return anchorFromSource(validateChamberPhrase(input));}
function anchorFromSource(source){
 const impacts=counterlineRecordedImpacts(source.line,source.acoustics),impactIndex=impacts.findIndex(impact=>impact.gain>=INTENT_ANCHOR_GAIN),time=impactIndex<0?null:impacts[impactIndex].time;
 return {time,impactIndex:impactIndex<0?null:impactIndex,threshold:INTENT_ANCHOR_GAIN,earlierQuiet:impacts.filter((impact,i)=>(impactIndex<0||i<impactIndex)&&impact.gain>0).length,qualifying:impacts.filter(impact=>impact.gain>=INTENT_ANCHOR_GAIN).length,description:'First captured impact with interpreted gain ≥ 0.02, before part level or mute. Earlier quiet contacts remain; this criterion is not a guarantee of perceived audibility.'};
}
export function compileIntentComposition(input){
 bounded(input,'Musical intent');
 if(!exact(input,'clips,format,id,name,parts,sources,tunings,version')||input.format!=='rail-golf-musical-intent'||input.version!==1||!Array.isArray(input.tunings)||input.tunings.length>INTENT_LIMITS.tunings||!Array.isArray(input.clips)||input.clips.length>CHAMBER_LIMITS.clips)throw Error('Unsupported musical intent version or bounded collection.');
 const tunings=input.tunings.map(value=>validateSurfaceTuning(value));unique(tunings.map(t=>t.id),'tuning');
 // Validate sources/parts/conflicting history with the unchanged Chamber model,
 // but validate overlap only AFTER converting musical entrances into launches.
 const base=validateChamberComposition({format:'rail-golf-chamber-composition',version:1,id:input.id,name:input.name,sources:input.sources,parts:input.parts,clips:[]});
 const sources=new Map(base.sources.map(s=>[s.id,s])),tuningMap=new Map(tunings.map(t=>[t.id,t]));
 let expanded=0;
 const clips=input.clips.map(clip=>{
  if(!exact(clip,'anchor,id,interval,partId,repeats,sourceId,start,tuningId')||!['launch','impact'].includes(clip.anchor)||!(clip.tuningId===null||typeof clip.tuningId==='string')||!finite(clip.start,0,CHAMBER_LIMITS.duration)||!finite(clip.interval,0,CHAMBER_LIMITS.duration)||!Number.isInteger(clip.repeats)||clip.repeats<1||clip.repeats>CHAMBER_LIMITS.repeats)throw Error('Intent clips need a launch/impact anchor, bounded seconds, 1–16 repetitions and an optional tuning.');
  expanded+=clip.repeats;id(clip.id,'Clip');id(clip.partId,'Part');id(clip.sourceId,'Source');const source=sources.get(clip.sourceId);if(!source)throw Error('An intent clip references a missing physical source.');
  if(clip.tuningId!==null){const tuning=tuningMap.get(clip.tuningId);if(!tuning)throw Error('An intent clip references a missing tuning.');if(tuning.worldIdentity!==source.line.worldSnapshot.worldIdentity)throw Error('This tuning belongs to a different physical world. The source was not changed.');}return {...clip};
 });
 if(expanded>CHAMBER_LIMITS.instances)throw Error('A composition supports at most 128 expanded performances.');unique(clips.map(c=>c.id),'clip');
 const anchors=new Map(base.sources.map(source=>[source.id,anchorFromSource(source)]));
 const placements=clips.map(clip=>{const anchor=anchors.get(clip.sourceId);if(clip.anchor==='impact'&&anchor.time===null)throw Error('This phrase has no impact meeting the 0.02 captured-gain anchor criterion. Choose launch placement; no quiet events were removed.');const musicalLaunch=clip.start-(clip.anchor==='impact'?anchor.time:0);return {clipId:clip.id,sourceId:clip.sourceId,anchor,musicalLaunch,physicalLaunch:musicalLaunch,musicalImpact:anchor.time===null?null:musicalLaunch+anchor.time,tuningId:clip.tuningId};});
 const preRoll=Math.max(0,...placements.map(p=>-p.musicalLaunch));for(const p of placements)p.physicalLaunch+=preRoll;
 const physical=compileChamberComposition({...base,clips:clips.map((clip,i)=>({id:clip.id,sourceId:clip.sourceId,partId:clip.partId,start:placements[i].physicalLaunch,repeats:clip.repeats,interval:clip.interval}))});
 return {...physical,intent:{format:'rail-golf-musical-intent',version:1,id:base.id,name:base.name,sources:base.sources,parts:base.parts,clips,tunings},preRoll,placements};
}
export function validateIntentComposition(input){return compileIntentComposition(input).intent;}
export function createIntentComposition(options={}){return validateIntentComposition({format:'rail-golf-musical-intent',version:1,id:options.id??newWorldcraftId('intent'),name:options.name??'Untitled intention',sources:options.sources??[],parts:options.parts??Array.from({length:4},(_,i)=>chamberPart(`part-${i+1}`,`Part ${i+1}`)),clips:options.clips??[],tunings:options.tunings??[]});}
export function chamberToIntent(input){const v=validateChamberComposition(input);return createIntentComposition({...v,clips:v.clips.map(c=>({...c,anchor:'launch',tuningId:null})),tunings:[]});}
export function originalIntentInterpretation(input){const v=validateIntentComposition(input);return validateIntentComposition({...v,clips:v.clips.map(c=>({...c,tuningId:null}))});}
export function auditionIntentPart(input,partId){const v=validateIntentComposition(input);if(!v.parts.some(p=>p.id===partId))throw Error('Choose an existing part to audition.');return validateIntentComposition({...v,parts:v.parts.map(p=>({...p,muted:p.id!==partId}))});}
export function importIntent(input){
 bounded(input,'Import');
 if(input?.format==='rail-golf-musical-intent-workspace'){const v=validateIntentWorkspace(input);return {phrases:v.phrases,composition:v.intent.draft,compositions:v.intent.compositions,tunings:v.intent.tunings,warnings:[]};}
 if(input?.format==='rail-golf-musical-intent'){const composition=validateIntentComposition(input);return {phrases:composition.sources,composition,compositions:[],tunings:composition.tunings,warnings:[]};}
 if(input?.format==='rail-golf-surface-tuning')return {phrases:[],composition:null,compositions:[],tunings:[validateSurfaceTuning(input)],warnings:[]};
 if(input?.format==='rail-golf-musical-intent-library'){const v=validateIntentStore(input);return {phrases:[],composition:v.draft,compositions:v.compositions,tunings:v.tunings,warnings:[]};}
 const old=importChamber(input);return {...old,composition:old.composition?chamberToIntent(old.composition):null,compositions:old.compositions.map(chamberToIntent),tunings:[]};
}
export function emptyIntentStore(){return {format:'rail-golf-musical-intent-library',version:1,tunings:[],compositions:[],draft:null};}
export function validateIntentStore(input){
 bounded(input,'Intent library');if(!exact(input,'compositions,draft,format,tunings,version')||input.format!=='rail-golf-musical-intent-library'||input.version!==1||!Array.isArray(input.tunings)||input.tunings.length>INTENT_LIMITS.tunings||!Array.isArray(input.compositions)||input.compositions.length>INTENT_LIMITS.compositions)throw Error('Intent memory supports 24 reusable tunings and eight saved compositions plus one draft.');
 const tunings=input.tunings.map(t=>validateSurfaceTuning(t)),compositions=input.compositions.map(validateIntentComposition),draft=input.draft===null?null:validateIntentComposition(input.draft);unique(tunings.map(t=>t.id),'tuning');unique(compositions.map(c=>c.id),'composition');
 assertSources([...compositions.flatMap(c=>c.sources),...(draft?.sources??[])]);
 return {format:'rail-golf-musical-intent-library',version:1,tunings,compositions,draft};
}
function assertSources(sources){const identities=new Map(),physical=new Map();for(const source of sources){const bytes=canonical({line:source.line,acoustics:source.acoustics}),line=canonical(source.line);if(identities.has(source.id)&&identities.get(source.id)!==bytes)throw Error('A phrase identifier has conflicting source data.');if(physical.has(source.line.id)&&physical.get(source.line.id)!==line)throw Error('A physical source identifier has conflicting recorded history.');identities.set(source.id,bytes);physical.set(source.line.id,line);}
}
export function assertIntentSourceCompatibility(input,phraseInput){const intent=validateIntentStore(input),phrases=mergeChamberPhrases([],phraseInput);assertSources([...phrases,...intent.compositions.flatMap(c=>c.sources),...(intent.draft?.sources??[])]);return true;}
export function validateIntentWorkspace(input){bounded(input,'Intent workspace');if(!exact(input,'format,intent,phrases,version')||input.format!=='rail-golf-musical-intent-workspace'||input.version!==1||!Array.isArray(input.phrases)||input.phrases.length>CHAMBER_LIMITS.phrases)throw Error('Unsupported Intent workspace version or phrase collection.');unique(input.phrases.map(p=>p?.id),'phrase');const intent=validateIntentStore(input.intent),phrases=mergeChamberPhrases([],input.phrases);assertSources([...phrases,...intent.compositions.flatMap(c=>c.sources),...(intent.draft?.sources??[])]);return {format:'rail-golf-musical-intent-workspace',version:1,intent,phrases};}
export function loadIntentStore(storage){let raw=null;if(!storage)return {store:emptyIntentStore(),raw,writable:false,warning:'Browser memory is unavailable. Export before leaving.'};try{raw=storage.getItem(INTENT_KEY);if(raw===null)return {store:emptyIntentStore(),raw,writable:true,warning:''};if(typeof raw!=='string'||new TextEncoder().encode(raw).length>INTENT_LIMITS.bytes)throw Error('Oversized memory');return {store:validateIntentStore(JSON.parse(raw)),raw,writable:true,warning:''};}catch(error){return {store:emptyIntentStore(),raw,writable:false,warning:`Intent memory could not be read; original bytes are preserved. Export before leaving. ${String(error.message??error)}`};}}
export function saveIntentStore(storage,input,expectedRaw){if(!storage)throw Error('Intent memory is unavailable. Export before leaving.');const valid=validateIntentStore(input),raw=bounded(valid,'Intent library');if(storage.getItem(INTENT_KEY)!==expectedRaw)throw Error('Another tab changed Intent memory. Export before reloading.');if(expectedRaw!==null){try{if(typeof expectedRaw!=='string'||new TextEncoder().encode(expectedRaw).length>INTENT_LIMITS.bytes)throw Error('Oversized memory');validateIntentStore(JSON.parse(expectedRaw));}catch{throw Error('Existing Intent memory is unreadable and cannot be overwritten. Export your work.');}}try{storage.setItem(INTENT_KEY,raw);}catch(error){throw Error(`Intent was not saved; existing memory is preserved. Export before leaving. ${String(error.message??error)}`);}return raw;}
