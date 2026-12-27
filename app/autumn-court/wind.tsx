'use client';

import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowUp, Dices, Wind, X} from 'lucide-react';
import {APRON_DIRECTIONS, APRON_PROFILE, GATE_LINE, WIND_LABELS, WIND_STRENGTHS, windAtAim, windVector, type WindPreset} from '@/lib/autumn-wind';
import {drawWind, fixedWind, type Forecast} from '@/lib/autumn-forecast';
import type {WindProfile} from '@/lib/yard-recording';
import type {SpatialSetup} from '@/lib/spatial-lab-session';
import css from './wind.module.css';

type Props={
  forecast:Forecast;
  heading:number;
  station?:string;
  ready:boolean;
  onChange:(choice:Forecast,setup?:SpatialSetup)=>void;
};

const strengths=Object.keys(WIND_STRENGTHS) as WindProfile[];
const compass=['northwest','N','northeast','west','still','east','southwest','S','southeast'] as const;
function arrow(right:number,forward:number){
  return <ArrowUp aria-hidden style={{transform:'rotate('+Math.atan2(right,forward)+'rad)'}}/>;
}
function component(value:number,a:string,b:string){
  return Math.abs(value)<.005?'':Math.abs(value).toFixed(2)+' '+(value>0?a:b);
}
export function windName(preset?:string,profile:string=APRON_PROFILE){
  return !preset||preset==='still'?'Still air':WIND_STRENGTHS[profile as WindProfile]+' wind toward '+WIND_LABELS[preset as WindPreset];
}

export function windReadout({wind,profile,auto}:Forecast,heading:number,station?:string){
  if(wind==='still')return;
  if(station!=='approach'&&station!=='grove')return 'Sheltered start. Wind only reaches the approach outside the gate.';
  const {right,forward}=windAtAim(wind,heading,profile);
  return (auto?'Each shot':'Fixed')+' · '+WIND_STRENGTHS[profile]+' · '+
    [component(right,'right','left'),component(forward,'ahead','back')].filter(Boolean).join(' · ')+' m/s²';
}
function WindDialog({forecast,heading,station,onChange,close}:Props&{close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [choice,select]=useState(forecast);
  const {wind,profile,auto}=choice;
  const dir=wind==='still'?null:windVector(wind,profile);
  const {right,forward}=windAtAim(wind,heading,profile);
  const outside=station==='approach'||station==='grove';
  function mode(next:'auto'|'fixed'|'off'){
    if(next==='off')return select(fixedWind({}));
    select({...(!dir?drawWind():choice),auto:next==='auto'});
  }
  useEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  function apply(gate=false){
    onChange(choice,gate?GATE_LINE:undefined);
    close();
  }
  return <dialog ref={dialog} className={css.panel} aria-labelledby="wind-title" onCancel={close}
    onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()}
    onClick={e=>{if(e.target===dialog.current){
      const r=e.currentTarget.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    }}}>
    <header>
      <div><small>Autumn Court</small><h2 id="wind-title">Ball wind</h2></div>
      <button aria-label="Close wind menu" onClick={close}><X/></button>
    </header>
    <p>Wind pushes the ball outside the gate. North points into the court.</p>
    <div className={css.row} role="group" aria-label="When wind changes">
      <button aria-pressed={auto} onClick={()=>mode('auto')}>Each shot</button>
      <button aria-pressed={!auto&&!!dir} onClick={()=>mode('fixed')}>Fixed</button>
      <button aria-label="Off · still air" aria-pressed={!dir} onClick={()=>mode('off')}>Off</button>
    </div>
    <p>{auto?'A new direction and strength after each shot. Pick either below to lock both.':
      dir?'Keep this wind until you change it.':'Still air for the ball. Wind sounds and chimes have separate controls.'}</p>
    <div className={css.compass} role="group" aria-label="Direction of push">
      {compass.map(id=>{
        if(id==='N'||id==='S')return <span key={id} aria-hidden>{id==='N'?'N · Gate':'S · Path'}</span>;
        if(id==='still')return <span key={id} className={css.needle} aria-hidden>{dir?arrow(dir.x,dir.z):<Wind/>}</span>;
        const d=APRON_DIRECTIONS[id];
        return <button key={id} type="button" aria-label={'Toward '+id}
          aria-pressed={wind===id} onClick={()=>select({wind:id,profile,auto:false})}>
          {arrow(d.x,d.z)}{WIND_LABELS[id]}
        </button>;
      })}
    </div>
    <div className={css.row} role="group" aria-label="Wind strength">
      {strengths.map(id=><button key={id} disabled={!dir} aria-pressed={!!dir&&profile===id}
        onClick={()=>select({wind,profile:id,auto:false})}>{WIND_STRENGTHS[id]}</button>)}
    </div>
    <div className={css.reading} aria-live="polite">
      <div>{dir?arrow(right,forward):<Wind/>}</div>
      <div><strong>{dir?'Toward '+wind+' · '+Math.hypot(dir.x,dir.z).toFixed(2)+' m/s²':'Still air'}</strong>
        <p>{dir?'At your aim · '+[component(right,'right','left'),component(forward,'ahead','back')].filter(Boolean).join(' · '):'No push on the ball.'}</p>
      </div>
    </div>
    <p>{outside?'Saved shots keep their exact wind.':'This station starts sheltered. Try the gate shot to feel the wind.'}</p>
    <div className={css.actions}>
      <button onClick={()=>select(drawWind(choice))}><Dices/>New wind</button>
      <button className={css.apply} onClick={()=>apply()}>Apply wind</button>
    </div>
    <footer><span>Stone path · 59% power<br/>Compare the same aim</span>
      <button onClick={()=>apply(true)}>Set gate shot</button>
    </footer>
  </dialog>;
}

export function WindMenu(props:Props){
  const [open,setOpen]=useState(false);
  const trigger=useRef<HTMLButtonElement>(null);
  const {forecast:{wind,profile,auto},heading,ready}=props;
  const {right,forward}=windAtAim(wind,heading,profile);
  const calm=wind==='still';
  const description=windName(wind,profile)+(calm?'':auto?' · Each shot':' · Fixed');
  return <>
    <button ref={trigger} className={css.trigger} data-calm={calm} aria-haspopup="dialog"
      aria-label={'Ball wind · '+description} aria-expanded={open}
      title={ready?description:'Wind locked · retry to change'} disabled={!ready} onClick={()=>setOpen(true)}>
      {calm?<Wind/>:arrow(right,forward)}<span>{calm?'Wind':auto?'Wind · Auto':'Wind · Fixed'}</span>
      <b>{calm?'Off':WIND_LABELS[wind]}</b>
      {!calm&&<i className={css.meter} aria-hidden>{strengths.map((id,i)=><i key={id} data-lit={i<=strengths.indexOf(profile)}/>)}</i>}
    </button>
    {ready&&open&&createPortal(<WindDialog {...props} close={()=>{setOpen(false);requestAnimationFrame(()=>trigger.current?.blur())}}/>,document.body)}
  </>;
}

export function LoadCourtLine({restore}:{restore:(text:string)=>boolean}){
  const file=useRef<HTMLInputElement>(null);
  const [message,setMessage]=useState('');
  return <>
    <input type="file" hidden ref={file} aria-label="Autumn kept line file" accept=".json,application/json"
      onChange={async e=>{
        const selected=e.target.files?.[0];
        e.target.value='';
        if(!selected)return;
        try{
          if(selected.size>1000000||!restore(await selected.text()))throw Error();
          setMessage('Aim and wind loaded. Fire when ready.');
        }catch{setMessage('Choose a downloaded Autumn Court line. Open musical takes in Journeys.')}
      }}/>
    <button type="button" onClick={()=>file.current?.click()}>Load aim &amp; wind</button>
    {message&&<p role="status">{message}</p>}
  </>;
}
