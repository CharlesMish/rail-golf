'use client';
import {memo,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from 'react';
import {fitScoreAfterPrevious,fitScoreToGap,prepareScoreEditing,previewScorePlacement,snapScoreTime,type ScoreClip,type ScoreComposition,type ScoreGrid} from '@/lib/counterline-score-model';
import {scorePitchContours,scorePitchRange,scoreTimeLabel,scoreMidiLabel,transposeScoreContour,type ScoreContour,type ScoreNote} from '@/lib/counterline-score-view';
import type {ScoreAudioPlan} from '@/lib/counterline-score-audio';
import styles from './timeline.module.css';

type Props={score:ScoreComposition;selected:string;onSelect:(id:string)=>void;onChange:(score:ScoreComposition,label:string)=>void;onPreviewStart:()=>void;originalPitches?:boolean;audioPlan?:ScoreAudioPlan|null;time?:number;playing?:boolean};
type EditContext=ReturnType<typeof prepareScoreEditing>;
type Preview=ReturnType<typeof previewScorePlacement>;
type Metadata={clip:ScoreClip;sourceName:string;duration:number;contour:ScoreContour};
type Timing={launch:number;first:number|null;firstAudible:number|null;last:number|null;landing:number;tail:number};
type Pending={base:ScoreComposition;clipId:string;patch:Partial<ScoreClip>;result:Preview;mode:'drag'|'edit'|'fit'};
const seconds=(value:number|null)=>value===null?'none':`${value.toFixed(3)} s`;
const numeric=(value:number)=>String(Number(value.toFixed(9)));
function timingFor(clip:ScoreClip,meta:Metadata,repeat=0):Timing{
 const notes=meta.contour.notes,qualifying=notes.find(note=>note.qualifying),positive=notes.filter(note=>note.audible);
 const launch=clip.start-(clip.anchor==='impact'?(qualifying?.time??0)/clip.rate:0)+repeat*clip.interval;
 const first=qualifying?launch+qualifying.time/clip.rate:null,firstAudible=positive.length?launch+positive[0].time/clip.rate:null;
 const last=positive.length?launch+positive[positive.length-1].time/clip.rate:null,landing=launch+meta.duration/clip.rate;
 return {launch,first,firstAudible,last,landing,tail:last===null?landing:last+2.4};
}
function editError(error:unknown){return error instanceof Error?error.message:String(error);}

/** Direct editing uses cached, validated source metadata. Pointer moves never
 * validate/copy physical captures, schedule audio, or change saved composition. */
export default memo(function ScoreTimeline({score,selected,onSelect,onChange,onPreviewStart,originalPitches=false,time=0,playing=false}:Props){
 const context=useMemo(()=>prepareScoreEditing(score),[score]);
 const contours=useMemo(()=>scorePitchContours(score,{originalPitches}),[score,originalPitches]);
 const metadata=useMemo(()=>new Map(score.clips.map(clip=>{const source=score.sources.find(value=>value.id===clip.sourceId)!;return [clip.id,{clip,sourceName:source.name,duration:Number(source.line.terminal.elapsed),contour:contours.find(value=>value.clipId===clip.id)!}];})),[score,contours]);
 const [zoom,setZoom]=useState(38),[pendingState,setPending]=useState<Pending|null>(null),[feedback,setFeedback]=useState(''),[tempo,setTempo]=useState<string|null>(null);
 const pending=pendingState?.base===score?pendingState:null;
 const previewMetadata=useMemo(()=>{
  if(!pending?.result.plan)return null;
  const meta=metadata.get(pending.clipId);if(!meta)return null;
  const target=score.parts.find(part=>part.id===(pending.patch.partId??meta.clip.partId))!,original=score.parts.find(part=>part.id===meta.clip.partId)!;
  return target.id===original.id?meta:{...meta,contour:transposeScoreContour(meta.contour,target.transpose-original.transpose,target.muted||target.gain===0)};
 },[pending,metadata,score.parts]);
 const range=useMemo(()=>scorePitchRange(previewMetadata?[...contours,previewMetadata.contour]:contours),[contours,previewMetadata]);
 const scroll=useRef<HTMLDivElement>(null),drag=useRef<{base:ScoreComposition;pointer:number;clipId:string;x:number;scroll:number;start:number;patch:Partial<ScoreClip>;moved:boolean;pending:Pending|null}|null>(null);
 const committedTimings=useMemo(()=>score.clips.flatMap(clip=>Array.from({length:clip.repeats},(_,repeat)=>timingFor(clip,metadata.get(clip.id)!,repeat))),[score,metadata]);
 const preRoll=Math.max(0,...committedTimings.map(value=>-value.launch)),minTime=Math.floor(-preRoll)-1;
 const maxTime=Math.max(16,Math.ceil(Math.max(0,...committedTimings.map(value=>Math.max(value.landing,value.tail)))+6)),width=(maxTime-minTime)*zoom;
 const x=(value:number)=>(value-minTime)*zoom;
 const step=score.grid.snap?60/score.grid.bpm/score.grid.subdivision:.01;
 const active=metadata.get(selected);
 const preview=(clipId:string,patch:Partial<ScoreClip>,mode:Pending['mode'])=>{
  try{const value={base:score,clipId,patch,result:previewScorePlacement(context,clipId,patch),mode};setPending(value);return value;}
  catch(error){setFeedback(editError(error));return null;}
 };
 const commit=(value:Pending,label:string)=>{
  if(value.base!==score){setPending(null);setFeedback('This preview belonged to an earlier edit. Preview the placement again.');return;}
  if(!value.result.valid){setFeedback(value.result.error||'This placement conflicts. The saved arrangement is unchanged.');return;}
  onPreviewStart();onChange(value.result.score,label);setPending(null);setFeedback(`${label}. Other phrases have not moved.`);
 };
 const choose=(id:string)=>{if(selected!==id){setPending(null);setFeedback('');}onSelect(id);};
 const begin=(event:PointerEvent<HTMLButtonElement>,clipId:string)=>{
  if(event.button!==0)return;
  event.preventDefault();onPreviewStart();choose(clipId);
  event.currentTarget.setPointerCapture(event.pointerId);
  const patch=pending?.clipId===clipId?pending.patch:{};
  drag.current={base:score,pointer:event.pointerId,clipId,x:event.clientX,scroll:scroll.current?.scrollLeft??0,start:patch.start??metadata.get(clipId)!.clip.start,patch,moved:false,pending:null};
 };
 const move=(event:PointerEvent<HTMLButtonElement>)=>{
  const gesture=drag.current;if(!gesture||gesture.pointer!==event.pointerId)return;
  if(gesture.base!==score){
   drag.current=null;
   if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
   setPending(null);setFeedback('The arrangement changed during this gesture. Start a new move; the newer edit is preserved.');return;
  }
  const pixels=event.clientX-gesture.x+(scroll.current?.scrollLeft??0)-gesture.scroll;
  if(Math.abs(pixels)<3&&!gesture.moved)return;
  gesture.moved=true;
  const entrance=Math.max(0,Math.min(120,gesture.start+pixels/zoom));
  const start=score.grid.snap?snapScoreTime(entrance,score.grid):entrance;
  gesture.pending=preview(gesture.clipId,{...gesture.patch,start},'drag');
 };
 const end=(event:PointerEvent<HTMLButtonElement>)=>{
  const gesture=drag.current;if(!gesture||gesture.pointer!==event.pointerId)return;
  if(gesture.base!==score){
   drag.current=null;
   if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
   setPending(null);setFeedback('The arrangement changed during this gesture. Start a new move; the newer edit is preserved.');return;
  }
  drag.current=null;
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  if(gesture.moved&&gesture.pending)commit(gesture.pending,'Moved phrase');
 };
 const cancel=()=>{drag.current=null;setPending(null);setFeedback('Move cancelled. The saved arrangement is unchanged.');};
 const nudge=(clipId:string,direction:number,fine=false)=>{
  onPreviewStart();choose(clipId);const patch=pending?.clipId===clipId?pending.patch:{},clip={...metadata.get(clipId)!.clip,...patch};
  const amount=fine ? .01 : step,start=Math.max(0,Math.min(120,clip.start+direction*amount));
  const value=preview(clipId,{...patch,start},'edit');if(value)commit(value,`Moved phrase ${direction<0?'earlier':'later'}`);
 };
 const keyMove=(event:KeyboardEvent<HTMLButtonElement>,clipId:string)=>{
  if(event.key==='Escape'){event.preventDefault();cancel();return;}
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();nudge(clipId,(event.key==='ArrowLeft'?-1:1)*(event.shiftKey?10:1),event.altKey);}
 };
 const fit=(kind:'previous'|'gap')=>{
  if(!active)return;onPreviewStart();
  try{const patch=pending?.clipId===active.clip.id?pending.patch:undefined;const result=kind==='previous'?fitScoreAfterPrevious(context,active.clip.id,patch):fitScoreToGap(context,active.clip.id,patch?.start,patch);
   const proposed=result.score.clips.find(clip=>clip.id===active.clip.id)!;
   setPending({base:score,clipId:active.clip.id,patch:{start:proposed.start,anchor:proposed.anchor,rate:proposed.rate,repeats:proposed.repeats,interval:proposed.interval,partId:proposed.partId},result,mode:'fit'});setFeedback('Exact fit preview. Apply placement to commit; grid snapping does not round this boundary.');
  }catch(error){setFeedback(editError(error));}
 };
 const updateGrid=(patch:Partial<ScoreGrid>)=>{onPreviewStart();setPending(null);setFeedback('Reference grid changed. Existing phrase times stay exactly where they were.');onChange({...score,grid:{...score.grid,...patch}},'Changed reference grid');};
 const applyTempo=()=>{const bpm=Number(tempo??score.grid.bpm);if(!Number.isFinite(bpm)||bpm<30||bpm>240){setFeedback('Use a reference tempo between 30 and 240 BPM.');return;}updateGrid({bpm});setTempo(null);};
 const ticks=useMemo(()=>{
  const beat=60/score.grid.bpm;
  let spacing=score.grid.view==='seconds'?(zoom<25?4:zoom<55?2:1):(beat*zoom<38?beat*4:beat);
  while((maxTime-minTime)/spacing>180)spacing*=2;
  const first=Math.ceil(minTime/spacing),last=Math.floor(maxTime/spacing);
  return Array.from({length:last-first+1},(_,index)=>(index+first)*spacing);
 },[score.grid,zoom,minTime,maxTime]);
 const gridSpacing=(score.grid.view==='seconds'?1:60/score.grid.bpm/score.grid.subdivision)*zoom;
 const visibleSpacing=gridSpacing<6?gridSpacing*Math.ceil(6/gridSpacing):gridSpacing;
 const rulerStyle={'--grid-step':`${visibleSpacing}px`,'--grid-origin':`${x(0)}px`} as CSSProperties;
 const inspected=active?{...active.clip,...(pending?.clipId===selected&&pending.result.plan?pending.patch:{})}:null;
 const displayedMetadata=previewMetadata?.clip.id===selected?previewMetadata:active;
 const inspectedTiming=displayedMetadata&&inspected?timingFor(inspected,displayedMetadata):null;
 return <section className={styles.score} aria-label="Arrangement score">
  <div className={styles.toolbar}>
   <div className={styles.tempo}><label>Reference BPM<input aria-label="Composition BPM" type="number" min={30} max={240} step={1} value={tempo??score.grid.bpm} onChange={event=>setTempo(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')applyTempo();}}/></label><button onClick={applyTempo} disabled={tempo===null}>Set grid</button></div>
   <label>Ruler<select aria-label="Timeline ruler" value={score.grid.view} onChange={event=>updateGrid({view:event.target.value as ScoreGrid['view']})}><option value="beats">Bars / beats · 4/4</option><option value="seconds">Seconds</option></select></label>
   <label className={styles.check}><input type="checkbox" checked={score.grid.snap} onChange={event=>updateGrid({snap:event.target.checked})}/>Snap entrances</label>
   <label>Grid<select aria-label="Beat subdivision" value={score.grid.subdivision} onChange={event=>updateGrid({subdivision:Number(event.target.value) as ScoreGrid['subdivision']})}><option value={1}>Beat</option><option value={2}>Half beat</option><option value={4}>Quarter beat</option><option value={8}>Eighth beat</option></select></label>
   <label className={styles.zoom}>Zoom<input aria-label="Timeline zoom" type="range" min={18} max={130} step={2} value={zoom} onChange={event=>setZoom(Number(event.target.value))}/></label>
   <button onClick={()=>scroll.current?.scrollTo({left:Math.max(0,x(0)-30),behavior:'smooth'})}>Go to bar 1</button>
  </div>
  <p id="score-move-help" className={styles.help}>Drag a phrase’s move handle. Left / right keys move by {score.grid.snap?'one grid step':'0.01 s'}; Alt uses 0.01 s, Shift uses ten steps. Repeats move together. BPM changes the ruler, never the recordings.</p>
  <div ref={scroll} className={styles.scroll} tabIndex={0} aria-label="Score timeline; scroll horizontally to navigate" onKeyDown={event=>{if(event.key==='Escape')cancel();}}>
   <div className={styles.canvas} style={{width:width+142}}>
    <div className={styles.rulerRow}><div className={styles.corner}>Absolute pitch</div><div className={styles.ruler} style={{width,...rulerStyle}}>{ticks.map(tick=><span key={tick} style={{left:x(tick)}}>{scoreTimeLabel(tick,score.grid)}</span>)}<strong className={styles.barOne} style={{left:x(0)}}>1 · musical zero</strong></div></div>
    {score.parts.map((part,partIndex)=><div className={styles.track} key={part.id}>
     <div className={styles.trackLabel}><strong>{part.name}</strong>{part.muted&&<small>Muted</small>}<div className={styles.pitchAxis}>{Array.from({length:(range.max-range.min)/12+1},(_,i)=>range.min+i*12).map(midi=><span key={midi} style={{top:`${(range.max-midi)/(range.max-range.min)*100}%`}}>{scoreMidiLabel(midi)}</span>)}</div></div>
     <div className={styles.lane} style={{width,...rulerStyle}}>
      <i className={styles.preRoll} style={{width:x(0)}}/><i className={styles.zero} style={{left:x(0)}}/>
      {Array.from({length:(range.max-range.min)/12+1},(_,i)=><i className={styles.pitchRule} key={i} style={{top:36+i*90/((range.max-range.min)/12)}}/>)}
      {score.clips.filter(clip=>clip.partId===part.id).flatMap(clip=>{
       const meta=metadata.get(clip.id)!,proposed=pending?.clipId===clip.id&&pending.result.plan?{...clip,...pending.patch}:null;
       return Array.from({length:clip.repeats},(_,repeat)=>{const timing=timingFor(clip,meta,repeat);return <PhraseBlock key={`${clip.id}:${repeat}`} clip={clip} meta={meta} timing={timing} repeat={repeat} range={range} zoom={zoom} left={x(timing.launch)} color={partIndex} selected={selected===clip.id} faded={!!proposed} onSelect={()=>choose(clip.id)} onPointerDown={event=>begin(event,clip.id)} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onKeyDown={event=>keyMove(event,clip.id)}/>;});
      })}
      {pending?.result.plan&&metadata.has(pending.clipId)&&(()=>{const meta=previewMetadata??metadata.get(pending.clipId)!,clip={...meta.clip,...pending.patch};if(clip.partId!==part.id)return null;return Array.from({length:Math.min(16,clip.repeats)},(_,repeat)=>{const timing=timingFor(clip,meta,repeat);return <PhraseBlock key={`preview:${repeat}`} clip={clip} meta={meta} timing={timing} repeat={repeat} range={range} zoom={zoom} left={x(timing.launch)} color={partIndex} selected invalid={!pending.result.valid} preview/>;});})()}
      {playing&&<i className={styles.playhead} style={{left:x(time-preRoll)}}/>}
     </div>
    </div>)}
   </div>
  </div>
  <div className={styles.legend}><span><i className={styles.legendApproach}/>Approach flight</span><span><i className={styles.legendNote}/>Musical impact</span><span><i className={styles.legendLanding}/>Landing / flight end</span><span><i className={styles.legendTail}/>Natural tail allowance</span><span>Hollow mark: silent physical contact</span></div>
  <div className={styles.feedback} data-valid={pending?.result.valid??true} role={pending&&!pending.result.valid?'alert':'status'} aria-live="polite">
   {pending&&!pending.result.valid?<><strong>Placement conflicts.</strong> {pending.result.error} The saved arrangement is unchanged.</>:pending?<><strong>Placement preview.</strong> Launch {seconds(inspectedTiming?.launch??null)} · first qualifying impact {seconds(inspectedTiming?.first??null)} · flight ends {seconds(inspectedTiming?.landing??null)}. {pending.mode==='drag'?'Release to apply.':'Apply placement to commit.'}</>:feedback||`All lanes use the same ${scoreMidiLabel(range.min)}–${scoreMidiLabel(range.max)} pitch scale. ${preRoll.toFixed(3)} s of physical pre-roll is retained before bar 1.`}
  </div>
  {pending?.result.audioError&&<p className={styles.error} role="alert">{pending.result.audioError} This placement can be kept for editing, but playback and WAV export are unavailable until the attack budget fits.</p>}
  {active&&<div className={styles.editor}>
   <div className={styles.editorHeading}><div><small>Selected contribution</small><h3>{active.sourceName}</h3></div><button onClick={()=>{setPending(null);onSelect('');}}>Close placement</button></div>
   <PlacementFields key={JSON.stringify(active.clip)} clip={active.clip} score={score} context={context} pending={pending?.clipId===active.clip.id?pending:null} onPreviewStart={onPreviewStart} onPreview={(patch)=>preview(active.clip.id,patch,'edit')} onCommit={(value)=>commit(value,'Applied placement')} onCancel={()=>{setPending(null);setFeedback('Placement preview discarded.');}} onNudge={direction=>nudge(active.clip.id,direction)} onFit={fit}/>
   {inspectedTiming&&<TimingReceipt timing={inspectedTiming} rate={inspected!.rate} repeats={inspected!.repeats} interval={inspected!.interval}/>}
   <details className={styles.noteDetails}><summary>Read the impact score · {displayedMetadata!.contour.notes.length} captured contacts</summary><p>Times below follow the preview and selected pitch interpretation. Surface assignments remain read-only here.</p><div className={styles.tableScroll}><table><thead><tr><th>Pitch</th><th>Musical time</th><th>Surface</th><th>Contribution</th></tr></thead><tbody>{displayedMetadata!.contour.notes.map(note=><tr key={note.index}><td>{note.note}</td><td>{seconds((inspectedTiming?.launch??0)+note.time/(inspected?.rate??1))}</td><td>{note.piece}</td><td>{!note.audible?'Silent contact':displayedMetadata!.contour.muted?'Part muted':note.qualifying?'Musical impact':'Quiet impact'}</td></tr>)}</tbody></table></div></details>
  </div>}
 </section>;
});

type BlockProps={clip:ScoreClip;meta:Metadata;timing:Timing;repeat:number;range:{min:number;max:number};zoom:number;left:number;color:number;selected?:boolean;faded?:boolean;preview?:boolean;invalid?:boolean;onSelect?:()=>void;onPointerDown?:(event:PointerEvent<HTMLButtonElement>)=>void;onPointerMove?:(event:PointerEvent<HTMLButtonElement>)=>void;onPointerUp?:(event:PointerEvent<HTMLButtonElement>)=>void;onPointerCancel?:()=>void;onKeyDown?:(event:KeyboardEvent<HTMLButtonElement>)=>void};
const PhraseBlock=memo(function PhraseBlock({clip,meta,timing,repeat,range,zoom,left,color,selected,faded,preview,invalid,onSelect,...handlers}:BlockProps){
 const width=(timing.landing-timing.launch)*zoom,height=90;
 const y=(note:ScoreNote)=>note.midi===null?height-2:(range.max-note.midi)/(range.max-range.min)*height;
 const noteX=(note:ScoreNote)=>note.time/clip.rate*zoom;
 const first=timing.firstAudible===null?width:(timing.firstAudible-timing.launch)*zoom;
 return <div className={styles.clip} data-color={color%4} data-selected={!!selected} data-faded={!!faded} data-preview={!!preview} data-invalid={!!invalid} data-muted={meta.contour.muted} style={{left,width:Math.max(2,width)}}>
  {timing.last!==null&&<i className={styles.tail} style={{left:(timing.last-timing.launch)*zoom,width:2.4*zoom}}/>}
  <div className={styles.clipFace}>
   <div className={styles.clipHeader}>{preview?<span>{meta.sourceName}</span>:<button className={styles.selectClip} onClick={onSelect} title={meta.sourceName} aria-label={`Select ${meta.sourceName}, performance ${repeat+1}, launch ${seconds(timing.launch)}, flight end ${seconds(timing.landing)}`}>{meta.sourceName}</button>}{!preview&&<button className={styles.moveHandle} aria-label={`Move ${meta.sourceName}, performance ${repeat+1}`} aria-describedby="score-move-help" title="Drag to move; use left/right keys for precise placement" {...handlers}>⠿</button>}</div>
   <div className={styles.approach} style={{width:Math.max(0,first)}}/>
   <svg className={styles.notes} width={width} height={height} aria-hidden="true" overflow="visible">
    {meta.contour.notes.length>1&&<polyline points={meta.contour.notes.filter(note=>note.midi!==null).map(note=>`${noteX(note)},${y(note)}`).join(' ')} fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="1"/>}
    {meta.contour.notes.map(note=><g key={note.index}><title>{note.note} · {seconds(timing.launch+note.time/clip.rate)} · {note.piece} · {note.hz.toFixed(2)} Hz</title><rect x={noteX(note)-3} y={y(note)-2.5} width={6} height={5} rx={1} fill={note.audible?'currentColor':'white'} stroke="currentColor" opacity={note.audible?(note.qualifying?1:.45):.65}/></g>)}
   </svg>
   <i className={styles.landing}/><span className={styles.clipCaption}>{clip.rate!==1?`${clip.rate.toFixed(2)}× · `:''}{repeat>0?`repeat ${repeat+1}`:'recorded flight'}</span>
  </div>
 </div>;
});

function TimingReceipt({timing,rate,repeats,interval}:{timing:Timing;rate:number;repeats:number;interval:number}){
 return <div className={styles.receipt}><dl><div><dt>Launch</dt><dd>{seconds(timing.launch)}</dd></div><div><dt>First qualifying impact</dt><dd>{seconds(timing.first)}</dd></div><div><dt>Last audible impact</dt><dd>{seconds(timing.last)}</dd></div><div><dt>Landing / flight end</dt><dd>{seconds(timing.landing)}</dd></div><div><dt>Last-note tail allowance</dt><dd>{seconds(timing.tail)}</dd></div></dl><p>{rate===1?'Original recorded timing.':`${rate.toFixed(2)}× recorded playback; source history and pitch are unchanged by rate.`} {repeats>1?`${repeats} performances, ${interval.toFixed(3)} s between entrances. Every repeated flight must fit.`:''} Acoustic tails may overlap another flight.</p></div>;
}

type FieldsProps={clip:ScoreClip;score:ScoreComposition;context:EditContext;pending:Pending|null;onPreviewStart:()=>void;onPreview:(patch:Partial<ScoreClip>)=>Pending|null;onCommit:(pending:Pending)=>void;onCancel:()=>void;onNudge:(direction:number)=>void;onFit:(kind:'previous'|'gap')=>void};
function PlacementFields({clip,score,context,pending,onPreviewStart,onPreview,onCommit,onCancel,onNudge,onFit}:FieldsProps){
 const [fields,setFields]=useState({start:numeric(clip.start),rate:String(clip.rate),repeats:String(clip.repeats),interval:numeric(clip.interval),anchor:clip.anchor,partId:clip.partId});
 const [error,setError]=useState('');
 const change=(patch:Partial<typeof fields>)=>{
  onPreviewStart();const proposedStart=pending?.mode==='fit'||pending?.mode==='drag'?numeric(pending.patch.start??clip.start):fields.start;const next={...fields,start:proposedStart,...patch};setFields(next);
  const numericFields=[next.start,next.rate,next.repeats,next.interval];
  if(numericFields.some(value=>!value.trim()||!Number.isFinite(Number(value)))){setError('Complete each timing field with a finite number before applying.');onCancel();return;}
  setError('');onPreview({start:Number(next.start),rate:Number(next.rate),repeats:Number(next.repeats),interval:Number(next.interval),anchor:next.anchor,partId:next.partId});
 };
 const displayedStart=pending?.mode==='fit'||pending?.mode==='drag'?numeric(pending.patch.start??clip.start):fields.start;
 const apply=()=>{
  if(pending){onCommit(pending);return;}
  try{const patch={start:Number(fields.start),rate:Number(fields.rate),repeats:Number(fields.repeats),interval:Number(fields.interval),anchor:fields.anchor,partId:fields.partId};const result=previewScorePlacement(context,clip.id,patch);onCommit({base:score,clipId:clip.id,patch,result,mode:'edit'});}catch(error){setError(editError(error));}
 };
 const snap=()=>{const value=Number(displayedStart);if(Number.isFinite(value))change({start:numeric(snapScoreTime(value,{...score.grid,snap:true}))});};
 const cancel=()=>{setFields({start:numeric(clip.start),rate:String(clip.rate),repeats:String(clip.repeats),interval:numeric(clip.interval),anchor:clip.anchor,partId:clip.partId});setError('');onCancel();};
 return <><div className={styles.fields}>
  <label>Place by<select aria-label="Placement anchor" value={fields.anchor} onChange={event=>change({anchor:event.target.value as ScoreClip['anchor']})}><option value="impact">First qualifying impact</option><option value="launch">Physical launch</option></select></label>
  <label>Musical entrance · seconds<input aria-label="Exact musical entrance" type="number" min={0} max={120} step={.001} value={displayedStart} onChange={event=>change({start:event.target.value})} onKeyDown={event=>{if(event.key==='Enter'&&!error)apply();}}/></label>
  <label>Part<select aria-label="Placement part" value={fields.partId} onChange={event=>change({partId:event.target.value})}>{score.parts.map(part=><option key={part.id} value={part.id}>{part.name}</option>)}</select></label>
  <label>Recorded playback rate<input aria-label="Phrase playback rate" type="number" min={.8} max={1.25} step={.01} value={fields.rate} onChange={event=>change({rate:event.target.value})}/></label>
  <label>Performances<input aria-label="Performance repeat count" type="number" min={1} max={16} step={1} value={fields.repeats} onChange={event=>change({repeats:event.target.value})}/></label>
  <label>Repeat entrance interval · seconds<input aria-label="Repeat entrance interval" type="number" min={0} max={120} step={.001} value={fields.interval} onChange={event=>change({interval:event.target.value})}/></label>
 </div><div className={styles.actions}><button className={styles.primary} disabled={!!error||pending?.result.valid===false} onClick={apply}>Apply placement</button><button onClick={cancel}>Discard preview</button><button onClick={()=>onFit('previous')}>Fit after previous flight</button><button onClick={()=>onFit('gap')}>Find next fitting gap</button><button onClick={snap}>Snap entrance to grid</button><button onClick={()=>change({rate:'1'})}>Original rate · 1×</button></div>
 <div className={styles.nudge}><button aria-label="Move selected phrase earlier" onClick={()=>onNudge(-1)}>Earlier</button><span>{score.grid.snap?`One ${score.grid.subdivision===1?'beat':`1/${score.grid.subdivision} beat`}`:'0.01 second'}</span><button aria-label="Move selected phrase later" onClick={()=>onNudge(1)}>Later</button></div>
 <p className={styles.help}>Numerical placement is exact. Snap is explicit here; dragging follows the grid toggle. Fit preserves the exact flight boundary even between beats. Changing rate keeps repeat entrance spacing unchanged and may expose a conflict.</p>{error&&<p className={styles.error} role="alert">{error}</p>}</>;
}
