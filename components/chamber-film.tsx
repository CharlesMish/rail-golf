'use client';

import {useEffect,useRef,useState} from 'react';
import {CHAMBER_FILM,type ChamberFilmPlan} from '@/lib/chamber-film';
import type {ChamberFilmStats,createChamberFilm} from '@/lib/chamber-film-scene';
import styles from './chamber-film.module.css';

type Caption={part:string;world:string;status:string;notes:string;muted:boolean;error:string};
type Film=ReturnType<typeof createChamberFilm>;
export default function ChamberFilm({plan,clock,playing,position=0,onStats,impactLabels,musicalOffset=0}:{plan:ChamberFilmPlan;clock?:()=>number|null;playing:boolean;position?:number;onStats?:(stats:ChamberFilmStats)=>void;impactLabels?:Record<string,string>;musicalOffset?:number}) {
  const canvas=useRef<HTMLCanvasElement>(null),shell=useRef<HTMLDivElement>(null),film=useRef<Film|null>(null);
  const current=useRef({plan,clock,playing,position,onStats,impactLabels,musicalOffset});
  const dirty=useRef(true);
  const failFilm=useRef<(cause:unknown)=>void>(()=>{});
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[captions,setCaptions]=useState<Caption[]>([]);
  useEffect(()=>{current.current={plan,clock,playing,position,onStats,impactLabels,musicalOffset};},[plan,clock,playing,position,onStats,impactLabels,musicalOffset]);
  useEffect(()=>{try{film.current?.setPlan(plan);dirty.current=true;}catch(cause){failFilm.current(cause);}},[plan]); // A plan edit is deliberately silent.
  useEffect(()=>{
    let disposed=false,failed=false,request=0,observer:ResizeObserver|null=null,lastTime=-1,lastLabel=-Infinity;
    const element=canvas.current;if(!element)return;
    const release=()=>{cancelAnimationFrame(request);observer?.disconnect();film.current?.dispose();film.current=null;};
    const fail=(cause:unknown)=>{
      if(disposed || failed)return;failed=true;release();
      setError(`Recorded film is unavailable: ${cause instanceof Error?cause.message:'WebGL rendering unavailable'}. Audio and composition editing remain available.`);
    };
    failFilm.current=fail;
    const lost=()=>fail(Error('WebGL context was lost; reload to reinitialize the recorded film'));
    element.addEventListener('webglcontextlost',lost);
    import('@/lib/chamber-film-scene').then(({createChamberFilm})=>{
      if(disposed)return;
      try {
        const viewer=createChamberFilm(element,{onStats:stats=>current.current.onStats?.(stats)});film.current=viewer;viewer.setPlan(current.current.plan);
        observer=new ResizeObserver(()=>{try{viewer.resize();dirty.current=true;}catch(cause){fail(cause);}});observer.observe(element);
        const draw=(now:number)=>{
          if(disposed || failed)return;
          const state=current.current,time=state.playing?(state.clock?.() ?? state.position):state.position;
          if(time!==lastTime || dirty.current){
            let frames;try{frames=viewer.render(time);}catch(cause){fail(cause);return;}
            lastTime=time;dirty.current=false;
            if(now-lastLabel>=40 || !state.playing){
              lastLabel=now;
              setCaptions(frames.map(frame=>({part:frame.part.name,world:frame.instance?.source.line.worldSnapshot.world.name ?? 'No phrase',muted:frame.part.muted,error:frame.error,
                status:frame.active?`${(frame.localTime!/frame.playbackRate).toFixed(2)} s · ${frame.playbackRate===1?'recorded flight':`${frame.playbackRate.toFixed(2)}× recorded replay`}`:frame.next!==null?`Entrance at ${(frame.next-state.musicalOffset).toFixed(2)} s`:'At rest',
                notes:frame.impacts.map(impact=>`${state.impactLabels?(state.impactLabels[`${frame.instance?.id}:${impact.index}`]??`Captured ${impact.note}`):impact.note} @ ${(impact.time/frame.playbackRate).toFixed(3)} s${frame.playbackRate===1?'':` · ${frame.playbackRate.toFixed(2)}× replay`}`).join(' · ')})));
            }
          }
          request=requestAnimationFrame(draw);
        };
        request=requestAnimationFrame(draw);
      }catch(cause){fail(cause);}
    }).catch(fail);
    return()=>{disposed=true;element.removeEventListener('webglcontextlost',lost);release();failFilm.current=()=>{};};
  },[]);
  return <figure className={styles.film}>
    <div className={styles.heading}><span>Performance Film <small>Recorded playback</small></span><button type="button" onClick={()=>{
      if(!shell.current?.requestFullscreen){setNotice('Fullscreen is unavailable in this browser. The embedded film remains available.');return;}
      void shell.current.requestFullscreen().then(()=>setNotice('')).catch(()=>setNotice('Fullscreen is unavailable in this browser. The embedded film remains available.'));
    }}>Expand film</button></div>
    <div ref={shell} className={styles.stage}>
      <canvas ref={canvas} aria-label="Four independent recorded physical performances in their original instruments" />
      <div className={styles.panels}>{Array.from({length:CHAMBER_FILM.panels},(_,index)=>{const caption=captions[index];return <div className={styles.panel} key={index}>
        <div className={styles.caption}><strong>{caption?.part ?? `Part ${index+1}`}{caption?.muted?' · muted':''}</strong><span>{caption?.world ?? 'No phrase'}</span></div>
        <div className={styles.status}>{caption?.error ?? ''}{caption?.error?'':caption?.notes || caption?.status}</div>
      </div>;})}</div>
      {error && <p role="status" className={styles.error}>{error}</p>}
    </div>
    <figcaption>Original captured paths, viewed together. Free-flight samples are joined linearly; contact intervals step between captured positions. These views do not run new physics. Musical flashes include repeated impacts independently of sport redirects.{impactLabels&&' Pitch captions follow this interpretation; silent contacts are labeled as captured pitches.'}{plan.instances.some(instance=>(instance.playbackRate??1)!==1)&&' Rate-adjusted performances replay the same captured path faster or slower; pitches and natural sound decay are preserved.'}{notice && <p role="status">{notice}</p>}</figcaption>
  </figure>;
}
