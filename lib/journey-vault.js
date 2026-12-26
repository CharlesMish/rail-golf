// Architectural journeys have their own storage boundary. A mix embeds its
// sources so a later rename, deletion or library restore cannot change the music.
import {solveAutumnJourney,createYardShelf,inspectYardRecording,isVerifiedYardRecording,verifyYardRecording,YARD_LIMITS} from './yard-recording.js';
import {validateChamberPhrase} from './chamber-model.js';
import {YARD_VOICES} from './yard-music-audio.js';
import {journeyPlan} from './journey-audio.js';

export const VAULT_LIMITS=Object.freeze({entries:32,bytes:16000000,file:4000000,title:64});
const database='rail-golf:journeys:v1',store='shelf',key='collection',ensembleKey='ensembles-v2',weatherKey='weather-v3';
const format='rail-golf-journey-arrangement';
const takeFormat='rail-golf-journey-take';
const bytes=text=>new TextEncoder().encode(text).length;
const full='The journey collection is full. Download and remove a saved item before adding another.';
const temporary='New entries are temporary. Download them before leaving.';
const stale='The collection changed in another tab.';
const pitched=id=>typeof id==='string'&&id!=='original'&&Object.hasOwn(YARD_VOICES,id);
const liveVoice=id=>id==='original'||pitched(id);
function check(ok,message='Incomplete or unsupported journey data. Your saved journeys are unchanged.'){
  if(!ok)throw Error(message);
}
function exact(value,names){
  return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===names.length&&
    names.every(k=>Object.hasOwn(value,k));
}
function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
const sameTake=(a,b)=>same(a,{...b,build:a.build});
function titleOf(title){
  check(typeof title==='string'&&title.trim()&&title.trim().length<=VAULT_LIMITS.title&&
    !/[\u0000-\u001f\u007f]/u.test(title),'Choose a readable name of 1–64 characters.');
  return title.trim();
}
function parse(text,limit){
  check(typeof text==='string'&&text.length<=limit&&bytes(text)<=limit,'This file exceeds the journey size limit.');
  try{return JSON.parse(text);}catch{throw Error('This is not a valid journey file.');}
}
function checkedSlot(slot){
  const keys=['phrase','voice','offset','lower'];
  if(slot?.yard)keys.push('yard','title',...Object.keys(capture(slot)));
  check(exact(slot,keys)&&(pitched(slot.voice)||(!slot.yard&&slot.voice==='original-v1'))&&
    Number.isFinite(slot.offset)&&slot.offset>=0&&slot.offset<=60&&typeof slot.lower==='boolean',
  'Each reply needs its source or silence, a voice, an entrance between 0 and 60 seconds and a register.');
  if(slot.yard){
    check(slot.phrase===null&&(slot.title===''||titleOf(slot.title)===slot.title));
    const yard=isVerifiedYardRecording(slot.yard)?slot.yard:inspectYardRecording(slot.yard);
    return Object.freeze({...slot,yard});
  }
  if(slot.phrase===null)return Object.freeze({...slot});
  const phrase=validateChamberPhrase(slot.phrase);
  check(same(slot.phrase,phrase),'This reply differs from its original recording.');
  return Object.freeze({...slot,phrase:Object.freeze(phrase)});
}
// A recorded voice, when known, belongs to the performance. A lead voice
// belongs to this arrangement. Older captures cannot tell us the former.
function capture(input){
  if(!input||!Object.hasOwn(input,'captureVoice'))return {};
  check(liveVoice(input.captureVoice),'Unknown original yard voice.');
  return {captureVoice:input.captureVoice};
}
function checkedMix(input){
  const provenance=capture(input);
  check(exact(input,['take','voice','slots',...Object.keys(provenance)])&&pitched(input.voice)&&Array.isArray(input.slots)&&
    input.slots.length===2,'Choose a pitched lead and two reply slots. Either reply may be silent.');
  const slots=Object.freeze([checkedSlot(input.slots[0]),checkedSlot(input.slots[1])]);
  return Object.freeze({take:input.take,voice:input.voice,...provenance,slots});
}
function admit(mix){
  journeyPlan({take:mix.take,voice:mix.voice,companions:mix.slots.filter(s=>s.phrase||s.yard)});
  return mix;
}
async function verifiedMix(mix,take,havok){
  const slots=[];
  for(const s of mix.slots){
    slots.push(s.yard?Object.freeze({...s,yard:await verifyYardRecording(s.yard,havok)}):s);
  }
  return admit(Object.freeze({...mix,take,slots:Object.freeze(slots)}));
}
const multi=mix=>!!mix?.slots.some(s=>s.yard);
function storageVersion(take,mix){
  if(take.version===3||mix?.slots.some(s=>s.yard?.version===3))return 3;
  return multi(mix)?2:1;
}
function encodeMix(title,mix){
  const file=JSON.stringify({format,version:multi(mix)?2:1,title,...mix});
  check(bytes(file)<=VAULT_LIMITS.file,'This arrangement exceeds the journey file limit.');
  return file;
}
const encodeTake=({title,voice,take})=>title===''&&voice===null?JSON.stringify(take):
  JSON.stringify({format:takeFormat,version:1,title,voice,take});
export function journeyFile(take,voice,title=''){
  check(isVerifiedYardRecording(take),'Verify this recording before downloading it.');
  return encodeTake(entry(take.id,title===''?'':titleOf(title),take,voice));
}
export function arrangementFile(title,mix){
  return encodeMix(titleOf(title),admit(checkedMix(mix)));
}

// Only local IDs are used for editing. Files carry no authority to replace
// another arrangement, even when names and lead setup IDs coincide.
function entry(id,title,take,voice,mix=null,legacy=false){
  check((title===''&&!mix)||titleOf(title)===title);
  if(mix){
    check(typeof id==='string'&&/^arrangement-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id));
    encodeMix(title,mix);
  }
  else check(id===take.id&&(voice===null||liveVoice(voice)));
  return Object.freeze({id,title,take,voice,mix,legacy,saved:true});
}
function decode(text,version=1){
  const doc=parse(text,VAULT_LIMITS.bytes);
  check(exact(doc,['version','entries'])&&doc.version===version&&Array.isArray(doc.entries)&&
    doc.entries.length<=VAULT_LIMITS.entries);
  const ids=new Set();
  return doc.entries.map(row=>{
    const provenance=row.slots===null?{}:capture(row);
    check(exact(row,['id','title','take','voice','slots',...Object.keys(provenance)])&&!ids.has(row.id));
    ids.add(row.id);
    const {id,title,voice,slots}=row;
    const take=inspectYardRecording(row.take);
    const mix=slots===null?null:checkedMix({take,voice,...provenance,slots});
    check(storageVersion(take,mix)===version);
    return entry(id,title,take,voice,mix);
  });
}
function encode(rows,version=1){
  check(rows.length<=VAULT_LIMITS.entries,full);
  const entries=rows.map(({id,title,take,voice,mix})=>({
    id,title,take,voice,...(mix?capture(mix):{}),slots:mix?.slots??null,
  }));
  const text=JSON.stringify({version,entries});
  check(text.length<=VAULT_LIMITS.bytes&&bytes(text)<=VAULT_LIMITS.bytes,full);
  return text;
}

// A v1 reader can still open every original take and mix. Additional rows
// live under a separate key with a combined budget and atomic stale check.
function snapshots(rows){
  check(rows.length<=VAULT_LIMITS.entries,full);
  // Keep both previous stores readable by pre-weather clients.
  const groups=[1,2,3].map(version=>{
    const matching=rows.filter(r=>storageVersion(r.take,r.mix)===version);
    return matching.length?encode(matching,version):undefined;
  });
  check(size(groups)<=VAULT_LIMITS.bytes,full);
  return groups;
}
const size=pair=>pair.reduce((total,text)=>total+(text?bytes(text):0),0);
// Compare and put in a single transaction, never
// from separate asynchronous reads. A put request alone is not a commit.
function transaction(factory,prior,next){
  return new Promise((resolve,reject)=>{
    const request=factory.open(database,1);
    let expired=false;
    const timer=setTimeout(block,4000);
    function block(){
      expired=true;
      clearTimeout(timer);
      reject(Error('The journey database is unavailable.'));
    }
    request.onblocked=request.onerror=block;
    request.onupgradeneeded=()=>{
      if(expired)request.transaction.abort();
      else request.result.createObjectStore(store);
    };
    request.onsuccess=()=>{
      clearTimeout(timer);
      const db=request.result;
      if(expired){db.close();return;}
      try{
        const tx=db.transaction(store,next===undefined?'readonly':'readwrite');
        const table=tx.objectStore(store);
        const keys=[key,ensembleKey,weatherKey],reads=keys.map(k=>table.get(k));
        let error;
        tx.oncomplete=()=>resolve(reads.map(r=>r.result));
        tx.onabort=()=>reject(error??tx.error);
        reads.at(-1).onsuccess=()=>{
          if(next===undefined)return;
          try{
            check(reads.every((r,i)=>r.result===prior[i]),stale);
            keys.forEach((k,i)=>{
              if(next[i]!==prior[i]){
                if(next[i]===undefined)table.delete(k);
                else table.put(next[i],k);
              }
            });
          }catch(e){error=e;tx.abort();}
        };
      }catch(error){reject(error);}
      finally{db.close();}
    };
  });
}

export async function openJourneyVault(host=globalThis,havok){
  let rows=[],prior,writable=true,warning='';
  try{
    prior=await transaction(host.indexedDB);
    const loaded=prior.flatMap((text,i)=>text===undefined?[]:decode(text,i+1));
    check(size(prior)<=VAULT_LIMITS.bytes&&loaded.length<=VAULT_LIMITS.entries&&
      new Set(loaded.map(r=>r.id)).size===loaded.length);
    rows=loaded;
  }catch{
    writable=false;
    warning='Could not open saved journeys. Existing data is untouched. '+temporary;
  }

  // The original eight-place localStorage shelf remains independently
  // recoverable by its original app. No migration, rewrite or deletion.
  const old=createYardShelf(host,havok);
  const legacy=old.entries().map(take=>{
    const item=entry(take.id,'',take,null,null,true);
    const current=rows.find(r=>r.id===take.id);
    // An older app on this origin could have collected the same setup later.
    // Show both if the evidence differs. The alias is only a local selector.
    if(current&&!sameTake(take,current.take))return Object.freeze({...item,id:'earlier:'+take.id});
    return item;
  });
  const legacyWarning=old.warning()?'The earlier Exchange shelf could not be read. It remains untouched.':'';
  const entries=()=>[...rows,...legacy.filter(l=>!rows.some(r=>r.id===l.id))];
  const find=id=>{
    const row=entries().find(item=>item.id===id);
    check(row,'This journey is no longer in the collection.');
    return row;
  };
  async function open(id){
    const row=find(id);
    const take=await verifyYardRecording(row.take,havok);
    const mix=row.mix&&await verifiedMix(row.mix,take,havok);
    return Object.freeze({...row,take,mix});
  }
  async function persist(next){
    const text=snapshots(next);
    if(!writable)return false;
    try{
      await transaction(host.indexedDB,prior,text);
      prior=text;
      return true;
    }catch(error){
      // Never let a later successful change accidentally commit temporary work
      // or overwrite a different tab. A fresh open reads the latest snapshot.
      writable=false;
      warning=(error?.message===stale?stale:'The browser could not save the change.')+' '+temporary;
      return false;
    }
  }
  async function insert(item){
    check(!entries().some(r=>r.id===item.id),'A journey with this identifier already exists.');
    const saved=await persist([item,...rows]);
    const result=saved?item:Object.freeze({...item,saved:false});
    rows=[result,...rows];
    return result;
  }
  function collect(take,voice=null,title=''){
    check(isVerifiedYardRecording(take),'Verify this recording before collecting it.');
    const item=entry(take.id,title===''?'':titleOf(title),take,voice);
    const existing=entries().filter(r=>!r.mix&&r.take.id===take.id);
    if(existing.length){
      const match=existing.find(r=>sameTake(take,r.take));
      check(match,'A different take has the same identity. The earlier take was preserved.');
      return open(match.id);
    }
    return insert(item);
  }
  function save(title,mix){
    const name=titleOf(title);
    const existing=rows.find(r=>r.mix&&r.title===name&&same(r.mix,mix));
    if(existing)return open(existing.id);
    return insert(entry('arrangement-'+globalThis.crypto.randomUUID(),name,mix.take,mix.voice,mix));
  }
  async function edit(id,title){
    const row=find(id);
    check(!row.legacy,'Earlier Exchange takes are read-only here.');
    const next=rows.filter(item=>item.id!==id);
    let updated;
    if(title!==undefined){
      updated=Object.freeze({...await open(id),title:titleOf(title)});
      next.splice(rows.indexOf(row),0,updated);
    }
    if(row.saved)check(await persist(next),'This change could not be saved. The original remains in the collection.');
    else snapshots(next);
    rows=next;
    return updated;
  }
  async function importFile(text){
    const data=parse(text,VAULT_LIMITS.file);
    if(data?.format==='three-eaves-v1'){
      // Only accept the original study after a fresh solve. Its layer and
      // voice choices are local to the study, never physics or mixer inputs.
      check(bytes(text)<=YARD_LIMITS.bytes&&data.field==='gate-apron-v1'&&
        data.court==='playgrounds-tile-court-v3'&&data.hz===120&&[-1,0,1].includes(data.drift)&&
        data.build==='eda7d1e1e900bc3db7781568a24cd26581863615');
      const take=await solveAutumnJourney(data.aim,['west','still','east'][data.drift+1],havok);
      check(same(data.evidence,[take.reason,take.path.map(p=>[p.t,p.x,p.y,p.z]),
        take.strikes.map(s=>[s.piece,s.time,s.hz])]),'The Three Eaves flight could not be reproduced.');
      return collect(take);
    }
    if(data?.format==='rail-golf-yard-recording'){
      check(bytes(text)<=YARD_LIMITS.bytes);
      return collect(await verifyYardRecording(data,havok));
    }
    if(data?.format===takeFormat){
      check(exact(data,['format','version','title','take','voice'])&&data.version===1);
      check((data.title===''||data.title===titleOf(data.title))&&(data.voice===null||liveVoice(data.voice)));
      return collect(await verifyYardRecording(data.take,havok),data.voice,data.title);
    }
    check(data?.format===format&&[1,2].includes(data.version));
    const provenance=capture(data);
    check(exact(data,['format','version','title','take','voice','slots',...Object.keys(provenance)]));
    check(data.title===titleOf(data.title));
    const {take,voice,slots}=data;
    const mix=checkedMix({take,voice,...provenance,slots});
    check(data.version===(multi(mix)?2:1));
    const verified=await verifyYardRecording(take,havok);
    return save(data.title,await verifiedMix(mix,verified,havok));
  }

  let queue=Promise.resolve();
  let counted,total;
  function usage(){
    if(counted!==rows){
      total=size(snapshots(rows));
      counted=rows;
    }
    return total;
  }
  function serial(work){
    const result=queue.then(work);
    queue=result.catch(()=>{});
    return result;
  }
  return {
    entries,warning:()=>[warning,legacyWarning].filter(Boolean).join(' '),bytes:usage,
    file(id){
      const row=find(id);
      return row.mix?encodeMix(row.title,row.mix):encodeTake(row);
    },
    open:id=>serial(()=>open(id)),
    collect:(...args)=>serial(()=>collect(...args)),
    async save(title,input){
      const mix=admit(checkedMix(input));
      return serial(()=>save(title,mix));
    },
    rename:(id,title)=>serial(()=>edit(id,titleOf(title))),
    remove:id=>serial(()=>edit(id)),
    importFile:text=>serial(()=>importFile(text)),
  };
}
