'use client';
import {useEffect,useRef} from 'react';
import type {YardStudy} from '@/lib/yard-music';
import {Instrument} from './lab/yard-music/instrument';
import css from './timber-music.module.css';

export function TimberMusic({study,phase,next}:{study:YardStudy;phase:string;next:()=>void}){
  const sheet=useRef<HTMLDetailsElement>(null);
  const result=phase==='result';
  useEffect(()=>{
    const el=sheet.current;
    if(!el)return;
    const desktop=window.matchMedia('(min-width: 1060px) and (min-height: 665px)');
    const resize=()=>{
      el.open=phase==='result'||desktop.matches;
      el.scrollTop=0;
    };
    resize();
    desktop.addEventListener('change',resize);
    return ()=>desktop.removeEventListener('change',resize);
  },[phase]);
  return <>
    <details ref={sheet} className={css.sheet} data-phase={phase} hidden={['booting','charging','error'].includes(phase)}>
      <summary>{result?'Your take':'Yard music'}</summary>
      <Instrument study={study} world="timber"/>
    </details>
    {result&&<button type="button" className={css.again} onClick={()=>{study.stop();next();}}>Next shot <kbd>R</kbd></button>}
  </>;
}
