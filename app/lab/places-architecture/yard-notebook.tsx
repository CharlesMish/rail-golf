'use client';
import {useEffect,useMemo,useSyncExternalStore} from 'react';
import {matchIntentions,readNotebook,writeNotebook,clearNotebook,notebookKey,type YardIntention} from '@/lib/exchange-yard-intentions';
import styles from './yard-play.module.css';

const CHANGED='yard-notebook-change';
function subscribe(listener:()=>void){window.addEventListener(CHANGED,listener);window.addEventListener('storage',listener);return()=>{window.removeEventListener(CHANGED,listener);window.removeEventListener('storage',listener);};}
const stored=(layout:string)=>{try{return window.localStorage.getItem(notebookKey(layout))??'';}catch{return '';}};
const announce=()=>window.dispatchEvent(new Event(CHANGED));

// Optional physical intentions. The notebook only reads a completed record. It
// never fires, scores, gates or changes a shot, and each layout keeps its own.
export function YardNotebook({layout,intentions,record}:{layout:string;intentions:readonly YardIntention[];record:unknown}){
  // The browser's storage is the store, so the server and first client render agree (both empty).
  const raw=useSyncExternalStore(subscribe,()=>stored(layout),()=>'');
  const noted=useMemo(()=>raw?readNotebook({getItem:()=>raw},layout,intentions):[],[raw,layout,intentions]);
  const current=useMemo(()=>matchIntentions(intentions,record),[intentions,record]);
  useEffect(()=>{
    const fresh=current.filter(id=>!noted.includes(id));
    if(fresh.length&&writeNotebook(window.localStorage,layout,[...noted,...fresh]))announce();
  },[current,noted,layout]);
  const label=(id:string)=>intentions.find(i=>i.id===id)?.label??id;
  return <>
    {current.length>0&&<p className={styles.noted} role="status">This line: {current.map(label).join(' · ')}</p>}
    <details>
      <summary>Yard notebook · {noted.length}/{intentions.length}</summary>
      <p>Things this yard can do, if you would like something to try. Nothing here is required, scored or timed, and open play never depends on it.</p>
      <ul className={styles.notebook}>{intentions.map(i=><li key={i.id} data-noted={noted.includes(i.id)}><strong>{noted.includes(i.id)?'✓ ':''}{i.label}</strong><span>{i.invitation}</span></li>)}</ul>
      <button disabled={!noted.length} onClick={()=>{clearNotebook(window.localStorage,layout);announce();}}>Clear notebook</button>
    </details>
  </>;
}
