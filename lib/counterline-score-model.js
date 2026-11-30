// A musical score is an interpretation, never a replacement physical capture.
// Only entrance placement and uniformly replayed time change; source data do not.
import {CHAMBER_LIMITS, chamberPart, validateChamberPart, mergeChamberPhrases} from './chamber-model.js';
import {INTENT_LIMITS, INTENT_ANCHOR_GAIN, validateIntentComposition, validateSurfaceTuning, importIntent} from './musical-intent-model.js';
import {counterlineRecordedImpacts} from './counterline-recording.js';
import {newWorldcraftId} from './worldcraft-model.js';
import {chamberAttackOverlap,CHAMBER_AUDIO_LIMIT} from './chamber-audio.js';

export const SCORE_KEY = 'rail-golf:counterline-score:library-v1';
export const SCORE_PLACEMENT_KEY = 'rail-golf:counterline-placement:library-v1';
export const SCORE_SEXTET_PARTS = 6;
export const SCORE_LIMITS = Object.freeze({rateMin:.8, rateMax:1.25, bpmMin:30, bpmMax:240, compositions:8, bytes:3600000});
export const SCORE_EPSILON = 1e-9;
export const SCORE_TAIL = 2.4;
export const SCORE_DEFAULT_GRID = Object.freeze({bpm:90, subdivision:2, snap:false, view:'beats'});
const exact = (v, keys) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join(',') === keys;
const finite = (n, min, max) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
const identifier = (v, label) => { if (typeof v !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/u.test(v)) throw Error(`${label} needs a bounded identifier.`); return v; };
const unique = (values, label) => { if (new Set(values).size !== values.length) throw Error(`Duplicate ${label} identifiers are not supported.`); };
const bounded = (v, label) => { const raw=JSON.stringify(v); if(typeof raw !== 'string' || new TextEncoder().encode(raw).length > SCORE_LIMITS.bytes) throw Error(`${label} exceeds its 3.6 MB storage bound.`); return raw; };
const canonical = v => Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}` : JSON.stringify(v);
const contexts = new WeakSet();

export function validateScoreGrid(input) {
 if(!exact(input,'bpm,snap,subdivision,view') || !finite(input.bpm,SCORE_LIMITS.bpmMin,SCORE_LIMITS.bpmMax) || ![1,2,4,8].includes(input.subdivision) || typeof input.snap !== 'boolean' || !['beats','seconds'].includes(input.view)) throw Error('The score grid needs 30–240 BPM, a supported subdivision, snap and beats/seconds view. BPM changes the ruler only.');
 return {...input};
}
export function snapScoreTime(seconds, grid) {
 if(!Number.isFinite(seconds)) throw Error('Choose a finite entrance time.');
 const g=validateScoreGrid(grid); if(!g.snap) return seconds;
 const step=60/g.bpm/g.subdivision;
 return Math.round(seconds/step)*step;
}
export function scoreBeatPosition(seconds, grid) {
 const g=validateScoreGrid(grid); if(!Number.isFinite(seconds)) throw Error('Choose a finite ruler time.');
 const beat=seconds*g.bpm/60, bar=Math.floor(beat/4), within=beat-bar*4;
 return {bar:bar+1,beat:Math.floor(within)+1,fraction:within-Math.floor(within),absoluteBeat:beat};
}
function clipShape(clip, sources, parts, tunings) {
 if(!exact(clip,'anchor,id,interval,partId,rate,repeats,sourceId,start,tuningId') || !['launch','impact'].includes(clip.anchor) || !finite(clip.start,0,CHAMBER_LIMITS.duration) || !finite(clip.interval,0,CHAMBER_LIMITS.duration) || !Number.isInteger(clip.repeats) || clip.repeats<1 || clip.repeats>CHAMBER_LIMITS.repeats || !finite(clip.rate,SCORE_LIMITS.rateMin,SCORE_LIMITS.rateMax) || !(clip.tuningId===null || typeof clip.tuningId==='string')) throw Error('A score clip needs bounded entrance/repeat times, 1–16 repetitions, a launch/impact anchor and a rate from 0.80× through 1.25×.');
 identifier(clip.id,'Clip'); identifier(clip.sourceId,'Source'); identifier(clip.partId,'Part');
 const source=sources.get(clip.sourceId); if(!source || !parts.has(clip.partId)) throw Error('A score clip references a missing physical source or part.');
 if(clip.tuningId!==null) { const tuning=tunings.get(clip.tuningId); if(!tuning) throw Error('A score clip references a missing tuning.'); if(tuning.worldIdentity!==source.line.worldSnapshot.worldIdentity) throw Error('This tuning belongs to a different physical world. The source was not changed.'); }
 return {...clip};
}
function metadata(source) {
 const impacts=counterlineRecordedImpacts(source.line,source.acoustics), index=impacts.findIndex(i=>i.gain>=INTENT_ANCHOR_GAIN), audible=impacts.filter(i=>i.gain>0);
 return {source,impacts,duration:source.line.terminal.elapsed,first:index<0?null:impacts[index].time,last:audible.at(-1)?.time??null,
  anchor:{time:index<0?null:impacts[index].time,impactIndex:index<0?null:index,threshold:INTENT_ANCHOR_GAIN,earlierQuiet:impacts.filter((i,n)=>(index<0||n<index)&&i.gain>0).length,qualifying:impacts.filter(i=>i.gain>=INTENT_ANCHOR_GAIN).length,description:'First captured impact with interpreted gain ≥ 0.02, before part level or mute. Earlier quiet contacts remain.'}};
}
function decode(input) {
 bounded(input,'Score');
 if(!exact(input,'clips,format,grid,id,name,parts,sources,tunings,version') || input.format!=='rail-golf-counterline-score' || ![1,2].includes(input.version) || !Array.isArray(input.clips) || input.clips.length>CHAMBER_LIMITS.clips) throw Error('Unsupported Counterline Score version or bounded clip collection.');
 // V2 explicitly admits two additional routing parts. Historical validators
 // retain their four-part ceiling and validate complete original sources once.
 const maxParts=input.version===2?SCORE_SEXTET_PARTS:CHAMBER_LIMITS.parts;
 if(!Array.isArray(input.parts)||input.parts.length<1||input.parts.length>maxParts)throw Error(`Score v${input.version} supports 1–${maxParts} parts.`);
 const base=validateIntentComposition({format:'rail-golf-musical-intent',version:1,id:input.id,name:input.name,sources:input.sources,parts:input.parts.slice(0,CHAMBER_LIMITS.parts),tunings:input.tunings,clips:[]});
 base.parts.push(...input.parts.slice(CHAMBER_LIMITS.parts).map(validateChamberPart));
 unique(base.parts.map(p=>p.id),'part');
 const sources=new Map(base.sources.map(s=>[s.id,s])),parts=new Map(base.parts.map(p=>[p.id,p])),tunings=new Map(base.tunings.map(t=>[t.id,t]));
 const clips=input.clips.map(c=>clipShape(c,sources,parts,tunings)); unique(clips.map(c=>c.id),'clip');
 if(clips.reduce((n,c)=>n+c.repeats,0)>CHAMBER_LIMITS.instances) throw Error('A score supports at most 128 expanded performances.');
 const score={format:'rail-golf-counterline-score',version:input.version,id:base.id,name:base.name,sources:base.sources,parts:base.parts,clips,tunings:base.tunings,grid:validateScoreGrid(input.grid)};
 return {score,meta:new Map(score.sources.map(s=>[s.id,metadata(s)]))};
}
function arrange(score, meta) {
 const parts=new Map(score.parts.map(p=>[p.id,p]));
 const placements=score.clips.map(clip=>{
  const m=meta.get(clip.sourceId); if(clip.anchor==='impact' && m.first===null) throw Error('This phrase has no impact meeting the 0.02 captured-gain anchor criterion. Choose launch placement; no quiet events were removed.');
  const musicalLaunch=clip.start-(clip.anchor==='impact'?m.first/clip.rate:0);
  return {clipId:clip.id,sourceId:clip.sourceId,anchor:m.anchor,musicalLaunch,physicalLaunch:musicalLaunch,musicalImpact:m.first===null?null:musicalLaunch+m.first/clip.rate,tuningId:clip.tuningId,rate:clip.rate};
 });
 const preRoll=Math.max(0,...placements.map(p=>-p.musicalLaunch));
 placements.forEach(p=>{p.physicalLaunch+=preRoll;});
 const instances=[],timings=[];
 score.clips.forEach((clip,index)=>{
  const p=placements[index],m=meta.get(clip.sourceId),rows=[];
  for(let repeat=0;repeat<clip.repeats;repeat++) {
   const launch=p.musicalLaunch+repeat*clip.interval,landing=launch+m.duration/clip.rate;
   const firstImpact=m.first===null?null:launch+m.first/clip.rate,lastImpact=m.last===null?null:launch+m.last/clip.rate;
   rows.push({clipId:clip.id,repeat,launch,firstImpact,lastImpact,landing,tail:lastImpact===null?landing:lastImpact+SCORE_TAIL});
   instances.push({id:`${clip.id}:${repeat}`,clipId:clip.id,repeat,part:parts.get(clip.partId),source:m.source,start:launch+preRoll,end:landing+preRoll,playbackRate:clip.rate});
  }
  timings.push({...rows[0],rate:clip.rate,approach:m.first===null?null:m.first/clip.rate,duration:m.duration/clip.rate,spanEnd:rows.at(-1).landing,instances:rows});
 });
 instances.sort((a,b)=>a.start-b.start||a.part.id.localeCompare(b.part.id)||a.clipId.localeCompare(b.clipId)||a.repeat-b.repeat);
 const conflicts=[],previous=new Map();
 for(const instance of instances) {
  const prior=previous.get(instance.part.id);
  if(prior && instance.start<prior.end-SCORE_EPSILON) conflicts.push({partId:instance.part.id,clipId:instance.clipId,previousClipId:prior.clipId,instanceId:instance.id,previousInstanceId:prior.id,overlap:prior.end-instance.start,earliestLaunch:prior.end-preRoll,message:`Part “${instance.part.name}” has overlapping recorded flights. The preceding flight lands at ${(prior.end-preRoll).toFixed(3)} s; acoustic tails may overlap.`});
  if(!prior || instance.end>prior.end) previous.set(instance.part.id,instance);
 }
 const duration=Math.max(0,...instances.map(i=>i.end));
 const error=conflicts[0]?.message ?? (duration>CHAMBER_LIMITS.duration+SCORE_EPSILON?'The complete replay timeline, including preserved pre-roll, must fit within 120 seconds.':'');
 // This original-source metadata composition contains no performance placements.
 // Only derived instances are replay authority; never export this as a new shot.
 const composition={format:score.version===2?'rail-golf-counterline-score-routing':'rail-golf-chamber-composition',version:score.version,id:score.id,name:score.name,sources:score.sources,parts:score.parts,clips:[]};
 return {score,composition,instances,duration,preRoll,placements,timings,conflicts,error};
}
export function compileScoreComposition(input) {
 const {score,meta}=decode(input),plan=arrange(score,meta); if(plan.error) throw Error(plan.error); return plan;
}
export function validateScoreComposition(input) { return compileScoreComposition(input).score; }
export function createScoreComposition(options={}) {
 return validateScoreComposition({format:'rail-golf-counterline-score',version:options.version??1,id:options.id??newWorldcraftId('score'),name:options.name??'Untitled score',sources:options.sources??[],parts:options.parts??Array.from({length:4},(_,i)=>chamberPart(`part-${i+1}`,`Part ${i+1}`)),clips:options.clips??[],tunings:options.tunings??[],grid:options.grid??SCORE_DEFAULT_GRID});
}
/** Explicit additive upgrade; never writes the original document or memory. */
export function upgradeScoreComposition(input) {const score=validateScoreComposition(input);return validateScoreComposition({...score,version:2});}
export function addScorePart(input,options={}) {
 const score=validateScoreComposition(input);
 if(score.version!==2)throw Error('Upgrade this score to version 2 before adding ensemble parts.');
 if(score.parts.length>=SCORE_SEXTET_PARTS)throw Error('This ensemble already has six parts.');
 let partId=options.id;
 if(partId===undefined){let n=1;do{partId=`part-${n++}`;}while(score.parts.some(p=>p.id===partId));}
 if(score.parts.some(p=>p.id===partId))throw Error('That part identifier already exists.');
 const part=chamberPart(partId,options.name??`Part ${score.parts.length+1}`);
 return validateScoreComposition({...score,parts:[...score.parts,part]});
}
export function removeScorePart(input,partId) {
 const score=validateScoreComposition(input);
 if(score.version!==2)throw Error('Upgrade this score to version 2 before removing ensemble parts.');
 if(!score.parts.some(p=>p.id===partId))throw Error('Choose an existing part.');
 if(score.parts.length===1)throw Error('Keep at least one composition part.');
 if(score.clips.some(c=>c.partId===partId))throw Error('Move or remove this part’s phrase blocks first; no physical material was discarded.');
 return validateScoreComposition({...score,parts:score.parts.filter(p=>p.id!==partId)});
}
export function intentToScore(input, options={}) {
 const old=validateIntentComposition(input);
 return createScoreComposition({...old,id:options.id??old.id,name:options.name??old.name,clips:old.clips.map(c=>({...c,rate:1})),grid:options.grid??SCORE_DEFAULT_GRID});
}
export function originalScoreRates(input) { const s=validateScoreComposition(input); return validateScoreComposition({...s,clips:s.clips.map(c=>({...c,rate:1}))}); }
export function originalScoreTuning(input) { const s=validateScoreComposition(input); return validateScoreComposition({...s,clips:s.clips.map(c=>({...c,tuningId:null}))}); }
export function auditionScorePart(input,partId) { const s=validateScoreComposition(input); if(!s.parts.some(p=>p.id===partId))throw Error('Choose an existing part to audition.'); return validateScoreComposition({...s,parts:s.parts.map(p=>({...p,muted:p.id!==partId}))}); }

/** Validate once per committed edit, never while a pointer moves. */
export function prepareScoreEditing(input) {
 const {score,meta}=decode(input),plan=arrange(score,meta); if(plan.error) throw Error(plan.error);
 const context={score,plan,meta}; contexts.add(context); return context;
}
/** Preview-only context for a complete candidate. Schema and original sources
 * are strict; arrangement conflicts remain visible and cannot be committed. */
export function prepareScoreCandidate(input) {
 const {score,meta}=decode(input),plan=arrange(score,meta);
 const context={score,plan,meta};contexts.add(context);return context;
}
function contextCheck(context) { if(!contexts.has(context)) throw Error('Prepare a validated score before previewing an edit.'); }
export function previewScorePlacement(context,clipId,patch) {
 contextCheck(context);
 let score=context.score;
 try {
  if(!patch || typeof patch!=='object' || Array.isArray(patch) || Object.keys(patch).some(k=>!['start','anchor','rate','repeats','interval','partId','tuningId'].includes(k))) throw Error('Only bounded arrangement controls can be previewed.');
  if(!score.clips.some(c=>c.id===clipId)) throw Error('Choose an existing phrase block.');
  const sources=new Map(score.sources.map(s=>[s.id,s])),parts=new Map(score.parts.map(p=>[p.id,p])),tunings=new Map(score.tunings.map(t=>[t.id,t]));
  score={...score,clips:score.clips.map(c=>c.id===clipId?clipShape({...c,...patch},sources,parts,tunings):c)};
  if(score.clips.reduce((n,c)=>n+c.repeats,0)>CHAMBER_LIMITS.instances) throw Error('A score supports at most 128 expanded performances.');
  const plan=arrange(score,context.meta);
  const attacks=plan.instances.flatMap(i=>i.part.muted||i.part.gain===0?[]:context.meta.get(i.source.id).impacts.filter(a=>a.gain>0).map(a=>i.start+a.time/i.playbackRate));
  const attackOverlap=chamberAttackOverlap(attacks),audioAdmissible=attackOverlap<=CHAMBER_AUDIO_LIMIT,audioError=audioAdmissible?'':`This placement needs ${attackOverlap} overlapping attacks; the supported limit is ${CHAMBER_AUDIO_LIMIT}. Playback will refuse it without discarding notes.`;
  return {valid:!plan.error,error:plan.error,score,plan,timing:plan.timings.find(t=>t.clipId===clipId),conflicts:plan.conflicts,audioAdmissible,audioError,attackOverlap};
 } catch(error) { return {valid:false,error:String(error.message??error),score,plan:null,timing:null,conflicts:[],audioAdmissible:false,audioError:'',attackOverlap:null}; }
}
function proposedContext(context,clipId,patch) {
 const preview=previewScorePlacement(context,clipId,patch);
 if(!preview.plan)return {preview};
 const proposed={score:preview.score,plan:preview.plan,meta:context.meta};contexts.add(proposed);return {proposed};
}
export function fitScoreAfterPrevious(context,clipId,patch) {
 contextCheck(context);
 if(patch){const value=proposedContext(context,clipId,patch);return value.preview??fitScoreAfterPrevious(value.proposed,clipId);}
 const clip=context.score.clips.find(c=>c.id===clipId); if(!clip) throw Error('Choose an existing phrase block.');
 const current=context.plan.timings.find(t=>t.clipId===clipId),others=context.plan.instances.filter(i=>i.part.id===clip.partId&&i.clipId!==clipId&&i.start-context.plan.preRoll<current.launch-SCORE_EPSILON);
 const previous=others.sort((a,b)=>b.end-a.end)[0];
 const offset=clip.anchor==='impact'?context.meta.get(clip.sourceId).first/clip.rate:0;
 const launch=previous?previous.end-context.plan.preRoll: -offset;
 return previewScorePlacement(context,clipId,{start:Math.max(0,launch+offset)});
}
/** Earliest gap at/after a proposed musical entrance; the whole repeat bundle must fit. */
export function fitScoreToGap(context,clipId,at,patch) {
 contextCheck(context);
 if(patch){const value=proposedContext(context,clipId,patch);return value.preview??fitScoreToGap(value.proposed,clipId,at);}
 const clip=context.score.clips.find(c=>c.id===clipId); if(!clip) throw Error('Choose an existing phrase block.');
 let start=at??clip.start; if(!finite(start,0,CHAMBER_LIMITS.duration)) throw Error('Choose a gap search entrance from 0 through 120 seconds.');
 const m=context.meta.get(clip.sourceId),offset=clip.anchor==='impact'?m.first/clip.rate:0,duration=m.duration/clip.rate;
 if(clip.repeats>1&&clip.interval<duration-SCORE_EPSILON) return previewScorePlacement(context,clipId,{start});
 const others=context.plan.instances.filter(i=>i.part.id===clip.partId&&i.clipId!==clipId).map(i=>({start:i.start-context.plan.preRoll,end:i.end-context.plan.preRoll})).sort((a,b)=>a.start-b.start);
 for(let attempt=0;attempt<=CHAMBER_LIMITS.instances*CHAMBER_LIMITS.repeats;attempt++) {
  let next=start;
  for(let repeat=0;repeat<clip.repeats;repeat++) {
   const launch=start-offset+repeat*clip.interval,end=launch+duration;
   for(const other of others) if(launch<other.end-SCORE_EPSILON&&end>other.start+SCORE_EPSILON) next=Math.max(next,other.end+offset-repeat*clip.interval);
  }
  if(next<=start+SCORE_EPSILON) return previewScorePlacement(context,clipId,{start});
  start=next; if(start>CHAMBER_LIMITS.duration) break;
 }
 return {valid:false,error:'No complete gap fits within the 120-second replay bound. No performances were moved.',score:context.score,plan:null,timing:null,conflicts:[],audioAdmissible:false,audioError:'',attackOverlap:null};
}
export function scoreClipImpacts(context,clipId) {
 contextCheck(context); const clip=context.score.clips.find(c=>c.id===clipId); if(!clip) throw Error('Choose an existing phrase block.');
 const part=context.score.parts.find(p=>p.id===clip.partId),tuning=context.score.tunings.find(t=>t.id===clip.tuningId),timing=context.plan.timings.find(t=>t.clipId===clipId);
 return context.meta.get(clip.sourceId).impacts.map((impact,index)=>{
  const pitch=['bank','ramp','plate','block'].includes(impact.role)?tuning?.pitches.find(p=>p.piece===impact.piece):null;
  const hz=(pitch?440*2**((pitch.midi-69)/12):impact.hz)*2**(part.transpose/12),midi=(impact.material==='thunk'||impact.role==='orc')?null:69+12*Math.log2(hz/440);
  return {index,sourceTime:impact.time,timeInFlight:impact.time/clip.rate,time:timing.launch+impact.time/clip.rate,hz,midi,piece:impact.piece,role:impact.role,gain:impact.gain*part.gain,muted:part.muted,qualifying:impact.gain>=INTENT_ANCHOR_GAIN};
 });
}
function assertSources(sources) {
 const identities=new Map(),physical=new Map();
 for(const s of sources) {const bytes=canonical({line:s.line,acoustics:s.acoustics}),line=canonical(s.line);if(identities.has(s.id)&&identities.get(s.id)!==bytes)throw Error('A phrase identifier has conflicting source data.');if(physical.has(s.line.id)&&physical.get(s.line.id)!==line)throw Error('A physical source identifier has conflicting recorded history.');identities.set(s.id,bytes);physical.set(s.line.id,line);}
}
export function emptyScoreStore() { return {format:'rail-golf-counterline-score-library',version:1,tunings:[],compositions:[],draft:null}; }
export function validateScoreStore(input) {
 bounded(input,'Score library');
 if(!exact(input,'compositions,draft,format,tunings,version')||input.format!=='rail-golf-counterline-score-library'||input.version!==1||!Array.isArray(input.tunings)||input.tunings.length>INTENT_LIMITS.tunings||!Array.isArray(input.compositions)||input.compositions.length>SCORE_LIMITS.compositions)throw Error('Score memory supports 24 reusable tunings and eight saved compositions plus one draft.');
 const tunings=input.tunings.map(t=>validateSurfaceTuning(t)),compositions=input.compositions.map(validateScoreComposition),draft=input.draft===null?null:validateScoreComposition(input.draft);
 unique(tunings.map(t=>t.id),'tuning');unique(compositions.map(c=>c.id),'composition');assertSources([...compositions.flatMap(c=>c.sources),...(draft?.sources??[])]);
 return {format:'rail-golf-counterline-score-library',version:1,tunings,compositions,draft};
}
export function assertScoreSourceCompatibility(input,phraseInput) {const score=validateScoreStore(input),phrases=mergeChamberPhrases([],phraseInput);assertSources([...phrases,...score.compositions.flatMap(c=>c.sources),...(score.draft?.sources??[])]);return true;}
export function validateScoreWorkspace(input) {
 bounded(input,'Score workspace');if(!exact(input,'format,phrases,score,version')||input.format!=='rail-golf-counterline-score-workspace'||input.version!==1||!Array.isArray(input.phrases)||input.phrases.length>CHAMBER_LIMITS.phrases)throw Error('Unsupported Score workspace version or phrase collection.');
 unique(input.phrases.map(p=>p?.id),'phrase');const score=validateScoreStore(input.score),phrases=mergeChamberPhrases([],input.phrases);assertSources([...phrases,...score.compositions.flatMap(c=>c.sources),...(score.draft?.sources??[])]);return {format:'rail-golf-counterline-score-workspace',version:1,score,phrases};
}
export function importScore(input,options={}) {
 bounded(input,'Import');
 const maxVersion=options.maxVersion??1;
 if(![1,2].includes(maxVersion))throw Error('Choose a supported Score import version.');
 if(maxVersion===1 && containsScoreV2(input))throw Error('Score version 2 needs the Musical Placement & Sextet audition. Historical Score & Timing was not changed.');
 if(input?.format==='rail-golf-counterline-score'){const composition=validateScoreComposition(input);return {phrases:composition.sources,composition,compositions:[],tunings:composition.tunings,warnings:[]};}
 if(input?.format==='rail-golf-counterline-score-library'){const s=validateScoreStore(input);return {phrases:[],composition:s.draft,compositions:s.compositions,tunings:s.tunings,warnings:[]};}
 if(input?.format==='rail-golf-counterline-score-workspace'){const w=validateScoreWorkspace(input);return {phrases:w.phrases,composition:w.score.draft,compositions:w.score.compositions,tunings:w.score.tunings,warnings:[]};}
 const old=importIntent(input);return {...old,composition:old.composition?intentToScore(old.composition):null,compositions:old.compositions.map(c=>intentToScore(c))};
}
function containsScoreV2(input) {
 if(input?.format==='rail-golf-counterline-score')return input.version===2;
 if(input?.format==='rail-golf-counterline-score-library')return input.draft?.version===2||input.compositions?.some(c=>c?.version===2);
 if(input?.format==='rail-golf-counterline-score-workspace')return containsScoreV2(input.score);
 return false;
}
function storageKey(options={}) {const key=options.key??SCORE_KEY;if(![SCORE_KEY,SCORE_PLACEMENT_KEY].includes(key))throw Error('Choose a supported Score memory namespace.');return key;}
function validateStoredScore(input,key){const valid=validateScoreStore(input);if(key===SCORE_KEY&&containsScoreV2(valid))throw Error('Version 2 arrangements belong in Musical Placement memory; historical Score memory is unchanged.');return valid;}
export function loadScoreStore(storage,options={}) {
 const key=storageKey(options);
 let raw=null;if(!storage)return {store:emptyScoreStore(),raw,writable:false,warning:'Browser memory is unavailable. Export before leaving.'};
 try {raw=storage.getItem(key);if(raw===null)return {store:emptyScoreStore(),raw,writable:true,warning:''};if(typeof raw!=='string'||new TextEncoder().encode(raw).length>SCORE_LIMITS.bytes)throw Error('Oversized memory');return {store:validateStoredScore(JSON.parse(raw),key),raw,writable:true,warning:''};}
 catch(error){return {store:emptyScoreStore(),raw,writable:false,warning:`Score memory could not be read; original bytes are preserved. Export before leaving. ${String(error.message??error)}`};}
}
export function saveScoreStore(storage,input,expectedRaw,options={}) {
 const key=storageKey(options);
 if(!storage)throw Error('Score memory is unavailable. Export before leaving.');const valid=validateStoredScore(input,key),raw=bounded(valid,'Score library');
 if(storage.getItem(key)!==expectedRaw)throw Error('Another tab changed Score memory. Export before reloading.');
 if(expectedRaw!==null){try{if(typeof expectedRaw!=='string'||new TextEncoder().encode(expectedRaw).length>SCORE_LIMITS.bytes)throw Error('Oversized memory');validateStoredScore(JSON.parse(expectedRaw),key);}catch{throw Error('Existing Score memory is unreadable and cannot be overwritten. Export your work.');}}
 try{storage.setItem(key,raw);}catch(error){throw Error(`Score was not saved; existing memory is preserved. Export before leaving. ${String(error.message??error)}`);}return raw;
}
