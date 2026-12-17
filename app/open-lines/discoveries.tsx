'use client';

import {useEffect, useMemo, useRef, useSyncExternalStore} from 'react';
import {matchIntentions, type YardIntention} from '@/lib/exchange-yard-intentions';
import {EXCHANGE_ARCADE_RULE,type ArcadeScore} from '@/lib/line-arcade';
import {openNotebook,subscribe} from '../lab/places-architecture/yard-notebook';
import styles from './open.module.css';

type Ideas=readonly YardIntention[];
const empty:Ideas=[];
const serverSnapshot=()=>'{}';

// Keep the original six v4 ticks readable by the old layout and lab. Extra
// discoveries live separately so reverting cannot discard them on the next save.
function useNotes(layout:string,ideas:Ideas,record:unknown) {
  const store=useMemo(()=>openNotebook(layout,ideas),[layout,ideas]);
  const raw=useSyncExternalStore(subscribe,store.snapshot,serverSnapshot);
  const {noted=[],temporary=false}=JSON.parse(raw) as {noted?:string[];temporary?:boolean};
  const current=useMemo(()=>matchIntentions(ideas,record),[ideas,record]);
  const handled=useRef<unknown>(null);
  useEffect(()=>{
    if(handled.current===record)return;
    handled.current=record;
    if(current.some(id=>!noted.includes(id)))store.update(current);
  },[current,noted,record,store]);
  return {noted,current,temporary:ideas.length>0&&temporary,clear:()=>{if(noted.length)store.update([],true);}};
}

const firstIdeas:Record<string,string[]>={
  gate:['skip','banks','roof','return'],
  lumber:['cascade-line','treads','banks-reverse','saw-mill','return'],
  forecourt:['through-the-arch','ramp-first','ring-the-wall','bring-one-home','return-ticket','canopy-send','grand-tour'],
  freight:['freight-transfer','through-the-arch','roof-to-roof'],
};

export function useDiscoveries(layout:string,ideas:Ideas,station:string,record:unknown,legacyCount?:number){
  const [original,extra]=useMemo(()=>legacyCount?[ideas.slice(0,legacyCount),ideas.slice(legacyCount)]:[ideas,empty],[ideas,legacyCount]);
  const base=useNotes(layout,original,record);
  const additions=useNotes(layout+'-open',extra,record);
  const noted=[...base.noted,...additions.noted], current=[...base.current,...additions.current];
  const discovered=ideas.filter(i=>current.includes(i.id)).map(i=>i.label);
  const next=(firstIdeas[station]??[]).map(id=>ideas.find(i=>i.id===id)).find(i=>i&&!noted.includes(i.id)&&!current.includes(i.id));
  return {ideas,discovered,noted,temporary:base.temporary||additions.temporary,
    invitation:next?.invitation??'Try the other station or trace a path of your own.',
    clear:()=>{base.clear();additions.clear();}};
}

type Book=ReturnType<typeof useDiscoveries>;
export function Notebook({book,compact=false}:{book:Book;compact?:boolean}){
  const warning=book.temporary&&<p className={styles.warning} role="status">Notebook changes last only until you leave this yard. Earlier saves are untouched.</p>;
  return <>
    {!compact&&warning}
    <details className={styles.book}>
      <summary>Yard notebook · {book.noted.length}/{book.ideas.length}
        {compact&&book.temporary&&<small role="status">Notes for this visit only</small>}
      </summary>
      {compact&&warning}
      <p>Choose any idea or follow your own. Every completed line is yours to keep.</p>
      <ul>{book.ideas.map(i=><li key={i.id}>
        <strong>{book.noted.includes(i.id)?'✓ ':''}{i.label}</strong>
        <span>{i.invitation}</span>
      </li>)}</ul>
      <button type="button" disabled={!book.noted.length} onClick={book.clear}>Clear notebook</button>
    </details>
  </>;
}

export function IdeasForNext({book}:{book:Book}){
  return <div className={styles.ideas}>
    {book.discovered.length>0&&<strong role="status">This line · {book.discovered.join(' · ')}</strong>}
    <p><b>Try next</b> {book.invitation}</p>
  </div>;
}

export function Evaluation({score}:{score:ArcadeScore}){
  return <details className={styles.score}>
    <summary>Line score · provisional</summary>
    <div className={styles.total}><b>{score.total} points</b><span>{score.claimIds.length} distinct {score.claimIds.length===1?'claim':'claims'}</span></div>
    {score.awards.map(a=><div key={a.id}><span>{a.label.replace(/ REJECT$/,' REBOUND')}</span><b>+{a.points}</b></div>)}
    <div><span>Run · {score.runDistance.toFixed(1)} m</span><b>+{score.run}</b></div>
    <div><span>Variety</span><b>+{score.secondary}</b></div>
    <p>Clean rebounds score once per feature. Run rewards clear travel after recognition. Variety rewards different claims.</p>
    {score.ruleSet===EXCHANGE_ARCADE_RULE&&<p>A clean railway passage adds 150 once. Only the best linked route adds a bonus. Run and Variety use rebounds alone.</p>}
    <small>Notebook ticks add no points. Rules · {score.ruleSet}</small>
  </details>;
}
