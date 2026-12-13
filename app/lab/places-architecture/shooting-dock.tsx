'use client';

import {useEffect,useRef,type MouseEvent} from 'react';
import {AudioLines,BookOpen,ChevronDown,ChevronUp,ChevronLeft,ChevronRight,Map,RotateCcw,Volume2,VolumeX} from 'lucide-react';
import {RAIL_RULES} from '@/lib/rail-golf-v02';
import type {YardControlProps} from './yard-controls';
import styles from './shooting-dock.module.css';

// Canvas and all input authority stay in SpatialLab. These controls send
// the same setup patches as the prior sidebar, including the half-degree step.
function Aim({p,vertical=false}:{p:YardControlProps;vertical?:boolean}){
  const key=vertical?'elevation':'yaw',value=p.setup[key];
  const update=(next:number)=>p.onSetup({[key]:next});
  const Less=vertical?ChevronDown:ChevronLeft, More=vertical?ChevronUp:ChevronRight;
  return <div className={styles.adjust}>
    <span>{vertical?'Elevation':'Yaw'} <output>{value>0&&!vertical?'+':''}{value.toFixed(1)}°</output></span>
    <div className={styles.scale}>
      <button aria-label={vertical?'Lower elevation':'Aim left'} onClick={()=>update(value-.5)}><Less/></button>
      <input type="range" aria-label={vertical?'Elevation':'Horizontal aim'} min={vertical?RAIL_RULES.minElevation:RAIL_RULES.minYaw}
        max={vertical?RAIL_RULES.maxElevation:RAIL_RULES.maxYaw} step={.5} value={value} onChange={e=>update(Number(e.target.value))}/>
      <button aria-label={vertical?'Raise elevation':'Aim right'} onClick={()=>update(value+.5)}><More/></button>
    </div>
  </div>;
}

function returnKeys(e:MouseEvent<HTMLElement>){
  if(e.detail>0 && e.target instanceof Element)e.target.closest('button')?.blur();
}

export function ShootingDock(p:YardControlProps){
  const ready=p.phase==='ready',live=p.phase==='flight',result=p.phase==='result',charging=p.phase==='charging';
  const survey=p.view==='survey',timed=p.powerMode==='hold',platform=p.setup.carriageMode;
  const side=useRef<HTMLDivElement>(null),music=useRef<HTMLDetailsElement>(null);
  const instrument=!!p.instrument;
  // A touch release can synthesize a click at the same screen position
  // after Fire has been replaced by Stop or Retry. Require a fresh press
  // on that live control. Keyboard and assistive activation have detail 0.
  const pressed=useRef<HTMLButtonElement|null>(null);
  const remember=(el:EventTarget)=>{pressed.current=el instanceof Element?el.closest('button'):null;};
  const flightClick=(e:MouseEvent<HTMLElement>)=>{
    const button=e.target instanceof Element?e.target.closest('button'):null;
    if(e.detail>0&&button&&pressed.current!==button){e.preventDefault();e.stopPropagation();}
    pressed.current=null;
  };
  useEffect(()=>{
    const sheet=side.current;
    if(!sheet)return;
    if(live||charging){
      sheet.querySelectorAll('details[open]').forEach(d=>d.removeAttribute('open'));
    }
    sheet.scrollTop=0;
    const panel=music.current;
    if(!panel||!(live||result||ready))return;
    const wide=window.matchMedia('(min-width: 950px) and (min-height: 590px)');
    const resize=()=>{panel.open=live||result||wide.matches;};
    resize();
    wide.addEventListener('change',resize);
    return ()=>wide.removeEventListener('change',resize);
  },[ready,charging,live,result]);
  useEffect(()=>{
    const close=(e:KeyboardEvent|PointerEvent)=>{
      if(e instanceof KeyboardEvent&&e.key!=='Escape')return;
      const panel=side.current;
      if(!panel||e instanceof PointerEvent&&(e.target instanceof Node&&panel.contains(e.target)))return;
      for(const d of panel.querySelectorAll('details[open]')){
        if(d===music.current&&e instanceof PointerEvent)continue;
        d.removeAttribute('open');
      }
    };
    document.addEventListener('keydown',close);
    document.addEventListener('pointerdown',close);
    return ()=>{document.removeEventListener('keydown',close);document.removeEventListener('pointerdown',close);};
  },[]);
  const direction=p.view==='survey'?'Surveying the yard. Return to launch view to aim.':
    p.notice|| (timed&&!p.max?'Hold the orange button or Space. Release to fire.':
    p.onRecall?'Drag to change your aim, or recall the last shot.':
    instrument?'Fire the opening line or drag to find a tune of your own.':
    p.invitation&&platform==='cross'?'Look up from inside the gate. Try catching the edge of an eave.':
    p.invitation&&platform==='ridge'?'From up here, even a soft shot can reach the tower.':
    p.invitation&&platform==='grove'?'Trace the gallery from the side of the gate.':
    p.invitation??(platform==='freight'?'Look back through the crossing. Try a softer return.':'Try the opening shot. Drag to aim under or over the railway.'));
  const camera=<button aria-pressed={survey} onClick={()=>p.onView(survey?(live?'flight':'launch'):'survey')} disabled={charging}>
    <Map aria-hidden/>{survey?(live?'Follow ball':'Launch view'):'Survey'}
  </button>;
  return <aside className={styles.overlay} aria-label={p.title+' controls'} onPointerDownCapture={e=>remember(e.target)} onClick={returnKeys}>
    <button className={styles.audio} aria-label={p.sound?'Sound on':'Sound off'} title={p.sound?'Mute':'Enable sound'} aria-pressed={p.sound} onClick={p.onSound}>
      {p.sound?<Volume2/>:<VolumeX/>}
    </button>
    {ready&&<div className={styles.invite} role={p.notice?'status':undefined}>
      <p>{direction}</p>
      {!instrument&&(p.musicHref||p.discoveries)&&<a href={p.musicHref??"/counterline/resonance"}><AudioLines/>Play as music</a>}
    </div>}
    <div ref={side} className={styles.side} data-music={instrument||undefined}>
      {instrument&&<details ref={music} className={styles.music}>
        <summary><AudioLines/>{result?'Your take':'Yard music'}</summary>
        {p.instrument}
      </details>}
      <div hidden={live||charging||!p.discoveries} className={styles.notes}>{p.discoveries}</div>
      <div hidden={live||charging} className={styles.library}>{p.children}</div>
      <details className={styles.links} hidden={live||charging}>
        <summary><BookOpen/>Other places</summary>
        <a href="/courtyard/free-play">Timber Free Play</a>
        {(!p.discoveries||instrument)&&<a href="/exchange-yard">Exchange Yard</a>}
        {(!p.invitation||instrument)&&<a href="/autumn-court">Autumn Court</a>}
        {!instrument&&<>
          <a href="/counterline/resonance">Exchange Resonance</a>
          <a href="/counterline/resonance/autumn">Autumn Resonance</a>
          <a href="/counterline/resonance/timber">Timber Resonance</a>
        </>}
        <a href="/counterline/journeys">Journey Studio</a>
      </details>
    </div>
    {live?<div className={styles.follow} onClickCapture={flightClick}>{camera}<button onClick={p.onStop}>Stop shot</button><button onClick={p.onRetry}>Retry <kbd>R</kbd></button></div>:
      <div className={styles.dock} data-result={result||undefined}>
        {result&&p.result}
        <div className={styles.station}>
          <label><span>Station</span><select aria-label="Launch station" value={platform} disabled={!ready&&!result} onChange={e=>p.onStation(e.target.value)}>
            {p.stations.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
          </select></label>
          {!result&&<label><span>Rail</span><select aria-label="Launch position" value={p.setup.railIndex} disabled={!ready}
            onChange={e=>p.onSetup({railIndex:Number(e.target.value)})}>
            {RAIL_RULES.railPositions.map((x,i)=><option key={i} value={i}>{x===0?'Centre':x<0?'Left':'Right'}</option>)}
          </select></label>}
          {camera}
          {p.onRecall&&<button disabled={!ready&&!result} aria-label="Recall last line" title="Recall last line" onClick={p.onRecall}>
            <RotateCcw aria-hidden/><span>Recall</span>
          </button>}
          {result&&<button className={styles.fire} onClick={p.onRetry}>Next shot <kbd>R</kbd></button>}
        </div>
        {!result&&<>
          <fieldset className={styles.dials} disabled={!ready&&!charging}>
            <Aim p={p}/><Aim p={p} vertical/>
            <div className={styles.adjust}>
              <span>{timed?'Charge':'Power'}<output>{Math.round(1000*p.shownPower)/10}%</output></span>
              {timed?<div className={styles.meter} role="progressbar" aria-label="Launch power" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100*p.shownPower)}>
                <i style={{width:100*p.shownPower+'%'}}/>
              </div>:<input aria-label="Set launch power" type="range" min={0} max={100} step={1} value={(p.max?1:p.setup.charge)*100}
                disabled={!ready} onChange={e=>p.onPower(Number(e.target.value)/100)}/>}
            </div>
          </fieldset>
          <div className={styles.commit}>
            <select aria-label="Power control" value={p.powerMode} disabled={!ready} onChange={e=>p.onPowerMode(e.target.value as 'hold'|'set')}>
              <option value="set">Set power</option><option value="hold">Timed hold</option>
            </select>
            <button disabled={!ready} aria-pressed={p.max} onClick={p.onMax}>MAX <kbd>X</kbd></button>
            <button {...p.fireProps} className={styles.fire} disabled={!ready&&!charging}>
              {charging?'Release to fire':p.max?'Fire · 100%':timed?'Hold to charge':'Fire · '+Math.round(1000*p.setup.charge)/10+'%'}
            </button>
          </div>
        </>}
      </div>}
  </aside>;
}
