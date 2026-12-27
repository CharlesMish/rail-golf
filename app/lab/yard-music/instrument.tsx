'use client';
import {WIND_STRENGTHS} from '@/lib/autumn-wind';
import {useEffect,useState,useSyncExternalStore} from 'react';
import SpatialLab from '../spatial-lab';
import {createYardStudy,type YardStudy} from '@/lib/yard-music';
import {YARD_VOICES,yardCompanions,type YardCompanion} from '@/lib/yard-music-audio';
import type {YardRecording,YardWorld} from '@/lib/yard-recording';
import {openJourneyVault,journeyFile} from '@/lib/journey-vault';
import css from './study.module.css';
import court from '../tile-court/court.module.css';

const yards={
  exchange:{title:'Exchange',path:'',hint:'Roofs sing high, walls in the middle, foundations low. Listen for a return.'},
  autumn:{title:'Autumn',path:'/autumn',hint:'The stone terraces ring low. Each tier of swept tiles has a higher note.'},
  timber:{title:'Timber',path:'/timber',hint:'Listen for the three descending treads. Try the banks for an answer.'},
};

function download(filename:string,text:string){
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  link.href=url;
  link.download=filename+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function CollectJourney({take,voice,original,world}:{take:YardRecording;voice:string;original:string;world:YardWorld}){
  const [id,setId]=useState('');
  const [busy,setBusy]=useState(false);
  const [duplicate,setDuplicate]=useState(false);
  const [warning,setWarning]=useState('');
  async function collect(){
    setBusy(true);
    try{
      const library=await openJourneyVault();
      const entry=await library.collect(take,original);
      if(entry.saved){
        setId(entry.id);
        setDuplicate(entry.voice!==original);
      }
      setWarning(library.warning()||(!entry.saved?'Local storage unavailable.':''));
    }catch(error){setWarning(error instanceof Error?error.message:'Unable to save.');}
    finally{setBusy(false);}
  }
  function saveFile(){
    try{download(world+'-journey',journeyFile(take,original));}
    catch{download(world+'-raw',JSON.stringify(take));setWarning('Downloaded the physical recording alone.');}
  }
  const query=new URLSearchParams({take:id});
  if(voice!=='original')query.set('voice',voice);
  return <div className={css.collect}>
    {id?<a href={'/counterline/journeys?'+query}>Collected · Arrange &amp; watch →</a>:
      <button disabled={busy} onClick={collect}>{busy?'Saving…':'Collect journey'}</button>}
    {id&&world==='exchange'&&<a href={'/counterline/six-lines?new=1#take='+encodeURIComponent(id)}>Arrange in Six Lines →</a>}
    {duplicate&&<p>This line is already in Journeys. Its earlier voice information stays intact. Download this take to keep the new choice.</p>}
    {warning&&<p role="alert">{warning} {!id&&<>Download this journey and open the file in <a href="/counterline/journeys">Journeys</a>.</>}</p>}
    <button onClick={saveFile}>Download journey</button>
  </div>;
}

function Compare({study,voice,count,enabled}:{study:YardStudy;voice:string;count:number;enabled:boolean}){
  const [part,setPart]=useState<'opening'|'cluster'|'whole'>('opening');
  return <details className={css.compare}>
    <summary>Compare voices</summary>
    <label className={css.row}>Listen to
      <select aria-label="Listening window" value={part} onChange={e=>{study.stop();setPart(e.target.value as typeof part);}}>
        <option value="opening">First note</option>
        {count>1&&<option value="cluster">{count>4?'Closest four':count+' notes'}</option>}
        <option value="whole">Whole take</option>
      </select>
    </label>
    <p>Tap a voice to hear the same strikes solo. Listen for the first tap, then for how long the note rings.</p>
    <div className={css.voices}>
      {Object.entries(YARD_VOICES).filter(([key])=>key!=='original').map(([key,name])=>
        <button type="button" aria-pressed={voice===key} disabled={!enabled} key={key} onClick={()=>study.compare(key,part)}>{name}</button>)}
    </div>
  </details>;
}

export function Instrument({study,world}:{study:YardStudy;world:YardWorld}){
  const {live,playing,voice,captureVoice,capture,recording,strikes,enabled,notice,skipped}=useSyncExternalStore(study.subscribe,study.getSnapshot,study.getSnapshot);
  const [companions,setCompanions]=useState<YardCompanion[]>([]);
  const [failed,setFailed]=useState(false);
  const [choice,setChoice]=useState(-1);
  const [delay,setDelay]=useState(1.5);
  const playable=Boolean(capture&&strikes.length);
  const pitched=voice!=='original';
  const last=strikes.at(-1);
  const place=(name:string)=>name.replace(/^maintenance-pier-.+/,'canopy pier')
    .replace(/^courtyard-(.+?)(?:-\d+)?$/,'$1').replace(/^(step|bank)-([abc])/,(_,feature,letter)=>feature+' '+letter.toUpperCase())
    .replaceAll('-',' ');
  const width=capture?.elapsed??Math.max(4,(last?.time??0)+.3);
  const offset=Math.min(delay,Math.floor(width*10)/10);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/play-compose/bow-and-answer.json',{signal:controller.signal}).then(r=>r.json()).then(data=>{
      if(!controller.signal.aborted)setCompanions(yardCompanions(data));
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[]);
  return <section className={css.panel} aria-label="Yard music">
    <div className={css.head}>
      <strong>{live?'Recording':playing?'Playing':capture?'Last take':'Live voice'}</strong>
      <span>{strikes.length} {strikes.length===1?'note':'notes'}{capture&&' · '+capture.elapsed.toFixed(2)+' s'}</span>
    </div>
    {!live&&world==='autumn'&&recording&&<p>Recorded in {recording.version===3?WIND_STRENGTHS[recording.weather.profile].toLowerCase()+' wind toward '+recording.weather.preset:'still air'}.</p>}
    {strikes.length>0&&<>
      <div className={css.roll} role="img" aria-label={strikes.map(s=>s.note).join(' ')}>
        {strikes.map((strike,i)=><i key={i} style={{left:100*strike.time/width+'%',bottom:4+88*(strike.midi-48)/33+'%'}}/>)}
      </div>
      <div className={css.strikes}>{live&&last?<><b>{last.note}</b> · {place(last.piece)} · {last.time.toFixed(2)} s</>:
        strikes.map(s=>s.note).join('  ')}</div>
    </>}
    {!live&&<>
      <label className={css.row}>Voice
        <select value={voice} aria-label="Yard voice" onChange={e=>study.select(e.target.value)}>
          {Object.entries(YARD_VOICES).map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {!playable&&<p>{pitched?yards[world].hint:'Only the ordinary yard sounds. Switch voices after a shot to hear its notes.'}</p>}
      {playable&&capture&&<>
        {pitched&&companions.length>0&&<>
          <label className={css.row}>Replay with
            <select aria-label="Replay with" value={choice} disabled={playing} onChange={e=>setChoice(Number(e.target.value))}>
              <option value={-1}>Solo</option>
              {companions.map((c,i)=><option value={i} key={c.name}>{c.name}</option>)}
            </select>
          </label>
          {choice>=0&&<>
            <label className={css.row}>Companion starts <output>{offset.toFixed(1)} s</output></label>
            <input type="range" aria-label="Companion start" min={0} max={Math.floor(width*10)/10} step={.1} value={offset} disabled={playing} onChange={e=>setDelay(Number(e.target.value))}/>
          </>}
        </>}
        {failed&&<p>Companions unavailable. Solo playback is still here.</p>}
        {pitched?<button className={css.play} disabled={!enabled} onClick={()=>playing?study.stop():study.play(companions[choice]??null,offset)}>
          {playing?'Stop playback':choice<0?'Play take':'Play together'}
        </button>:<p>Choose a pitched voice to hear the recorded line.</p>}
        {recording?<CollectJourney key={recording.id} take={recording} voice={voice} original={captureVoice} world={world}/>:<p>Incomplete path. Only the strike list is available for this take.</p>}
        <Compare study={study} count={strikes.length} voice={voice} enabled={enabled}/>
        <details>
          <summary>Strike times &amp; download</summary>
          <ol>{strikes.map((strike,i)=><li key={i}>{strike.time.toFixed(3)} s · <b>{strike.note}</b> · {place(strike.piece)} · {strike.normalSpeed.toFixed(1)} m/s</li>)}</ol>
          <button onClick={()=>download(world+'-strikes',JSON.stringify(capture,null,2))}>Download strikes</button>
          <p>Measured face speeds. This study file is for inspection. The next launch replaces this take.</p>
        </details>
      </>}
    </>}
    {!live&&<nav className={css.links} aria-label="Resonance">
      <a className={css.studio} href={'/counterline/journeys?world='+world}>Open Journeys &amp; Film →</a>
      {!playable&&<a className={css.sample} href="/counterline/resonance/listen">Compare the four voices</a>}
      <div>{Object.entries(yards).map(([key,y])=><a href={'/counterline/resonance'+y.path} key={key} aria-current={key===world?'page':undefined}>{y.title}</a>)}</div>
    </nav>}
    {!enabled&&<p>Sound is off. Turn it on to listen.</p>}
    {notice&&<p role="status">{notice}</p>}
    {skipped>0&&<p role="status">{skipped} live notes unavailable. Their measurements are still captured.</p>}
  </section>;
}

export function Resonance({world,platform=false}:{world:'exchange'|'autumn';platform?:boolean}){
  const [study]=useState(()=>createYardStudy(world));
  const autumn=world==='autumn';
  const [config]=useState(()=>platform&&!autumn?{...study.config, defaultPowerMode:'set' as const,
    defaultSetup:{railIndex:0,yaw:11,elevation:72.5,charge:1,carriageMode:'forecourt'}}:study.config);
  return <div className={autumn?court.study:undefined}>
    <SpatialLab config={config} playPresentation="yard" publicYard frameLanding={autumn}
      yardInvitation={autumn?'Try the opening from the ridge.':undefined}
      yardInstrument={<Instrument study={study} world={world}/>}
      yardVersion={<p>Listen for notes of the C major pentatonic scale. The ground ends the line. Play take uses measured contact times with full tails. Optional replies from <a href="/counterline/studio">Bow and answer</a> play once, an octave lower in muted bronze. <a href="/counterline/journeys">Journeys</a> collects all three places.</p>}
    />
  </div>;
}
