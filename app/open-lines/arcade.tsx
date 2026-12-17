'use client';

import {useImperativeHandle,useRef,useState,useSyncExternalStore,type MouseEvent,type Ref} from 'react';
import {exchangeArcade,timberArcade,type ArcadeScore} from '@/lib/line-arcade';
import type {LineEvidence} from '@/lib/line-score';
import type {SpatialFlight} from '@/lib/spatial-lab-session';
import styles from './arcade.module.css';

// A display preference shared by these two destinations. No shot, notebook,
// score or challenge state is written here. Ignore unknown future formats.
const key='rail-golf:line-display:v1';
const known=(raw:string|null)=>raw===null||raw==='explore'||raw==='score';

// Take a single snapshot on entry. A preference change in another tab
// must never switch a player's HUD during a shot.
const explore=()=>false;
const onEntry=()=>()=>{};
function readOnEntry() {
  let initial:boolean|undefined;
  return ()=>{
    if(initial===undefined){
      try {initial=window.localStorage.getItem(key)==='score';}
      catch {initial=false;}
    }
    return initial;
  };
}

export function useArcade(enabled:boolean) {
  const [read]=useState(readOnEntry);
  const initial=useSyncExternalStore(onEntry,enabled?read:explore,explore);
  const [score,setScore]=useState<boolean|null>(null);
  const [temporary,setTemporary]=useState(false);
  function select(next:boolean) {
    if(!enabled)return;
    setScore(next);
    try {
      const storage=window.localStorage;
      if(!known(storage.getItem(key))){setTemporary(true);return;}
      storage.setItem(key,next?'score':'explore');
      setTemporary(false);
    } catch {setTemporary(true);}
  }
  return {score:enabled&&(score??initial),select,temporary};
}

type Display=ReturnType<typeof useArcade>;
export function ScoreMode({display,disabled}:{display:Display;disabled?:boolean}) {
  function choose(event:MouseEvent<HTMLButtonElement>,score:boolean) {
    display.select(score);
    // Pointer players can aim or fire immediately. Keyboard activation
    // retains the native focus ring and the player's place in the group.
    if(event.detail>0)event.currentTarget.blur();
  }
  return <section className={styles.selector} role="group" aria-label="Line display">
    <button type="button" disabled={disabled} aria-pressed={!display.score} onClick={event=>choose(event,false)}>Explore</button>
    <button type="button" disabled={disabled} aria-pressed={display.score} onClick={event=>choose(event,true)}>Score</button>
    {display.temporary&&<small role="status">Mode for this visit only</small>}
  </section>;
}

type Feed=LineEvidence[]|SpatialFlight;
export type LiveDisplay={sample:(feed:Feed)=>void};
type Caption={id:string;label:string;points:number};
type Reading={total:number;run:number;caption?:Caption};

// Read from the render loop. Neither the fixed-step simulation nor the
// recording contracts need to know whether the display is switched on.
export function LiveScore({ref,yard}:{ref:Ref<LiveDisplay>;yard:'timber'|'exchange'}) {
  const [reading,setReading]=useState<Reading>({total:0,run:0});
  const last=useRef({size:0,elapsed:0,total:0});
  useImperativeHandle(ref,()=>({
    sample(feed) {
      const prior=last.current;
      const timber=Array.isArray(feed);
      const size=timber?feed.length:feed.evidence.length;
      // Timber appends each run milestone. Exchange updates one snapshot
      // in place, so also sample that at most ten times per simulation second.
      if(size===prior.size && (timber||feed.elapsed-prior.elapsed<.1))return;
      const score=timber?timberArcade(feed):exchangeArcade(feed,true);
      last.current={size,elapsed:timber?0:feed.elapsed,total:score.total};
      if(score.total!==prior.total) {
        setReading({total:score.total,run:score.run,caption:score.awards.at(-1)});
      }
    },
  }),[]);
  return <div className={styles.live} data-yard={yard} aria-label="Live line score">
    <div className={styles.tally}>
      <b key={reading.total}>{reading.total}</b>
      <span>PTS</span>
      {reading.run>0&&<small>Run +{reading.run}</small>}
    </div>
    <div role="status" aria-atomic="true">
      {reading.caption&&<div key={reading.caption.id} className={styles.trick}>
        <strong>{reading.caption.label}</strong><span>+{reading.caption.points}</span>
      </div>}
    </div>
  </div>;
}

export function FinalScore({score}:{score:ArcadeScore}) {
  const best=score.awards.reduce<Caption|undefined>((a,b)=>!a||b.points>=a.points?b:a,undefined);
  return <div className={styles.finish} role="status" aria-label="Final line score" data-rule={score.ruleSet}>
    <div className={styles.tally}><b>{score.total}</b><span>PTS</span></div>
    <strong>{best?.label??'Open flight'}</strong>
  </div>;
}
