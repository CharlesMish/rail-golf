'use client';

import {useEffect,useRef,useState} from 'react';
import {BUILD_ID} from '@/lib/build-identity';
import {createTimberKeeps,type TimberKeep} from '@/lib/timber-keeps';
import {TIMBER_IDEAS,timberDescription} from '@/lib/open-lines';
import {timberArcade} from '@/lib/line-arcade';
import {FinalScore} from '../../open-lines/arcade';
import type {SavedLine} from '@/lib/shot-library';
import {Evaluation,IdeasForNext,Notebook,useDiscoveries} from '../../open-lines/discoveries';
import styles from './timber.module.css';

type Props={scoring:boolean;phase:string;station:string;shot:SavedLine|null;onNext:()=>void;onRestore:(line:SavedLine)=>void};

function download(entry:TimberKeep){
  const url=URL.createObjectURL(new Blob([JSON.stringify(entry)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='timber-'+entry.line.stationId+'-'+entry.id+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function TimberOpen({scoring,phase,station,shot,onNext,onRestore}:Props) {
  const store=useRef<ReturnType<typeof createTimberKeeps>|null>(null);
  const [entries,setEntries]=useState<TimberKeep[]>([]);
  const [warning,setWarning]=useState('');
  const [kept,setKept]=useState<{shot:SavedLine;id:string}|null>(null);
  const [confirm,setConfirm]=useState<string|null>(null);
  const panel=useRef<HTMLElement>(null);
  const result=phase==='result'?shot:null;
  const score=result?timberArcade(result.ledger??[]):null;
  const book=useDiscoveries('timber-free-v1',TIMBER_IDEAS,station,result);
  function refresh(){
    if(!store.current)return;
    setEntries(store.current.entries());
    setWarning(store.current.warning());
  }
  useEffect(()=>{
    store.current=createTimberKeeps();
    refresh();
  },[]);
  useEffect(()=>{
    panel.current?.querySelectorAll('details').forEach(item=>{item.open=false;});
  },[phase, station]);
  const already=kept?.shot===result && entries.some(e=>e.id===kept.id);
  function keep(){
    if(!result||!store.current)return;
    try{
      const id=store.current.keep(result,BUILD_ID,timberDescription(result).slice(0,400));
      setKept({shot:result,id});
      refresh();
    }catch(error){setWarning((error as Error).message);}
  }
  return <>
    {result&&score&&<section role="dialog" aria-labelledby="free-heading" className={styles.result}>
      <p className={styles.eyebrow}>{station==='gate'?'Yard Gate':'Lumber Walk'} · {result.receipt.endsWith('TIME LIMIT')?'Time limit':result.lineReceipt?.ending==='oob'?'Out of bounds':'First ground contact'}</p>
      <h2 id="free-heading">{timberDescription(result)}</h2>
      {scoring&&<FinalScore score={score}/>}
      <IdeasForNext book={book}/>
      <div className={styles.actions}>
        <button type="button" onClick={onNext}>Next shot <kbd>R</kbd></button>
        <button type="button" disabled={already||entries.length>=4} onClick={keep}>{already?'Kept':'Keep this line'}</button>
      </div>
      {entries.length>=4&&!already&&<p>Four lines kept. Remove one to make room.</p>}
      {warning&&<p role="alert">{warning}</p>}
      <Evaluation score={score}/>
    </section>}
    <aside ref={panel} hidden={phase!=='ready'&&!result} className={styles.panel} aria-label="Free Play notebook and kept lines">
      <Notebook book={book} compact/>
      <details className={styles.keeps} onToggle={e=>{if(!e.currentTarget.open)setConfirm(null);}}>
        <summary>Kept lines · {entries.length}/4
          {warning&&<small role="status">Lines for this visit only</small>}
        </summary>
        {warning&&<p role="alert">{warning}</p>}
        <p>Keep any finished shot. Restore shows the recorded trail and sets the exact power. You decide when to fire.</p>
        {entries.map((entry,i)=><div key={entry.id} className={styles.entry}>
          <strong>{entry.line.stationId==='gate'?'Yard Gate':'Lumber Walk'} · {entry.label}</strong>
          <p>Rail {entry.line.railIndex+1} · {entry.line.yaw.toFixed(1)}° across · {entry.line.elevation.toFixed(1)}° up · {(entry.line.charge*100).toFixed(1)}%</p>
          <div className={styles.actions}>
            <button type="button" onClick={()=>{panel.current?.querySelectorAll('details').forEach(el=>{el.open=false;});onRestore(entry.line);}}>Restore line {i+1}</button>
            <button type="button" onClick={()=>download(entry)}>Download</button>
            <button type="button" onClick={()=>{
              if(confirm!==entry.id){setConfirm(entry.id);return;}
              store.current?.remove(entry.id);setConfirm(null);refresh();
            }}>{confirm===entry.id?'Confirm removal':'Remove'}</button>
            {confirm===entry.id&&<button type="button" onClick={()=>setConfirm(null)}>Cancel</button>}
          </div>
        </div>)}
      </details>
    </aside>
  </>;
}
