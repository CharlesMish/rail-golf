'use client';

import Link from 'next/link';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createYardShelf,exampleYardRecording,verifyYardRecording,YARD_LIMITS,type YardRecording,type YardShelf} from '@/lib/yard-recording';
import {YARD_VOICES} from '@/lib/yard-music-audio';
import {journeyPlan,renderJourney,journeyPlayer,type JourneyReply,type JourneyInput} from '@/lib/journey-audio';
import {chamberBufferToWav} from '@/lib/chamber-audio';
import {loadCollection} from '@/lib/phrase-collection';
import {validateAcoustic} from '@/lib/acoustic-foundry';
import type {ChamberPhrase} from '@/lib/chamber-model';
import JourneyFilm from './journey-film';
import css from './journeys.module.css';

const voices=Object.entries(YARD_VOICES).filter(([key])=>key!=='original');
const lead=voices[0][0];
const errorText=(e:unknown)=>e instanceof Error?e.message:'Unable to open this performance.';
const title=(take:YardRecording)=>[
  take.setup.carriageMode==='forecourt'?'Forecourt':'Freight',
  take.strikes.length+' notes',take.elapsed.toFixed(2)+' s'
].join(' · ');
function download(file:string,blob:Blob) {
  const link=document.createElement('a');
  const url=URL.createObjectURL(blob);
  link.href=url;link.download=file;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

type Available={samples:ChamberPhrase[];local:ChamberPhrase[];warning:string};
type Slot={key:string;offset:number;voice:string;lower:boolean};
const keyOf=(p:ChamberPhrase,bundled:boolean)=>(bundled?'sample/':'local/')+p.id;
const findPhrase=(library:Available,key:string)=>library.local.find(p=>keyOf(p,false)===key)??library.samples.find(p=>keyOf(p,true)===key);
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

function Answer({number,slot,library,disabled,range,change}:{
  number:number;slot:Slot;library:Available;disabled:boolean;range:number;change:(slot:Slot)=>void;
}){
  const label='Reply '+number;
  const source=findPhrase(library,slot.key);
  const row=(p:ChamberPhrase,sample:boolean)=><option key={p.id} value={keyOf(p,sample)}>
    {nameOf(p)} · {p.line.performance?.impacts.length} notes
  </option>;
  return <fieldset disabled={disabled} className={css.part}>
    <legend>{label}</legend>
    <select aria-label={label+' phrase'} value={slot.key} onChange={e=>{
      const key=e.target.value,p=findPhrase(library,key);
      change({...slot,key,voice:p&&!hasDynamics(p)?'original-v1':slot.voice});
    }}>
      <option value="">Silent</option>
      {library.local.length>0&&<optgroup label="Your collection">{library.local.map(p=>row(p,false))}</optgroup>}
      <optgroup label="Bow and answer">{library.samples.map(p=>row(p,true))}</optgroup>
    </select>
    {source&&<>
      <div className={css.pair}>
        <select value={slot.voice} aria-label={label+' voice'} onChange={e=>change({...slot,voice:e.target.value})}>
          <option value="original-v1">Recorded voice</option>
          {voices.map(([id,label])=><option key={id} value={id} disabled={!hasDynamics(source)}>{label}</option>)}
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

function Performance({take,library,initialVoice,setLocked}:{
  take:YardRecording;library:Available;initialVoice:string;setLocked:(busy:boolean)=>void;
}){
  const [voice,setVoice]=useState(initialVoice);
  const [slots,setSlots]=useState<Slot[]>(()=>[
    {key:library.samples[1]?keyOf(library.samples[1],true):'',offset:2,voice:'heartwood-muted-bronze-dry-v1',lower:true},
    {key:library.samples[0]?keyOf(library.samples[0],true):'',offset:6.4,voice:'heartwood-rosewood-dry-v1',lower:false}
  ]);
  const [status,setStatus]=useState('idle');
  const [notice,setNotice]=useState('');
  const screen=useRef<HTMLElement|null>(null);
  const player=useRef<ReturnType<typeof journeyPlayer>|null>(null);
  const request=useRef<AbortController|null>(null);
  const busy=['opening','playing','rendering','exporting'].includes(status);
  const clock=useCallback(()=>player.current?.elapsed()??null,[]);
  const mix=useMemo<JourneyInput>(()=>{
    const companions:JourneyReply[]=[];
    for(const slot of slots){
      const phrase=findPhrase(library,slot.key);
      if(phrase)companions.push({phrase,offset:slot.offset,lower:slot.lower,voice:slot.voice});
    }
    return {take,voice,companions};
  },[slots,voice,library,take]);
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
  async function play(wav=false){
    if(!summary.plan||request.current)return;
    const next=request.current=new AbortController();
    setLocked(true);setStatus(wav?'exporting':'opening');setNotice('');
    try{
      if(!wav){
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
        if(!wav)setStatus('rendering');
        const {buffer}=await renderJourney(mix,{signal:next.signal});
        if(next.signal.aborted)return;
        exported.current={mix,buffer};
      }
      const buffer=exported.current.buffer;
      if(wav){
        const bytes=chamberBufferToWav(buffer);
        download('journey.wav',new Blob([new Uint8Array(bytes)],{type:'audio/wav'}));
        stop('Stereo WAV prepared with full tails.');
      }else if(!player.current?.play(buffer)&&!next.signal.aborted)throw Error('Unable to start this recording.');
    }catch(e){if(!next.signal.aborted)stop(errorText(e));}
  }
  return <div className={css.performance}>
    <section ref={screen} className={css.screen} aria-label="Performance Film">
      <div className={css.transport}>
        <button type="button" className={css.play} onClick={()=>busy?stop():void play()} disabled={!busy&&!summary.plan}>
          {busy?status==='playing'?'Stop':'Cancel':'Play journey'}
        </button>
        <button type="button" disabled={!summary.plan||busy} onClick={()=>void play(true)}>Export WAV</button>
        {summary.plan&&<span>{summary.plan.attacks} notes · {summary.plan.duration.toFixed(1)} s with tails</span>}
      </div>
      <p className={css.status} role="status">{summary.error||(busy?status==='playing'?'Playing · sound and Film share one clock.':'Rendering the full performance…':notice||'The yard leads. Move each reply to find a different conversation.')}</p>
      <JourneyFilm take={take} companions={mix.companions} clock={clock} playing={status==='playing'}/>
    </section>
    <section className={css.mix} aria-label="Arrangement">
      <fieldset className={css.part} disabled={busy}>
        <legend>Exchange Yard · lead</legend>
        <select value={voice} aria-label="Lead voice" onChange={e=>{setVoice(e.target.value);setNotice('');}}>
          {voices.map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select>
        <div className={css.notes}>{take.strikes.map(s=>s.note).join('  ')}</div>
      </fieldset>
      {slots.map((slot,i)=><Answer key={i} slot={slot} library={library} number={i+1} disabled={busy}
        range={Math.max(10,Math.ceil(take.elapsed)+2)}
        change={s=>{setNotice('');setSlots(slots.map((old,j)=>i===j?s:old));}}/>)}
      <p>{library.local.length?library.local.length+' playable phrases in your collection.':'Play with the recorded examples or collect a reply in Counterline.'} Changing journeys or leaving resets your arrangement. Export WAV to keep the mix.</p>
    </section>
  </div>;
}

const example='example';
export default function Journeys(){
  const [library,setLibrary]=useState<Available|null>(null);
  const [shelf,setShelf]=useState<YardShelf|null>(null);
  const [selected,setSelected]=useState(example);
  const [take,setTake]=useState<YardRecording|null>(null);
  const [initialVoice,setInitialVoice]=useState(lead);
  const [pending,setPending]=useState(true);
  const [locked,setLocked]=useState(false);
  const [message,setMessage]=useState('');
  const [rejected,setRejected]=useState<YardRecording|null>(null);
  const upload=useRef<HTMLInputElement>(null);
  const exampleTake=useRef<YardRecording|null>(null);

  const open=useCallback(async (source:string|File,store:YardShelf,signal?:AbortSignal)=>{
    setPending(true);setMessage('');setRejected(null);
    try{
      let recording:YardRecording;
      if(typeof source!=='string'){
        if(source.size>YARD_LIMITS.bytes)throw Error('Choose an Exchange journey smaller than 1.2 MB.');
        recording=await store.importFile(await source.text());
      }else if(source===example){
        recording=exampleTake.current??=await exampleYardRecording();
      }else{
        const found=store.entries().find(t=>t.id===source);
        if(!found)throw Error('Journey unavailable on this device. Open a saved journey file or try the example.');
        recording=await verifyYardRecording(found);
      }
      if(signal?.aborted)return;
      setSelected(source===example?example:recording.id);setTake(recording);
    }catch(e){
      if(!signal?.aborted){
        const failed=store.entries().find(t=>t.id===source);
        if(failed)setRejected(failed);
        setMessage(errorText(e)+(failed?' The saved recording remains unchanged.':''));
      }
    }
    finally{if(!signal?.aborted)setPending(false);}
  },[]);

  useEffect(()=>{
    const abort=new AbortController();
    const params=new URLSearchParams(window.location.search);
    const store=createYardShelf();
    const requested=params.get('voice');
    void loadPhrases(abort.signal).then(data=>{
      if(abort.signal.aborted)return;
      setShelf(store);setLibrary(data);
      setInitialVoice(voices.find(([id])=>id===requested)?.[0]??lead);
      void open(params.get('take')??store.entries().at(0)?.id??example,store,abort.signal);
    });
    return ()=>abort.abort();
  },[open]);

  const entries=shelf?.entries()??[];
  const blocked=pending||locked;
  function remove(){
    if(!shelf||!take||selected===example||!window.confirm('Remove this saved journey from this browser?'))return;
    try{shelf.remove(take.id);setTake(null);void open(example,shelf);}
    catch(e){setMessage(errorText(e));}
  }
  return <main className={css.page}>
    <div className={css.frame}>
      <nav aria-label="Music destinations">
        <Link href="/" prefetch={false}>← Rail Golf</Link><a href="/counterline/resonance">Resonance</a>
        <a href="/counterline">Discover</a><a href="/counterline/studio">Studio</a>
      </nav>
      <header>
        <div><p>Counterline · Performance Film</p><h1>Journeys</h1></div>
        <a className={css.shoot} href="/counterline/resonance">Shoot in Exchange Yard →</a>
      </header>
      <section className={css.shelf} aria-label="Saved journeys">
        <label>Journey · {entries.length} / {YARD_LIMITS.entries} on shelf
          <select aria-label="Journey" disabled={blocked} value={take?selected:''}
            onChange={e=>shelf&&void open(e.target.value,shelf)}>
            {!take&&<option value="" disabled>{pending?'Opening…':'Choose a journey'}</option>}
            <option value={example}>Example · Through the railway</option>
            {entries.map((recording,i)=><option key={recording.id} value={recording.id}>{i+1} · {title(recording)}</option>)}
          </select>
        </label>
        <input ref={upload} type="file" hidden accept=".json,application/json" aria-label="Journey file" disabled={blocked} onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';if(file&&shelf)void open(file,shelf);
        }}/>
        <button onClick={()=>upload.current?.click()} disabled={blocked}>Import journey</button>
        <button disabled={blocked||!take} onClick={()=>take&&download('exchange-journey.json',new Blob([JSON.stringify(take)],{type:'application/json'}))}>Download journey</button>
        {take&&selected!==example&&<button disabled={blocked} onClick={remove}>Remove</button>}
      </section>
      {(message||shelf?.warning()||library?.warning)&&<p role="alert" className={css.warning}>{[message,shelf?.warning(),library?.warning].filter(Boolean).join(' ')}</p>}
      {rejected&&<section className={css.shelf} aria-label="Unverified recording">
        <button disabled={blocked} onClick={()=>download('unverified-journey.json',new Blob([JSON.stringify(rejected)],{type:'application/json'}))}>Download unverified recording</button>
      </section>}
      {pending&&<p className={css.pending} role="status">Checking the recorded flight…</p>}
      <div hidden={pending}>{take&&library&&
        <Performance key={take.id} take={take} library={library} initialVoice={initialVoice} setLocked={setLocked}/>}</div>
    </div>
  </main>;
}
