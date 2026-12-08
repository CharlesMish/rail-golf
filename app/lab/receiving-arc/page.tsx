'use client';
import {useSyncExternalStore} from 'react';
import SpatialLab from '../spatial-lab';
import {RECEIVING_ARC_BULGE,RECEIVING_ARC_CUP,RECEIVING_ARC_DAMPED,RECEIVING_ARC_FLAT} from '@/lib/receiving-arc';
import styles from '../places-architecture/yard-play.module.css';

const FORMS={bulge:RECEIVING_ARC_BULGE,flat:RECEIVING_ARC_FLAT,cup:RECEIVING_ARC_CUP,damped:RECEIVING_ARC_DAMPED} as const;
type Form=keyof typeof FORMS;
function subscribe(listener:()=>void){window.addEventListener('popstate',listener);window.addEventListener('receiving-arc-choice',listener);return()=>{window.removeEventListener('popstate',listener);window.removeEventListener('receiving-arc-choice',listener);};}
function selected():Form|null{
  if(typeof window==='undefined')return null;
  const shape=new URL(window.location.href).searchParams.get('shape');
  return shape==='flat'||shape==='cup'||shape==='damped'?shape:'bulge';
}
function choose(shape:Form){const url=new URL(window.location.href);if(shape==='bulge')url.searchParams.delete('shape');else url.searchParams.set('shape',shape);window.history.replaceState(window.history.state,'',url);window.dispatchEvent(new Event('receiving-arc-choice'));}
export default function ReceivingArcPage(){
  const shape=useSyncExternalStore(subscribe,selected,()=>null);
  if(shape===null)return <main className={styles.shell}><p>Opening the receiving bow…</p></main>;
  const config=FORMS[shape];
  return <SpatialLab key={config.id} config={config} playPresentation="yard" yardVersion={<div className={styles.version}><label>Receiving form <select aria-label="Receiving form" value={shape} onChange={event=>choose(event.target.value as Form)}><option value="bulge">Faceted bow</option><option value="flat">Flat wall</option><option value="cup">Recessed cup</option><option value="damped">Dull flat wall</option></select></label><p>The bow, the flat wall, and the cup share one footprint and the bank’s existing bounce. The dull wall is the same box with the block’s existing bounce. Side plates stay put. Changing forms clears the shot and opens that form’s own line shelf.</p><p>What you see is the collision surface. A facet is flat. The bow does not carry the ball along a smooth curve. These keeps are physical study lines. They are not Instrument Foundry imports and they are not Performance Film recordings.</p></div>}/>;
}
