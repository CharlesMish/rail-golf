'use client';
import {useSyncExternalStore} from 'react';
import SpatialLab from '../spatial-lab';
import {PLACES_ARCHITECTURE,PLACES_ARCHITECTURE_REFINED,PLACES_ARCHITECTURE_FORMS,PLACES_ARCHITECTURE_RAMP} from '@/lib/places-architecture';
import styles from './yard-play.module.css';

function subscribe(fn:()=>void){window.addEventListener('popstate',fn);window.addEventListener('yard-layout-choice',fn);return()=>{window.removeEventListener('popstate',fn);window.removeEventListener('yard-layout-choice',fn);};}
const currentLayout=()=>{const choice=new URL(window.location.href).searchParams.get('layout');return choice==='original'?'original':choice==='refined'?'refined':choice==='forms'?'forms':'ramp';};
const serverLayout=()=>null;
function selectLayout(value:string){const url=new URL(window.location.href);if(value==='original'||value==='refined'||value==='forms')url.searchParams.set('layout',value);else url.searchParams.delete('layout');window.history.replaceState(window.history.state,'',url);window.dispatchEvent(new Event('yard-layout-choice'));}

export default function ExchangeYardPage(){
  const layout=useSyncExternalStore(subscribe,currentLayout,serverLayout);
  if(layout===null)return <main className={styles.shell}><p>Opening Exchange Yard…</p></main>;
  const config=layout==='original'?PLACES_ARCHITECTURE:layout==='refined'?PLACES_ARCHITECTURE_REFINED:layout==='forms'?PLACES_ARCHITECTURE_FORMS:PLACES_ARCHITECTURE_RAMP;
  return <SpatialLab key={config.id} config={config} playPresentation="yard" yardVersion={<div className={styles.version}><label>Physical yard <select aria-label="Physical yard version" value={layout} onChange={e=>selectLayout(e.target.value)}><option value="ramp">Loading ramp · Forecourt &amp; Freight</option><option value="forms">Canopy · Forecourt &amp; Freight</option><option value="refined">Refined · Forecourt &amp; Freight</option><option value="original">Original · Forecourt &amp; Service</option></select></label><p>Loading ramp adds one incline to the Canopy yard and nothing else. Each version keeps its own line shelf and its own physical identity. Switching clears the active shot and never fires automatically. Canopy, Refined and Original are the earlier layouts, unchanged, with these same controls.</p><p>The gabled roofs draw their corrected triangle faces. <a href="/lab/roof-comparison">Compare roof rendering</a>.</p></div>}/>;
}
