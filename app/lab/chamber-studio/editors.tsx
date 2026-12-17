'use client';
import {useState} from 'react';
import type {ChamberClip,ChamberPart} from '@/lib/chamber-model';
import styles from './studio.module.css';

type NameProps={value:string;label:string;onApply:(value:string)=>void;className?:string;maxLength?:number};
/** External loads replace the editing buffer; typing never writes storage. */
export function NameEditor(props:NameProps){return <NameField key={props.value} {...props}/>;}
function NameField({value,label,onApply,className,maxLength=80}:NameProps){
 const [text,setText]=useState(value),[error,setError]=useState('');
 const apply=()=>{const next=text.trim();if(!next){setError('Enter a name before saving.');return;}setError('');if(next!==value)onApply(next);};
 return <div className={className} style={{minWidth:0,flex:'1 1 200px'}}><label className={styles.muted}>{label}<input aria-label={label} type="text" maxLength={maxLength} value={text} style={{width:'100%'}} onChange={event=>{setText(event.target.value);setError('');}} onBlur={apply} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/></label>{error&&<p role="alert" className={styles.warning}>{error}</p>}</div>;
}

type PartProps={part:ChamberPart;onApply:(patch:Partial<ChamberPart>)=>void};
export function PartEditor(props:PartProps){return <PartFields key={JSON.stringify(props.part)} {...props}/>;}
function PartFields({part,onApply}:PartProps){
 const [name,setName]=useState(part.name),[gain,setGain]=useState(String(Math.round(part.gain*100))),[pan,setPan]=useState(String(part.pan)),[transpose,setTranspose]=useState(String(part.transpose)),[muted,setMuted]=useState(part.muted),[error,setError]=useState('');
 const apply=()=>{
  const level=Number(gain),position=Number(pan),register=Number(transpose);
  if(!name.trim()||!gain.trim()||!pan.trim()||!transpose.trim()||!Number.isFinite(level)||level<0||level>45||!Number.isFinite(position)||position< -1||position>1||!Number.isInteger(register)||register< -12||register>12){setError('Use a name, level 0–45%, pan −1 to 1, and whole semitones −12 to 12.');return;}
  setError('');onApply({name:name.trim(),gain:level/100,pan:position,transpose:register,muted});
 };
 const changed=name!==part.name||Math.abs(Number(gain)-part.gain*100)>1e-9||Number(pan)!==part.pan||Number(transpose)!==part.transpose||muted!==part.muted;
 return <div className={styles.part}><label className={styles.muted}>Part name<input type="text" aria-label={`${part.id} name`} maxLength={80} value={name} onChange={event=>setName(event.target.value)}/></label><details open={changed||undefined}><summary>Level · pan · register</summary><div className={styles.mix}><label>Level {gain}%<input aria-label={`${part.name} level`} type="range" min={0} max={45} step={1} value={gain} onChange={event=>setGain(event.target.value)}/></label><label>Pan {Number(pan)===0?'center':Number(pan)<0?'left':'right'}<input aria-label={`${part.name} pan`} type="range" min={-1} max={1} step={.1} value={pan} onChange={event=>setPan(event.target.value)}/></label><label>Semitones<input aria-label={`${part.name} semitones`} type="number" min={-12} max={12} step={1} value={transpose} onChange={event=>setTranspose(event.target.value)}/></label><label className={styles.check}><input type="checkbox" checked={muted} onChange={event=>setMuted(event.target.checked)}/>Mute</label></div></details><div className={styles.buttons}><button type="button" onClick={apply} disabled={!changed}>Apply part</button></div>{changed&&<p className={styles.muted}>Pending changes apply together and stop playback.</p>}{error&&<p role="alert" className={styles.warning}>{error}</p>}</div>;
}

type ClipProps={clip:ChamberClip;parts:ChamberPart[];sourceName:string;onApply:(patch:Partial<ChamberClip>)=>void;onRemove:()=>void;onDone:()=>void};
export function ClipEditor(props:ClipProps){return <ClipFields key={JSON.stringify(props.clip)} {...props}/>;}
function ClipFields({clip,parts,sourceName,onApply,onRemove,onDone}:ClipProps){
 const [start,setStart]=useState(String(clip.start)),[repeats,setRepeats]=useState(String(clip.repeats)),[interval,setIntervalValue]=useState(String(clip.interval)),[partId,setPartId]=useState(clip.partId),[error,setError]=useState('');
 const apply=()=>{
  const entrance=Number(start),count=Number(repeats),spacing=Number(interval);
  if(!start.trim()||!repeats.trim()||!interval.trim()||!Number.isFinite(entrance)||entrance<0||entrance>120||!Number.isInteger(count)||count<1||count>16||!Number.isFinite(spacing)||spacing<0||spacing>120||!parts.some(part=>part.id===partId)){setError('Use seconds from 0 to 120, 1–16 performances, and an available part.');return;}
  setError('');onApply({start:entrance,repeats:count,interval:spacing,partId});
 };
 const changed=Number(start)!==clip.start||Number(repeats)!==clip.repeats||Number(interval)!==clip.interval||partId!==clip.partId;
 return <><p>{sourceName}</p><div className={styles.editor}><label>Launch at (seconds)<input type="number" min={0} max={120} step={.1} value={start} onChange={event=>setStart(event.target.value)}/></label><label>Performances<input type="number" min={1} max={16} step={1} value={repeats} onChange={event=>setRepeats(event.target.value)}/></label><label>Launch interval (seconds)<input type="number" min={0} max={120} step={.1} value={interval} onChange={event=>setIntervalValue(event.target.value)}/></label><label>Part<select value={partId} onChange={event=>setPartId(event.target.value)}>{parts.map(part=><option key={part.id} value={part.id}>{part.name}</option>)}</select></label></div><div className={styles.buttons}><button type="button" className={styles.primary} onClick={apply} disabled={!changed}>Apply entrance</button><button type="button" onClick={onDone}>Done / add another</button><button type="button" onClick={onRemove}>Remove entrance</button></div>{changed&&<p className={styles.muted}>Pending changes apply together. Done discards unapplied edits.</p>}{error&&<p role="alert" className={styles.warning}>{error}</p>}</>;
}
