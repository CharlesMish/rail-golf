'use client';
import Link from "next/link";
import {useEffect,useRef,useState} from 'react';
import {comparisonExcerpt,createYardAudio,YARD_VOICES,type Excerpt} from '@/lib/yard-music-audio';
import css from './room.module.css';

const choices=[
  ['heartwood-marimba-dry-v1','Listen for the wood ringing after the tap.'],
  ['heartwood-rosewood-dry-v1','Listen for a brighter edge at the start.'],
  ['heartwood-marimba-damped-v1','The same first 60 ms as Concert Marimba, then a quicker fade.'],
  ['heartwood-muted-bronze-dry-v1','Listen for two metal tones beating together.'],
];
const windows:Record<Excerpt,string>={opening:'First note',cluster:'Closest four',whole:'Whole line'};
type Strike={time:number;note:string;hz:number;normalSpeed:number};
export function ListeningRoom({strikes}:{strikes:Strike[]}){
  const [excerpt,setExcerpt]=useState<Excerpt>('opening');
  const [voice,setVoice]=useState('');
  const [notice,setNotice]=useState('');
  const audio=useRef<ReturnType<typeof createYardAudio>|null>(null);
  useEffect(()=>()=>{
    audio.current?.dispose();
    audio.current=null;
  },[]);
  const play=(id:string)=>{
    const bus=audio.current??=createYardAudio(({notice,playing})=>{
      if(notice!==undefined){setNotice(notice);if(notice)setVoice('');}
      if(playing===false)setVoice('');
    });
    bus.stop();
    setVoice(id);
    bus.replay(id,{strikes},null,0,excerpt);
  };
  const shown=comparisonExcerpt({strikes},excerpt).strikes;
  const notes=shown.map(s=>strikes.find(o=>o.hz===s.hz)?.note).join('  ');
  return <main className={css.room}>
    <div className={css.page}>
      <nav><Link prefetch={false} href="/">← Rail Golf</Link><a href="/counterline/resonance">Play Exchange</a><a href="/counterline/journeys">Journeys →</a></nav>
      <header><span>Counterline · Exchange Yard</span><h1>One line, four voices</h1>
        <p>Choose a passage, then tap a voice. Each plays the same recorded impacts at the same speed and pitch. Switch whenever you like.</p>
      </header>
      <div className={css.windows} role="group" aria-label="Passage">
        {(Object.keys(windows) as Excerpt[]).map(key=><button key={key} aria-pressed={key===excerpt} onClick={()=>{audio.current?.stop();setExcerpt(key);}}>{windows[key]}</button>)}
      </div>
      <div className={css.transport}>
        <span>{notes}</span>
        <button disabled={!voice} onClick={()=>audio.current?.stop()}>■ Stop</button>
      </div>
      <div className={css.voices}>
        {choices.map(([id,hint])=><button key={id} aria-label={YARD_VOICES[id]} aria-pressed={id===voice} onClick={()=>play(id)}>
          <strong>{YARD_VOICES[id]}</strong><span>{hint}</span>
        </button>)}
      </div>
      <p role="status">{notice|| (voice?'Playing · '+YARD_VOICES[voice]:'Solo · no launcher, companions or added room sound')}</p>
    </div>
  </main>;
}
