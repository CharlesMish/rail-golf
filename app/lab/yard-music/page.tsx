'use client';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import SpatialLab from '../spatial-lab';
import {createYardStudy,type YardStudy,type YardTake} from '@/lib/yard-music';
import {YARD_VOICES,yardCompanions,type YardCompanion} from '@/lib/yard-music-audio';
import {createYardShelf,type YardRecording,type YardShelf} from '@/lib/yard-recording';
import css from './study.module.css';

function download(take:YardTake,full=false){
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(take,null,full?0:2)],{type:'application/json'}));
  link.href=url;
  link.download=full?'exchange-journey.json':'exchange-yard-strikes.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function CollectJourney({take,voice}:{take:YardRecording;voice:string}){
  const shelf=useRef<YardShelf|null>(null);
  const [held,setHeld]=useState(false);
  const [warning,setWarning]=useState('');
  function collect(){
    try{
      const library=shelf.current??=createYardShelf();
      library.collect(take);
      setWarning(library.warning());
      setHeld(true);
    }catch(error){setWarning(error instanceof Error?error.message:'Unable to save. Download the journey before leaving.');}
  }
  return <div className={css.collect}>
    {held&&!warning?<a href={'/counterline/journeys?take='+encodeURIComponent(take.id)+'&voice='+encodeURIComponent(voice)}>Collected · Arrange &amp; watch →</a>:
      <button disabled={held} onClick={collect}>{held?'Held here':'Collect journey'}</button>}
    {warning&&<p role="alert">{warning} Download this journey and open the file in <a href="/counterline/journeys">Journeys</a>.</p>}
    <button onClick={()=>download(take,true)}>Download journey</button>
  </div>;
}

function Instrument({study}:{study:YardStudy}){
  const {live,playing,voice,capture,recording,strikes,enabled,notice,skipped}=useSyncExternalStore(study.subscribe,study.getSnapshot,study.getSnapshot);
  const [companions,setCompanions]=useState<YardCompanion[]>([]);
  const [failed,setFailed]=useState(false);
  const [choice,setChoice]=useState(-1);
  const [delay,setDelay]=useState(1.5);
  const playable=Boolean(capture&&strikes.length);
  const pitched=voice!=='original';
  const last=strikes.at(-1);
  const place=(name:string)=>name.replace(/^maintenance-pier-.+/,'canopy pier').replaceAll('-',' ');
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
      <strong>{live?'Recording':playing?'Playing':capture?'Last take':'Yard music'}</strong>
      <span>{strikes.length} {strikes.length===1?'note':'notes'}{capture&&' · '+capture.elapsed.toFixed(2)+' s'}</span>
    </div>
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
      {!playable&&<p>{pitched?'Roofs sing high, walls in the middle, foundations low. Listen for a return.':'Only the ordinary yard sounds. Switch voices after a shot to hear its notes.'}</p>}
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
        {recording?<CollectJourney key={recording.id} take={recording} voice={voice}/>:<p>Incomplete path. Only the strike list is available for this take.</p>}
        <details>
          <summary>Strike times &amp; download</summary>
          <ol>{strikes.map((strike,i)=><li key={i}>{strike.time.toFixed(3)} s · <b>{strike.note}</b> · {place(strike.piece)} · {strike.normalSpeed.toFixed(1)} m/s</li>)}</ol>
          <button onClick={()=>download(capture)}>Download strikes</button>
          <p>Measured face speeds. This study file is for inspection. The next launch replaces this take.</p>
        </details>
      </>}
    </>}
    {!live&&!playable&&<a className={css.studio} href="/counterline/journeys">Open Journeys &amp; Film →</a>}
    {!enabled&&<p>Sound is off. Turn it on to listen.</p>}
    {notice&&<p role="status">{notice}</p>}
    {skipped>0&&<p>{skipped} live notes unavailable. Their measurements are still captured.</p>}
  </section>;
}

export default function YardMusic(){
  const [study]=useState(createYardStudy);
  return <SpatialLab config={study.config} playPresentation="yard" publicYard
    yardInstrument={<Instrument study={study}/>}
    yardVersion={<p>Play the yard as a C major pentatonic instrument. Every solid has one pitch. The street ends the line. Play take uses measured contact times, with natural tails. Optional companions from <a href="/counterline/studio">Bow and answer</a> play once, one octave lower in muted bronze. Collect journey saves the full flight in a separate shelf. <a href="/counterline/journeys">Arrange in Journeys</a> with your Counterline collection.</p>}
  />;
}
