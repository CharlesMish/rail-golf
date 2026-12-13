'use client';

import {useCallback,useEffect,useRef} from 'react';
import type {ChamberPhrase} from '@/lib/chamber-model';
import type {YardRecording} from '@/lib/yard-recording';
import {createJourneyView,type JourneySource} from '@/lib/journey-film-view';
import css from './journey-film.module.css';

type Screen={draw:(seconds:number)=>void};
type FilmProps={
  take:YardRecording;
  companions:readonly {phrase:Pick<ChamberPhrase,'line'|'name'>;offset:number}[];
  clock:()=>number|null;
  playing:boolean;
};

function contactName(piece:string){
  // Serial numbers distinguish repeated Timber components in the ledger.
  // They are rendering IDs, unlike Autumn's numbered stone landings.
  const label=piece.startsWith('courtyard-')?piece.slice(10).replace(/-\d+$/,''):piece;
  return label.replace(/-+/g,' ').replace(/^(step|bank) ([a-c])\b/,s=>s.slice(0,-1)+s.slice(-1).toUpperCase());
}

function Print({source,name,offset,connect,index}:{
  source:JourneySource;name:string;offset:number;index:number;connect:(screen:Screen)=>()=>void;
}){
  const image=useRef<HTMLCanvasElement>(null),counter=useRef<HTMLSpanElement>(null);
  const surface=useRef<HTMLSpanElement>(null);
  const entry=useRef(offset);
  useEffect(()=>{entry.current=offset;},[offset]);
  const notes='strikes' in source?source.strikes.length:source.performance?.impacts.length;
  useEffect(()=>{
    const canvas=image.current!,label=counter.current!;
    let last=0,view:ReturnType<typeof createJourneyView>;
    try{
      view=createJourneyView(canvas,source);
    }catch{
      // Audio-only historical recordings can still accompany the lead.
      label.textContent='Audio only';
      canvas.width=0;
      return;
    }
    const draw=(time:number)=>{
      last=time;
      const count=view.draw(time,entry.current);
      const hit='strikes' in source?source.strikes[count-1]:null;
      const caption=hit?contactName(hit.piece):'';
      const value=(hit?' · '+hit.note+' · ':'')+count+' / '+notes;
      if(surface.current&&surface.current.textContent!==caption){
        surface.current.textContent=caption;
        surface.current.title=caption;
      }
      if(label.textContent!==value)label.textContent=value;
    };
    const resize=()=>{view.resize();draw(last);};
    const disconnect=connect({draw});
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    return ()=>{observer.disconnect();disconnect();};
  },[source,connect,notes]);

  return <section className={index?css.reply:css.lead}>
    <header>
      <strong title={name}>{name}</strong>
      <span aria-label="Recorded notes" className={css.notes}>
        <span ref={surface}/><span ref={counter}/>
      </span>
    </header>
    <canvas aria-label={name+' recorded path'} ref={image}/>
    {index>0&&<div className={css.cue}>+{offset.toFixed(1)} s</div>}
  </section>;
}

export default function JourneyFilm({take,companions,clock,playing}:FilmProps){
  const name=take.version===1?'Exchange Yard':take.world==='timber'?'Timber Courtyard':'Autumn Court';
  const screens=useRef(new Set<Screen>());
  const connect=useCallback((screen:Screen)=>{
    const group=screens.current;
    group.add(screen);
    return ()=>{group.delete(screen);};
  },[]);
  const time=useRef<HTMLSpanElement>(null),head=useRef<HTMLInputElement>(null);
  const duration=Math.max(take.elapsed,...companions.map(p=>p.offset+Number(p.phrase.line.terminal.elapsed)));
  const needle=useRef<SVGLineElement>(null);
  const rows=[take.strikes.map(s=>s.time),...companions.map(p=>
    p.phrase.line.performance?.impacts.map(s=>p.offset+s.time)??[])];
  useEffect(()=>{
    const range=head.current!,label=time.current!;
    let last=NaN;
    const show=(seconds:number)=>{
      if(last===seconds)return;
      last=seconds;
      const physical=Math.max(0,Math.min(duration,seconds));
      label.textContent=physical.toFixed(2)+' / '+duration.toFixed(2)+' s';
      range.value=String(physical);
      needle.current?.setAttribute('transform','translate('+(physical/duration*1000)+',0)');
      screens.current.forEach(s=>s.draw(seconds));
    };
    let frame=0;
    const tick=()=>{
      show(Math.max(0,clock()??0));
      frame=requestAnimationFrame(tick);
    };
    const scrub=()=>show(range.valueAsNumber);
    if(playing)tick();
    else{scrub();range.addEventListener('input',scrub);}
    return ()=>{cancelAnimationFrame(frame);range.removeEventListener('input',scrub);};
  },[playing,clock,duration,take,companions]);

  return <div className={css.film}>
    <Print source={take} name={name} offset={0} connect={connect} index={0}/>
    {companions.length>0&&<div className={css.strip}>
      {companions.map(({phrase,offset},i)=>
        <Print key={i} source={phrase.line} name={phrase.name.split(' · opening capture')[0]} offset={offset} connect={connect} index={i+1}/>
      )}
    </div>}
    <label className={css.transport}>
      <span>{playing?'Performance Film':'Scrub silently'}</span><span ref={time}/>
      <svg className={css.marks} aria-hidden="true" viewBox="0 0 1000 18" preserveAspectRatio="none">
        {rows.map((row,i)=><g transform={'translate(0,'+(3+i*6)+')'} key={i} stroke={i?'#ffb16d':'#8de3d9'}>
          <line x2={1000} opacity=".17"/>
          {row.map((s,j)=><path key={j} d={'M'+(s/duration*1000)+' -2 v4'} strokeWidth={3} vectorEffect="non-scaling-stroke"/>)}
        </g>)}
        <line ref={needle} y2={18} stroke="#fff1d8" strokeWidth={1.5} vectorEffect="non-scaling-stroke"/>
      </svg>
      <input aria-label="Film position" ref={head} disabled={playing} type="range" min={0} max={duration} defaultValue={0} step="any"/>
    </label>
  </div>;
}
