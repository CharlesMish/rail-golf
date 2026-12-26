'use client';

import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowUp, Dices, Wind, X} from 'lucide-react';
import {APRON_DIRECTIONS, GATE_LINE, WIND_LABELS, newDiagonal, windAtAim, type WindPreset} from '@/lib/autumn-wind';
import type {SpatialSetup} from '@/lib/spatial-lab-session';
import css from './wind.module.css';

type Props={
  preset:WindPreset;
  heading:number;
  station?:string;
  ready:boolean;
  onChange:(preset:WindPreset,setup?:SpatialSetup)=>void;
};

const compass=['northwest','N','northeast','west','still','east','southwest','S','southeast'] as const;
function arrow(right:number,forward:number){
  return <ArrowUp aria-hidden style={{transform:'rotate('+Math.atan2(right,forward)+'rad)'}}/>;
}
function component(value:number,a:string,b:string){
  return Math.abs(value)<.005?'':Math.abs(value).toFixed(2)+' '+(value>0?a:b);
}
export function windName(preset?:string){
  return !preset||preset==='still'?'Still air':'Wind toward '+WIND_LABELS[preset as WindPreset];
}

export function windReadout(preset:WindPreset,heading:number,station?:string){
  if(preset==='still')return;
  if(station!=='approach'&&station!=='grove')return 'Sheltered start. Wind only reaches the approach outside the gate.';
  const {right,forward}=windAtAim(preset,heading);
  return 'Gate approach · peak push in m/s² · '+[component(right,'right','left'),component(forward,'ahead','back')].filter(Boolean).join(' · ');
}
function WindDialog({preset,heading,station,onChange,close}:Props&{close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [choice,select]=useState(preset);
  const dir=choice==='still'?null:APRON_DIRECTIONS[choice];
  const {right,forward}=windAtAim(choice,heading);
  const outside=station==='approach'||station==='grove';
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
    <p>The wind pushes the ball outside the gate and fades at the entrance. North points into the court.</p>
    <div className={css.compass} role="group" aria-label="Direction of push">
      {compass.map(id=>{
        if(id==='N'||id==='S')return <span key={id} aria-hidden>{id==='N'?'N · Gate':'S · Path'}</span>;
        const d=id==='still'?null:APRON_DIRECTIONS[id];
        return <button key={id} type="button" aria-label={d?'Toward '+id:'Off · still air'}
          aria-pressed={choice===id} onClick={()=>select(id)}>
          {d&&arrow(d.x,d.z)}{id==='still'?'Off':WIND_LABELS[id]}
        </button>;
      })}
    </div>
    <div className={css.reading} aria-live="polite">
      <div>{dir?arrow(right,forward):<Wind/>}</div>
      <div><strong>{dir?'Toward '+choice+' · '+Math.hypot(dir.x,dir.z).toFixed(2)+' m/s²':'Still air'}</strong>
        <p>{dir?'At your aim · '+[component(right,'right','left'),component(forward,'ahead','back')].filter(Boolean).join(' · '):'Wind sounds and chimes remain independent.'}</p>
      </div>
    </div>
    <p>{outside?'The push stays fixed for this shot and its replays.':'This station starts sheltered. Try the gate shot to feel the wind.'}</p>
    <div className={css.actions}>
      <button onClick={()=>select(newDiagonal(choice))}><Dices/>New wind</button>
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
  const {preset,heading,ready}=props;
  const {right,forward}=windAtAim(preset,heading);
  const calm=preset==='still';
  return <>
    <button ref={trigger} className={css.trigger} data-calm={calm} aria-haspopup="dialog"
      aria-label={'Ball wind · '+windName(preset)} aria-expanded={open}
      title={ready?'Set ball wind':'Wind locked · retry to change'} disabled={!ready} onClick={()=>setOpen(true)}>
      {calm?<Wind/>:arrow(right,forward)}<span>Wind</span><b>{calm?'Off':WIND_LABELS[preset]}</b>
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
