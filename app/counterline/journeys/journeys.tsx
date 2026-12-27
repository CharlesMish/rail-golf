'use client';

import {WIND_STRENGTHS} from '@/lib/autumn-wind';
import Link from 'next/link';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {exampleYardRecording,recordingWorld,type YardRecording} from '@/lib/yard-recording';
import {arrangementFile,journeyFile,openJourneyVault,VAULT_LIMITS,type JourneyEntry,type JourneyMix,type JourneySlot,type JourneyVault} from '@/lib/journey-vault';
import {YARD_VOICES} from '@/lib/yard-music-audio';
import {journeyPlan,renderJourney,journeyPlayer,type JourneyInput,type JourneyReply} from '@/lib/journey-audio';
import {chamberBufferToWav} from '@/lib/chamber-audio';
import {loadCollection} from '@/lib/phrase-collection';
import {validateAcoustic} from '@/lib/acoustic-foundry';
import type {ChamberPhrase} from '@/lib/chamber-model';
import JourneyFilm from './journey-film';
import css from './journeys.module.css';

const voices=Object.entries(YARD_VOICES).filter(([key])=>key!=='original');
const lead=voices[0][0];
const errorText=(e:unknown)=>e instanceof Error?e.message:'Unable to open this performance.';
const places={exchange:'Exchange Yard',timber:'Timber Courtyard',autumn:'Autumn Court'};
const examples=[
  {id:'example',world:'exchange',label:'Through the railway'},
  {id:'example-timber',world:'timber',label:'Timber steps'},
  {id:'example-autumn',world:'autumn',label:'Roof and stone'},
] as const;
const place=(take:YardRecording)=>places[recordingWorld(take)];
const station=(take:YardRecording)=>take.launch.station.label.split(' · ')[0]+(take.version===3?' · '+WIND_STRENGTHS[take.weather.profile]+' wind toward '+take.weather.preset:'');
const description=(take:YardRecording)=>[
  place(take),station(take),take.strikes.length+' notes',take.elapsed.toFixed(2)+' s'
].join(' · ');
const entryLabel=(entry:JourneyEntry)=>[
  !entry.saved?'Temporary':'',entry.title,entry.mix&&YARD_VOICES[entry.mix.voice],description(entry.take)
].filter(Boolean).join(' · ');
function matches(entry:JourneyEntry,words:string[]){
  const text=[entryLabel(entry),entry.take.launch.station.label,YARD_VOICES[entry.mix?.captureVoice??''],
    entry.mix?'arrangement':'journey',YARD_VOICES[entry.voice??''],
    ...entry.mix?.slots.map(s=>s.yard?[s.title,description(s.yard),YARD_VOICES[s.voice],...s.yard.strikes.map(n=>n.note)].join(' '):s.phrase&&[nameOf(s.phrase),YARD_VOICES[s.voice]].join(' '))??[],
    ...entry.take.strikes.map(s=>s.note),...entry.take.strikes.map(s=>s.piece)
  ].join(' ').toLowerCase();
  return words.every(word=>text.includes(word));
}

function download(file:string,blob:Blob) {
  const link=document.createElement('a');
  const url=URL.createObjectURL(blob);
  link.href=url;link.download=file;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

type Available={samples:ChamberPhrase[];local:ChamberPhrase[];warning:string};
type Draft={id:string;mix:JourneyMix;name:string;dirty:boolean;embedded:readonly JourneySlot[]};
type Choice={key:string;phrase:ChamberPhrase};
function choices(library:Available,embedded:readonly JourneySlot[]){
  return [
    {label:'In this arrangement',items:embedded.flatMap(({phrase},i)=>phrase?[{key:'mix/'+i,phrase}]:[])},
    {label:'Your collection',items:library.local.map(phrase=>({key:'local/'+phrase.id,phrase}))},
    {label:'Bow and answer',items:library.samples.map(phrase=>({key:'sample/'+phrase.id,phrase}))},
  ];
}
const hasDynamics=(p:ChamberPhrase)=>p.acoustics?.normalSpeeds.every(v=>v!==null);
const nameOf=(p:ChamberPhrase)=>p.name.split(' · opening capture')[0];

async function loadPhrases(signal:AbortSignal):Promise<Available>{
  let storage=null;
  try{storage=window.localStorage;}catch{/* Read-only opening still works. */}
  const {value,warning}=loadCollection(storage);
  const pinned=new Set(value.pins);
  const local=value.phrases.filter(p=>p.line.performance?.impacts.length)
    .sort((a,b)=>Number(pinned.has(b.id))-Number(pinned.has(a.id)));
  try{
    const response=await fetch('/play-compose/bow-and-answer.json',{signal});
    if(!response.ok)throw Error();
    const {score}=validateAcoustic(await response.json());
    if(score.id!=='play-compose-bow-and-answer-v1'||score.sources.length!==3)throw Error();
    return {samples:score.sources,local,warning};
  }catch{return {local,samples:[],warning:warning+' Bow and answer is unavailable. Your own replies still work.'};}
}

type PickReply=(index:number,source:File|string)=>void;
function Answer({number,slot,groups,disabled,range,change,entries,choose,embedded}:{
  entries:readonly JourneyEntry[];choose:PickReply;embedded:readonly JourneySlot[];
  number:number;slot:JourneySlot;groups:{label:string;items:Choice[]}[];disabled:boolean;range:number;change:(slot:JourneySlot)=>void;
}){
  const label='Reply '+number;
  const upload=useRef<HTMLInputElement>(null);
  const source=slot.phrase;
  const saved=entries.filter(e=>!e.mix);
  const changeYard=(s:JourneySlot)=>{
    if(s.yard)change({...s,offset:slot.offset});
  };
  const options=groups.flatMap(g=>g.items);
  // Resolve by object reference, never by the recording ID alone. A portable
  // arrangement may carry a reply unrelated to a local phrase of the same ID.
  const selected=slot.yard?'current':options.find(item=>item.phrase===source)?.key??'';
  return <fieldset disabled={disabled} className={css.part}>
    <legend>{label}</legend>
    <input ref={upload} hidden type="file" aria-label={label+' journey file'} accept=".json,application/json" onChange={e=>{
      const file=e.target.files?.[0];e.target.value='';if(file)choose(number-1,file);
    }}/>
    <div className={css.pick}>
    <select aria-label={label+' phrase'} value={selected} onChange={e=>{
      const key=e.target.value;
      if(key.startsWith('yard/'))return choose(number-1,key.slice(5));
      if(key.startsWith('embedded/'))return changeYard(embedded[Number(key.slice(9))]);
      const phrase=options.find(item=>item.key===e.target.value)?.phrase??null;
      change({offset:slot.offset,lower:slot.lower,phrase,voice:phrase&&!hasDynamics(phrase)?'original-v1':slot.voice});
    }}>
      <option value="">Silent</option>
      {slot.yard&&<option value="current">{[slot.title,description(slot.yard)].filter(Boolean).join(' · ')}</option>}
      {embedded.some(s=>s.yard)&&<optgroup label="Journeys in this arrangement">
        {embedded.map((s,i)=>s.yard&&<option key={i} value={'embedded/'+i}>{[s.title,description(s.yard)].filter(Boolean).join(' · ')}</option>)}
      </optgroup>}
      {saved.length>0&&<optgroup label="Your journeys">
        {saved.map(e=><option key={e.id} value={'yard/'+e.id}>{entryLabel(e)}</option>)}
      </optgroup>}
      {groups.map(group=>group.items.length>0&&<optgroup key={group.label} label={group.label}>
        {group.items.map(({key,phrase})=><option key={key} value={key}>
          {nameOf(phrase)} · {phrase.line.performance?.impacts.length} notes
        </option>)}
      </optgroup>)}
    </select>
    <button type="button" aria-label={'Import journey into '+label} onClick={()=>upload.current?.click()}>Import</button>
    </div>
    {(source||slot.yard)&&<>
      <div className={css.pair}>
        <select value={slot.voice} aria-label={label+' voice'} onChange={e=>change({...slot,voice:e.target.value})}>
          {source&&<option value="original-v1">Recorded voice</option>}
          {voices.map(([id,label])=><option key={id} value={id} disabled={!!source&&!hasDynamics(source)}>{label}</option>)}
        </select>
        <select value={slot.lower?'low':'same'} aria-label={label+' register'} onChange={e=>change({...slot,lower:e.target.value==='low'})}>
          <option value="same">As played</option>
          <option value="low">Octave down</option>
        </select>
      </div>
      <label className={css.offset}>Launch
        <input type="range" aria-label={label+' launch time'} min={0} max={range} step={.1}
          value={slot.offset} onChange={e=>change({...slot,offset:Number(e.target.value)})}/>
        <output>{slot.offset.toFixed(1)} s</output>
      </label>
    </>}
  </fieldset>;
}

function asInput({take,voice,slots}:JourneyMix):JourneyInput{
  return {take,voice,companions:slots.filter((s):s is JourneyReply=>!!s.phrase||!!s.yard)};
}

function startingMix(take:YardRecording,voice:string,library:Available):JourneyMix{
  const slots=[
    {phrase:library.samples[1]??null,offset:2,voice:'heartwood-muted-bronze-dry-v1',lower:true},
    {phrase:library.samples[0]??null,offset:6.4,voice:'heartwood-rosewood-dry-v1',lower:false}
  ];
  // Only suggest replies that fit. Never change the contents of a saved mix.
  try{journeyPlan(asInput({take,voice,slots}));return {take,voice,slots};}
  catch{return {take,voice,slots:slots.map(s=>({...s,phrase:null}))};}
}

function Performance({draft,library,pending,edit,save,setLocked,feedback,entries,chooseReply}:{
  entries:readonly JourneyEntry[];chooseReply:PickReply;
  draft:Draft;library:Available;pending:boolean;edit:(patch:Partial<Pick<Draft,'name'|'mix'>>)=>void;
  save:(portable:boolean)=>void;setLocked:(busy:boolean)=>void;feedback:string;
}){
  const {take,voice,slots,captureVoice}=draft.mix;
  const groups=useMemo(()=>choices(library,draft.embedded),[library,draft.embedded]);
  const [status,setStatus]=useState('idle');
  const [notice,setNotice]=useState('');
  const screen=useRef<HTMLElement|null>(null);
  const player=useRef<ReturnType<typeof journeyPlayer>|null>(null);
  const request=useRef<AbortController|null>(null);
  const busy=['opening','playing','rendering','exporting','filming'].includes(status);
  const clock=useCallback(()=>player.current?.elapsed()??null,[]);
  const mix=useMemo(()=>asInput(draft.mix),[draft.mix]);
  const summary=useMemo(()=>{
    try{return {plan:journeyPlan(mix),error:''};}catch(e){return {error:errorText(e),plan:null};}
  },[mix]);
  useEffect(()=>{
    function halt(){
      request.current?.abort();request.current=null;
      player.current?.dispose();player.current=null;
    }
    function leave(){
      halt();setLocked(false);setStatus('idle');setNotice('Playback stopped. Press Play when ready.');
    }
    const visibility=()=>{if(document.hidden&&request.current)leave();};
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',leave);
    return ()=>{
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',leave);
      halt();
    };
  },[setLocked]);
  function stop(message='Stopped.'){
    request.current?.abort();request.current=null;
    player.current?.dispose();player.current=null;
    setLocked(false);setStatus('idle');setNotice(message);
  }
  const exported=useRef<{mix:JourneyInput;buffer:AudioBuffer}|null>(null);
  async function play(kind:'listen'|'wav'|'film'='listen'){
    const listen=kind==='listen';
    if(!summary.plan||request.current)return;
    const next=request.current=new AbortController();
    setLocked(true);setStatus(listen?'opening':kind==='film'?'filming':'exporting');setNotice(kind==='film'?'Preparing sound and Film…':'');
    try{
      if(listen){
        screen.current?.scrollIntoView({block:'start'});
        const audio=player.current=journeyPlayer(({status,detail})=>{
          if(request.current!==next)return;
          if(status==='playing')setStatus('playing');
          if(['finished','unavailable','interrupted'].includes(status))stop(status==='finished'?'Performance finished.':detail);
        });
        const ok=await audio.prepare();
        if(next.signal.aborted)return;
        if(!ok)throw Error('Sound could not start. Check audio access and try again.');
      }
      if(exported.current?.mix!==mix){
        if(listen)setStatus('rendering');
        const {buffer}=await renderJourney(mix,{signal:next.signal});
        if(next.signal.aborted)return;
        exported.current={mix,buffer};
      }
      const buffer=exported.current.buffer;
      if(kind==='film'){
        const {exportFilm}=await import('./export-film');
        if(next.signal.aborted)return;
        const {blob,ext}=await exportFilm(mix,buffer,draft.name,next.signal,percent=>{
          if(!next.signal.aborted)setNotice('Making Film · '+percent+'% · Keep this tab open.');
        });
        if(next.signal.aborted)return;
        const file=draft.name.trim().replace(/[^a-zA-Z0-9_-]+/g,'-')||'journey';
        download(file+'.'+ext,blob);
        stop('Film prepared · 720p '+ext.toUpperCase()+' with stereo sound.');
      }else if(kind==='wav'){
        const bytes=chamberBufferToWav(buffer);
        download('journey.wav',new Blob([new Uint8Array(bytes)],{type:'audio/wav'}));
        stop('Stereo WAV prepared with full tails.');
      }else if(!player.current?.play(buffer)&&!next.signal.aborted)throw Error('Unable to start this recording.');
    }catch(e){if(!next.signal.aborted)stop(errorText(e));}
  }
  function changeVoice(next:string){
    edit({mix:{...draft.mix,voice:next}});setNotice('');
  }
  return <div className={css.performance}>
    <section ref={screen} className={css.screen} aria-label="Performance Film">
      <div className={css.transport}>
        <button type="button" className={css.play} onClick={()=>busy?stop():void play()} disabled={pending||(!busy&&!summary.plan)}>
          {busy?status==='playing'?'Stop':'Cancel':'Play journey'}
        </button>
        <button type="button" disabled={pending||!summary.plan||busy} onClick={()=>void play('film')}>Export Film</button>
        <button type="button" disabled={pending||!summary.plan||busy} onClick={()=>void play('wav')}>Export WAV</button>
        {summary.plan&&<span>{summary.plan.attacks} notes · {summary.plan.duration.toFixed(1)} s with tails</span>}
      </div>
      <p className={css.status} role="status">{summary.error||(busy?status==='filming'?notice:status==='playing'?'Playing · sound and Film share one clock.':'Rendering the full performance…':notice||'Choose a journey or a Counterline phrase for each reply. Export Film saves video with sound.')}</p>
      <JourneyFilm take={take} companions={mix.companions} clock={clock} playing={status==='playing'}/>
    </section>
    <section className={css.mix} aria-label="Arrangement">
      <fieldset className={css.part} disabled={pending||busy}>
        <legend>{place(take)} · lead</legend>
        <select value={voice} aria-label="Lead voice" onChange={e=>changeVoice(e.target.value)}>
          {voices.map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select>
        {captureVoice&&<p className={css.original}>
          {captureVoice==='original'?'Recorded with yard sounds':'Recorded in '+YARD_VOICES[captureVoice]}
          {captureVoice!=='original'&&voice!==captureVoice&&
            <button type="button" onClick={()=>changeVoice(captureVoice)}>Restore voice</button>}
        </p>}
        <div className={css.notes}>{take.strikes.map(s=>s.note).join('  ')}</div>
      </fieldset>
      {slots.map((slot,i)=><Answer key={i} slot={slot} groups={groups} number={i+1} entries={entries} choose={(i,f)=>{setNotice('');chooseReply(i,f);}} embedded={draft.embedded} disabled={pending||busy}
        range={Math.min(60,Math.max(10,Math.ceil(take.elapsed)+2,Math.ceil(slot.offset)))}
        change={s=>{
          setNotice('');
          edit({mix:{...draft.mix,slots:slots.map((old,j)=>i===j?s:old)}});
        }}/>)}
      <fieldset className={css.save} disabled={pending||busy}>
        <legend>Arrangement{draft.dirty?' · Unsaved changes':''}</legend>
        <input aria-label="Arrangement name" placeholder="Name this arrangement" value={draft.name}
          maxLength={VAULT_LIMITS.title} onChange={e=>edit({name:e.target.value})}/>
        <div>
          <button disabled={!summary.plan||!draft.name.trim()} onClick={()=>save(false)}>Save arrangement</button>
          <button disabled={!summary.plan||!draft.name.trim()} onClick={()=>save(true)}>Download arrangement</button>
        </div>
        <p className={feedback?css.notice:undefined} role="status">
          {feedback||summary.error||'Save a copy here or download a file with the lead, both replies and all settings.'}
        </p>
      </fieldset>
    </section>
  </div>;
}

function downloadJson(file:string,text:string){
  download(file+'.json',new Blob([text],{type:'application/json'}));
}
function pointTo(id:string,voice?:string|null){
  const url=new URL(window.location.href);
  const example=examples.find(e=>e.id===id);
  url.search=new URLSearchParams(example?{world:example.world}:{take:id}).toString();
  if(voice)url.searchParams.set('voice',voice);
  window.history.replaceState(window.history.state,'',url);
}

export default function Journeys(){
  const [library,setLibrary]=useState<Available|null>(null);
  const [vault,setVault]=useState<JourneyVault|null>(null);
  const [draft,setDraft]=useState<Draft|null>(null);
  const [pending,setPending]=useState(true);
  const [locked,setLocked]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [rejected,setRejected]=useState('');
  const [query,setQuery]=useState('');
  const upload=useRef<HTMLInputElement>(null);
  const samples=useRef(new Map<string,YardRecording>());

  const open=useCallback(async (source:string|File,store:JourneyVault,phrases:Available,signal?:AbortSignal,requested?:string|null)=>{
    setPending(true);setError('');setMessage('');setRejected('');
    try{
      const example=examples.find(e=>e.id===source);
      let entry:JourneyEntry|null=null;
      let take:YardRecording;
      if(example){
        take=samples.current.get(example.id)??await exampleYardRecording(example.world);
        samples.current.set(example.id,take);
      }else{
        if(typeof source!=='string'){
          if(source.size>VAULT_LIMITS.file)throw Error('Choose a journey or arrangement up to 4 MB.');
          entry=await store.importFile(await source.text());
        }else{
          if(!store.entries().some(e=>e.id===source))throw Error('Journey unavailable here. Import its file or choose an example.');
          entry=await store.open(source);
        }
        take=entry.take;
      }
      if(signal?.aborted)return;
      const id=entry?.id??example!.id;
      const voice=voices.find(([v])=>v===requested)?.[0]??voices.find(([v])=>v===entry?.voice)?.[0]??lead;
      const mix=entry?.mix??{
        ...startingMix(take,voice,entry?{...phrases,samples:[]}:phrases),
        ...(entry?.voice?{captureVoice:entry.voice}:{})
      };
      const name=entry?.title||example?.label||[place(take),station(take)].join(' · ');
      setDraft({id,name,mix,dirty:false,embedded:entry?.mix?.slots??[]});
      setQuery('');
      if(typeof source!=='string')setMessage(entry?.saved?'Imported and ready to play.':'Opened for this visit only. Keep your file.');
      pointTo(id,entry?.mix?null:requested);
    }catch(e){
      if(!signal?.aborted){
        const failed=store.entries().find(t=>t.id===source);
        if(failed)setRejected(failed.id);
        setError(errorText(e)+(failed?' The saved recording remains unchanged.':''));
      }
    }
    finally{if(!signal?.aborted)setPending(false);}
  },[]);

  useEffect(()=>{
    const abort=new AbortController();
    const params=new URLSearchParams(window.location.search);
    void Promise.all([openJourneyVault(),loadPhrases(abort.signal)]).then(([store,data])=>{
      if(abort.signal.aborted)return;
      setVault(store);setLibrary(data);
      const sample=examples.find(e=>e.world===params.get('world'));
      void open(params.get('take')??sample?.id??store.entries().at(0)?.id??examples[0].id,store,data,abort.signal,params.get('voice'));
    }).catch(e=>{if(!abort.signal.aborted){setError(errorText(e));setPending(false);}});
    return ()=>abort.abort();
  },[open]);

  const entries=vault?.entries()??[];
  const current=entries.find(e=>e.id===draft?.id);
  const temporary=entries.some(e=>!e.saved);
  const warnOnLeave=Boolean(draft?.dirty||temporary);
  useEffect(()=>{
    if(!warnOnLeave)return;
    function warn(event:BeforeUnloadEvent){event.preventDefault();event.returnValue=true;}
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[warnOnLeave]);
  const blocked=pending||locked;
  function choose(source:string|File){
    if(blocked||!vault||!library)return;
    if(draft?.dirty&&!window.confirm('Leave your unsaved arrangement and open another?'))return;
    void open(source,vault,library);
  }
  async function chooseReply(index:number,source:string|File){
    if(blocked||!vault||!draft)return;
    setPending(true);setError('');setMessage('');
    try{
      let entry:JourneyEntry;
      if(typeof source==='string')entry=await vault.open(source);
      else{
        if(source.size>VAULT_LIMITS.file)throw Error('Choose a journey up to 4 MB.');
        const text=await source.text();
        if(JSON.parse(text)?.format==='rail-golf-journey-arrangement')
          throw Error('Open a full arrangement with Import file above. Here, choose a single journey.');
        entry=await vault.importFile(text);
      }
      const voice=voices.find(([id])=>id===entry.voice)?.[0]??lead;
      const slot:JourneySlot={yard:entry.take,phrase:null,voice,offset:draft.mix.slots[index].offset,lower:false,
        title:entry.title,...(entry.voice?{captureVoice:entry.voice}:{})};
      const slots=draft.mix.slots.map((old,i)=>i===index?slot:old);
      setDraft({...draft,dirty:true,mix:{...draft.mix,slots}});
      setMessage('Reply '+(index+1)+' · '+description(entry.take)+(entry.saved?'':' · Temporary. Download your arrangement.'));
    }catch(e){setError(errorText(e));}
    finally{setPending(false);}
  }
  async function save(portable:boolean){
    if(blocked||!draft||!vault)return;
    setError('');setMessage('');setPending(true);
    try{
      const title=draft.name.trim();
      if(portable){
        downloadJson('rail-golf-arrangement',arrangementFile(title,draft.mix));
        setMessage('Arrangement file prepared with all recordings.');
        return;
      }
      const entry=await vault.save(title,draft.mix);
      setDraft({id:entry.id,name:entry.title,mix:entry.mix!,embedded:entry.mix!.slots,dirty:false});
      setQuery('');setRejected('');pointTo(entry.id);
      setMessage(entry.saved?'Arrangement saved in this browser.':'Temporary copy only. Download this arrangement before leaving.');
    }catch(e){setError(errorText(e));}
    finally{setPending(false);}
  }
  async function rename(){
    if(blocked||!current||!vault||!draft)return;
    const name=window.prompt('Name this saved '+(current.mix?'arrangement':'journey'),current.title||draft.name)?.trim();
    if(!name||name===current.title)return;
    setPending(true);setError('');setMessage('');
    try{
      const entry=await vault.rename(current.id,name);
      setDraft({...draft,id:entry.id,name:draft.dirty?draft.name:entry.title});setQuery('');pointTo(entry.id);
    }catch(e){setError(errorText(e));}
    finally{setPending(false);}
  }
  async function remove(){
    if(blocked||!vault||!library||!current)return;
    if(!window.confirm('Remove this '+(current.mix?'arrangement':'journey')+' from this browser?'+
      (draft?.dirty?' Your unsaved changes will also be lost.':'')))return;
    setError('');setPending(true);
    try{
      await vault.remove(current.id);
      setDraft(null);
      await open(examples[0].id,vault,library);
    }catch(e){setError(errorText(e));setPending(false);}
  }
  const words=query.trim().toLowerCase().split(/\s+/);
  const results=query.trim()?entries.filter(entry=>matches(entry,words)):entries;
  const groups=[
    {label:'Saved arrangements',items:results.filter(e=>e.mix)},
    {label:'Collected journeys',items:results.filter(e=>!e.mix&&!e.legacy)},
    {label:'Earlier Exchange journeys · read only',items:results.filter(e=>e.legacy)}
  ];
  // Two saves with the same title may differ only in their reply settings.
  // Stable newest-first numbering keeps them distinct even during a search.
  const number=new Map(entries.map((entry,index)=>[entry.id,index+1]));
  const used=entries.filter(e=>e.saved&&!e.legacy).length;
  const size=vault?.bytes()??0;
  function downloadLead(){
    if(!draft||!vault)return;
    try{
      const {take,captureVoice}=draft.mix;
      const json=current&&!current.mix?vault.file(current.id):
        captureVoice?journeyFile(take,captureVoice):JSON.stringify(take);
      downloadJson(recordingWorld(take)+'-journey',json);
    }catch(e){setError(errorText(e));}
  }
  const warning=[error,vault?.warning(),library?.warning].filter(Boolean).join(' ');
  return <main className={css.page}>
    <div className={css.frame}>
      <nav aria-label="Music destinations">
        <Link href="/" prefetch={false} onNavigate={event=>{
          if(warnOnLeave&&!window.confirm('Leave Journeys? Temporary items and unsaved changes will be lost.'))event.preventDefault();
        }}>← Rail Golf</Link>
        <a href="/counterline">Discover</a><a href="/counterline/sextets">Three sextets</a><a href="/counterline/six-lines">Six Lines · Exchange Yard</a><a href="/counterline/studio#phrase-library">Import phrases</a><a href="/counterline/studio">Studio</a>
      </nav>
      <header>
        <div><p>Counterline · Performance Film</p><h1>Journeys</h1></div>
        <div className={css.shoot}>
          <p>Record a lead</p>
          <a href="/counterline/resonance/timber">Timber<span> Courtyard</span></a>
          <a href="/counterline/resonance">Exchange<span> Yard</span></a>
          <a href="/counterline/resonance/autumn">Autumn<span> Court</span></a>
        </div>
      </header>
      <section className={css.shelf} aria-label="Saved journeys">
        <label className={css.search}>Search saved{query.trim()?' · '+results.length:''}
          <input type="search" aria-label="Search journeys" placeholder="Name, place, note…" value={query}
            onChange={e=>setQuery(e.target.value)}/>
        </label>
        <label>Journey
          <select aria-label="Journey" disabled={blocked} value={draft?.id??''} onChange={e=>choose(e.target.value)}>
            {!draft&&<option value="" disabled>{pending?'Opening…':'Choose a journey'}</option>}
            {current&&!results.includes(current)&&<option disabled value={current.id}>Current · {entryLabel(current)}</option>}
            {groups.map(group=>group.items.length>0&&<optgroup key={group.label} label={group.label}>
              {group.items.map(entry=><option key={entry.id} value={entry.id}>{number.get(entry.id)} · {entryLabel(entry)}</option>)}
            </optgroup>)}
            <optgroup label="Examples">
              {examples.map(e=><option key={e.id} value={e.id}>{places[e.world]} · {e.label}</option>)}
            </optgroup>
          </select>
        </label>
        <input ref={upload} type="file" hidden accept=".json,application/json" aria-label="Journey file" disabled={blocked} onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';if(file)choose(file);
        }}/>
        <button onClick={()=>upload.current?.click()} disabled={blocked}>Import file</button>
        <button disabled={blocked||!draft} onClick={downloadLead}>Download journey</button>
        {current&&!current.legacy&&<>
          <button disabled={blocked} onClick={rename}>Rename</button>
          <button disabled={blocked} onClick={remove}>Remove</button>
        </>}
        <div className={css.meter}>
          <span>{used} / {VAULT_LIMITS.entries} saved{temporary?' · '+entries.filter(e=>!e.saved).length+' temporary':''} · {(size/1e6).toFixed(2)} / {VAULT_LIMITS.bytes/1e6} MB</span>
          <span>Import file opens a lead or an arrangement. Use Import beside a reply to keep your lead.</span>
        </div>
      </section>
      {warning&&<p role="alert" className={css.warning}>{warning}</p>}
      {rejected&&vault&&<section className={css.shelf} aria-label="Unverified recording">
        <button disabled={blocked} onClick={()=>{
          try{downloadJson('unverified-journey',vault.file(rejected));}catch(e){setError(errorText(e));}
        }}>Download unverified recording</button>
      </section>}
      {pending&&<p className={css.pending} role="status">Checking the recorded flight…</p>}
      {draft&&library&&<Performance key={draft.id} draft={draft} entries={entries} chooseReply={chooseReply} library={library} pending={pending} feedback={error||message}
        edit={patch=>{setMessage('');setError('');setDraft({...draft,...patch,dirty:true});}} save={save} setLocked={setLocked}/>}
    </div>
  </main>;
}
