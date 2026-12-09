'use client';
import {useSyncExternalStore} from 'react';
import SpatialLab from '../spatial-lab';
import {BOW_COURT,BOW_COURT_STUDY} from '@/lib/bow-court';
import styles from '../places-architecture/yard-play.module.css';

const FORMS={court:BOW_COURT,study:BOW_COURT_STUDY} as const;
type Form=keyof typeof FORMS;
function subscribe(listener:()=>void){window.addEventListener('popstate',listener);window.addEventListener('bow-court-choice',listener);return()=>{window.removeEventListener('popstate',listener);window.removeEventListener('bow-court-choice',listener);};}
function selected():Form|null{
 if(typeof window==='undefined')return null;
 return new URL(window.location.href).searchParams.get('layout')==='study'?'study':'court';
}
function choose(layout:Form){const url=new URL(window.location.href);if(layout==='court')url.searchParams.delete('layout');else url.searchParams.set('layout',layout);window.history.replaceState(window.history.state,'',url);window.dispatchEvent(new Event('bow-court-choice'));}
export default function BowCourtPage(){
 const layout=useSyncExternalStore(subscribe,selected,()=>null);
 if(layout===null)return <main className={styles.shell}><p>Opening the bow court…</p></main>;
 const config=FORMS[layout];
 return <SpatialLab key={config.id} config={config} playPresentation="yard" yardVersion={<div className={styles.version}><label>Layout <select aria-label="Bow court layout" value={layout} onChange={event=>choose(event.target.value as Form)}><option value="court">Bow Court</option><option value="study">Study bow and two plates</option></select></label><p>Impacts play the pitched timber and metal voices. The bow is the Receiving Bow study&apos;s ten-facet convex hull; what you see is what the ball strikes, and a facet is flat. Changing layout clears the shot and opens that layout&apos;s own line shelf.</p><p>These keeps are physical study lines. They are not Phrase Library phrases, Instrument Foundry imports or Performance Film recordings. <a href="/lab/counterline-playable">New instruments ↗</a></p></div>}/>;
}
