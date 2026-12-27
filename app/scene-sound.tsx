'use client';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {SlidersHorizontal,Volume2,VolumeX,Play,Square,X} from 'lucide-react';
import type {SceneSound} from '@/lib/scene-audio';
import {SCENE_CHANNELS,scenePreferences} from '@/lib/scene-mixer';
import {SEXTETS} from '@/lib/scene-cues';
import css from './scene-sound.module.css';

const worlds={autumn:'Autumn Court',exchange:'Exchange Yard',timber:'Timber Courtyard'};
const percentage=(value:number)=>Math.round(value*100);
function Mixer({sound,close}:{sound:SceneSound;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const {mix,preview,warning,temporary,ready}=useSyncExternalStore(sound.subscribe,sound.snapshot,sound.server);
  const world=sound.world,playing=preview!=='idle',piece=SEXTETS[world];
  const channels=mix.worlds[world];
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>{sound.stopPreview();dialog.close()};
  },[sound]);
  function preset(mode:'full'|'game'|'instruments'){
    sound.change((settings,layers)=>{
      const defaults=scenePreferences().worlds[world];
      for(const [key,row] of Object.entries(layers)){
        row.on=mode==='full'?defaults[key].on:(mode==='game'?['launcher','impacts'].includes(key):key==='pitched');
        if(mode==='full'||row.level===0)row.level=defaults[key].level;
      }
      if(world==='exchange'&&mode==='full')settings.train='freight';
    });
  }
  return <dialog className={css.panel} ref={ref} aria-labelledby="scene-sound-title"
    onCancel={close} onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()}
    onClick={e=>{if(e.target===ref.current){
      const r=e.currentTarget.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    }}}>
    <div className={css.heading}>
      <div><small>Sound · {worlds[world]}</small><h2 id="scene-sound-title">Mix the scene</h2></div>
      <button type="button" aria-label="Close sound menu" onClick={close}><X/></button>
    </div>
    <div className={css.master}>
      <label htmlFor="scene-master">Master</label>
      <input type="range" id="scene-master" min={0} max={100} value={percentage(mix.volume)}
        onChange={e=>sound.change(s=>{s.volume=Number(e.target.value)/100})}/>
      <output>{percentage(mix.volume)}%</output>
      <button type="button" onClick={sound.toggle} aria-pressed={mix.muted}>
        {mix.muted?<VolumeX/>:<Volume2/>}{mix.muted?'Unmute':'Mute'}
      </button>
    </div>
    <button type="button" className={css.listen} disabled={!ready||(!playing&&(mix.muted||mix.volume===0))} onClick={()=>void sound.audition()}>
      {playing?<Square/>:<Play/>}
      <span>{preview==='loading'?'Cancel loading':playing?'Stop sextet':'Play sextet'}</span>
      <span>{piece.name}</span>
    </button>
    <div className={css.presets}>
      <button type="button" onClick={()=>preset('game')}>Game only</button>
      <button type="button" onClick={()=>preset('instruments')}>Instruments only</button>
      <button type="button" onClick={()=>preset('full')}>Reset mix</button>
    </div>
    {world==='exchange'&&<label className={css.select}>Train
      <select value={mix.train} onChange={e=>sound.change(m=>{m.train=e.target.value==='local'?'local':'freight'})}>
        <option value="freight">Passing Freight</option><option value="local">Roof Reply</option>
      </select>
    </label>}
    {world==='exchange'&&<p>Machinery answers rebounds with small knocks. Listen for them between platform bounces.</p>}
    {Object.entries(SCENE_CHANNELS[world]).map(([id,name])=>{
      const channel=channels[id];
      return <div key={id} className={css.row} data-off={!channel.on||undefined}>
        <label><input type="checkbox" checked={channel.on} onChange={()=>sound.change((_,l)=>{l[id].on=!channel.on})}/>{name}</label>
        <input type="range" aria-label={name+' level'} min={0} max={100} disabled={!channel.on} value={percentage(channel.level)}
          onChange={e=>sound.change((_,l)=>{l[id].level=Number(e.target.value)/100})}/>
        <output>{percentage(channel.level)}%</output>
      </div>;
    })}
    <p role="status">{warning||(temporary?'Storage unavailable. This mix lasts for this visit.':
      mix.muted?'Muted in every world.':mix.volume===0?'Master volume is at zero.':
      'Master and mute follow you across worlds. Each place remembers its own mix. Game effects and launcher are live only.')}</p>
    {world==='exchange'&&<a className={css.arrange} href="/counterline/six-lines">Mix &amp; export Six Lines →</a>}
    <a className={css.arrange} href="/counterline/sextets">Arrange three sextets →</a>
    <button type="button" className={css.done} onClick={close}>Done</button>
  </dialog>;
}

export function SoundMenu({sound}:{sound:SceneSound}){
  const [open,setOpen]=useState(false);
  useEffect(()=>{
    function mute(e:KeyboardEvent){
      if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.code!=='KeyM'||
        (e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]')))return;
      e.preventDefault();sound.toggle();
    }
    window.addEventListener('keydown',mute,true);
    return ()=>window.removeEventListener('keydown',mute,true);
  },[sound]);
  return <>
    <button type="button" className={css.trigger} data-place={sound.world} aria-label="Sound menu" title="Sound menu · M to mute"
      aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><SlidersHorizontal/><span>Sound</span></button>
    {open&&createPortal(<Mixer sound={sound} close={()=>setOpen(false)}/>,document.body)}
  </>;
}
