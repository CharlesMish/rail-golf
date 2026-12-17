'use client';
import {memo,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from 'react';
import {fitScoreAfterPrevious,fitScoreToGap,prepareScoreEditing,previewScorePlacement,snapScoreTime,type ScoreClip,type ScoreComposition,type ScoreGrid} from '@/lib/counterline-score-model';
import {scorePitchContours,scorePitchRange,scoreTimeLabel,scoreMidiLabel,transposeScoreContour,type ScoreContour,type ScoreNote} from '@/lib/counterline-score-view';
import type {ScoreAudioPlan} from '@/lib/counterline-score-audio';
import {musicalPositionToSeconds,musicalSecondsToPosition,musicalIntervalToSeconds,secondsToMusicalInterval,snapScoreRepeatInterval,nearestScoreGridPlacement,nearestScoreEditGridPlacement,duplicateScoreClip,separateScoreRepeats,type ScoreEditPreview} from '@/lib/counterline-placement';
import styles from './timeline.module.css';

type Props={score:ScoreComposition;selected:string;onSelect:(id:string)=>void;onChange:(score:ScoreComposition,label:string)=>void;onPreviewStart:()=>void;originalPitches?:boolean;audioPlan?:ScoreAudioPlan|null;time?:number;playing?:boolean};
type EditContext=ReturnType<typeof prepareScoreEditing>;
type Preview=ReturnType<typeof previewScorePlacement>;
type Metadata={clip:ScoreClip;sourceName:string;duration:number;contour:ScoreContour};
type Timing={launch:number;first:number|null;firstAudible:number|null;last:number|null;landing:number;tail:number};
type Operation={base:ScoreComposition;result:ScoreEditPreview;label:string};
type Pending={base:ScoreComposition;clipId:string;patch:Partial<ScoreClip>;result:Preview;mode:'drag'|'edit'|'fit'};
const seconds=(value:number|null)=>value===null?'none':`${value.toFixed(3)} s`;
const numeric=(value:number)=>String(value);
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
 const [zoom,setZoom]=useState(38),[pendingState,setPending]=useState<Pending|null>(null),[feedback,setFeedback]=useState(''),[tempo,setTempo]=useState<string|null>(null),[operationState,setOperation]=useState<Operation|null>(null);
 const operation=operationState?.base===score?operationState:null;
 const pending=pendingState?.base===score?pendingState:null;
 const editorKey=useMemo(()=>JSON.stringify({id:score.id,name:score.name,clips:score.clips,parts:score.parts,tunings:score.tunings,grid:score.grid}),[score]);
 const previewMetadata=useMemo(()=>{
  if(!pending?.result.plan)return null;
  const meta=metadata.get(pending.clipId);if(!meta)return null;
  const target=score.parts.find(part=>part.id===(pending.patch.partId??meta.clip.partId))!,original=score.parts.find(part=>part.id===meta.clip.partId)!;
  return target.id===original.id?meta:{...meta,contour:transposeScoreContour(meta.contour,target.transpose-original.transpose,target.muted||target.gain===0)};
 },[pending,metadata,score.parts]);
 const operationContours=useMemo(()=>operation?.result.valid?scorePitchContours(operation.result.score,{originalPitches}):[],[operation,originalPitches]);
 const operationGhosts=useMemo(()=>{if(!operation?.result.plan)return [];return operation.result.score.clips.filter(clip=>{const old=score.clips.find(c=>c.id===clip.id);return !old||JSON.stringify(old)!==JSON.stringify(clip);}).map(clip=>{const source=score.sources.find(s=>s.id===clip.sourceId)!,old=metadata.get(selected)??metadata.get(score.clips.find(c=>c.sourceId===clip.sourceId)!.id)!,target=score.parts.find(p=>p.id===clip.partId)!,oldPart=score.parts.find(p=>p.id===old.clip.partId)!;return {clip,sourceName:source.name,duration:Number(source.line.terminal.elapsed),contour:operationContours.find(c=>c.clipId===clip.id)??{...transposeScoreContour(old.contour,target.transpose-oldPart.transpose,target.muted||target.gain===0),clipId:clip.id}};});},[operation,operationContours,metadata,score,selected]);
 const range=useMemo(()=>scorePitchRange([...contours,...(previewMetadata?[previewMetadata.contour]:[]),...operationGhosts.map(meta=>meta.contour)]),[contours,previewMetadata,operationGhosts]);
 const scroll=useRef<HTMLDivElement>(null),drag=useRef<{base:ScoreComposition;pointer:number;clipId:string;x:number;scroll:number;start:number;patch:Partial<ScoreClip>;moved:boolean;pending:Pending|null}|null>(null);
 const committedTimings=useMemo(()=>score.clips.flatMap(clip=>Array.from({length:clip.repeats},(_,repeat)=>timingFor(clip,metadata.get(clip.id)!,repeat))),[score,metadata]);
 const preRoll=Math.max(0,...committedTimings.map(value=>-value.launch)),minTime=Math.floor(-preRoll)-1;
 const proposedTimings=[...(pending?.result.plan?.timings.flatMap(t=>t.instances)??[]),...(operation?.result.plan?.timings.flatMap(t=>t.instances)??[])];
 const maxTime=Math.max(16,Math.ceil(Math.max(0,...[...committedTimings,...proposedTimings].map(value=>Math.max(value.landing,value.tail)))+6)),width=(maxTime-minTime)*zoom;
 const x=(value:number)=>(value-minTime)*zoom;
 const step=score.grid.snap?60/score.grid.bpm/score.grid.subdivision:.01;
 const active=metadata.get(selected);
 const preview=(clipId:string,patch:Partial<ScoreClip>,mode:Pending['mode'])=>{
  setOperation(null);try{const value={base:score,clipId,patch,result:previewScorePlacement(context,clipId,patch),mode};setPending(value);return value;}
  catch(error){setFeedback(editError(error));return null;}
 };
 const commit=(value:Pending,label:string)=>{
  if(value.base!==score){setPending(null);setFeedback('This preview belonged to an earlier edit. Preview the placement again.');return;}
  if(!value.result.valid){setFeedback(value.result.error||'This placement conflicts. The saved arrangement is unchanged.');return;}
  onPreviewStart();onChange(value.result.score,label);setPending(null);setFeedback(`${label}. Other phrases have not moved.`);
 };
 const choose=(id:string)=>{if(selected!==id){setPending(null);setOperation(null);setFeedback('');}onSelect(id);};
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
 const cancel=()=>{drag.current=null;setPending(null);setOperation(null);setFeedback('Move cancelled. The saved arrangement is unchanged.');};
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
  if(!active)return;onPreviewStart();setOperation(null);
  try{const patch=pending?.clipId===active.clip.id?pending.patch:undefined;const result=kind==='previous'?fitScoreAfterPrevious(context,active.clip.id,patch):fitScoreToGap(context,active.clip.id,patch?.start,patch);
   const proposed=result.score.clips.find(clip=>clip.id===active.clip.id)!;
   setPending({base:score,clipId:active.clip.id,patch:{start:proposed.start,anchor:proposed.anchor,rate:proposed.rate,repeats:proposed.repeats,interval:proposed.interval,partId:proposed.partId},result,mode:'fit'});setFeedback('Exact fit preview. Apply placement to commit; grid snapping does not round this boundary.');
  }catch(error){setFeedback(editError(error));}
 };
 const updateGrid=(patch:Partial<ScoreGrid>)=>{onPreviewStart();setPending(null);setOperation(null);setFeedback('Reference grid changed. Existing phrase times stay exactly where they were.');onChange({...score,grid:{...score.grid,...patch}},'Changed reference grid');};
 const applyTempo=()=>{const bpm=Number(tempo??score.grid.bpm);if(!Number.isFinite(bpm)||bpm<30||bpm>240){setFeedback('Use a reference tempo between 30 and 240 BPM.');return;}updateGrid({bpm});setTempo(null);};
 const previewOperation=(kind:'beat'|'bar'|'interval'|'separate',interval:number,unit:'seconds'|'beats'|'bars')=>{
  if(!active)return;onPreviewStart();try{const patch=pending?.clipId===active.clip.id?pending.patch:undefined;const result=kind==='separate'?separateScoreRepeats(context,active.clip.id):duplicateScoreClip(context,active.clip.id,{unit:kind,value:interval,intervalUnit:unit,patch});setOperation({base:score,result,label:kind==='separate'?'Separated repeated performances':'Duplicated last entrance'});setPending(null);setFeedback('');}catch(error){setFeedback(editError(error));}
 };
 const fitOperation=()=>{if(!operation)return;onPreviewStart();try{const result=nearestScoreEditGridPlacement(operation.result);setOperation({...operation,result});}catch(error){setFeedback(editError(error));}};
 const applyOperation=()=>{if(!operation)return;if(operation.base!==score||!operation.result.valid)return;onPreviewStart();onChange(operation.result.score,operation.label);onSelect(operation.result.selectedClipId);setOperation(null);setFeedback(`${operation.label}. Every captured performance is preserved.`);};
 const nearestGrid=()=>{if(!active)return;onPreviewStart();setOperation(null);try{const patch=pending?.clipId===active.clip.id?pending.patch:undefined,result=nearestScoreGridPlacement(context,active.clip.id,patch);const proposed=result.score.clips.find(c=>c.id===active.clip.id)!;setPending({base:score,clipId:active.clip.id,patch:{start:proposed.start,anchor:proposed.anchor,rate:proposed.rate,repeats:proposed.repeats,interval:proposed.interval,partId:proposed.partId},result,mode:'fit'});setFeedback('Nearest valid grid preview. Inspect the entrance before applying.');}catch(error){setFeedback(editError(error));}};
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
       return Array.from({length:clip.repeats},(_,repeat)=>{const timing=timingFor(clip,meta,repeat);return <PhraseBlock key={`${clip.id}:${repeat}`} clip={clip} meta={meta} timing={timing} repeat={repeat} range={range} zoom={zoom} left={x(timing.launch)} color={partIndex} selected={selected===clip.id} faded={!!proposed||!!operationGhosts.find(m=>m.clip.id===clip.id)} onSelect={()=>choose(clip.id)} onPointerDown={event=>begin(event,clip.id)} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onKeyDown={event=>keyMove(event,clip.id)}/>;});
      })}
      {pending?.result.plan&&metadata.has(pending.clipId)&&(()=>{const meta=previewMetadata??metadata.get(pending.clipId)!,clip={...meta.clip,...pending.patch};if(clip.partId!==part.id)return null;return Array.from({length:Math.min(16,clip.repeats)},(_,repeat)=>{const timing=timingFor(clip,meta,repeat);return <PhraseBlock key={`preview:${repeat}`} clip={clip} meta={meta} timing={timing} repeat={repeat} range={range} zoom={zoom} left={x(timing.launch)} color={partIndex} selected invalid={!pending.result.valid} preview/>;});})()}
      {operationGhosts.filter(meta=>meta.clip.partId===part.id).flatMap(meta=>Array.from({length:meta.clip.repeats},(_,repeat)=>{const timing=timingFor(meta.clip,meta,repeat);return <PhraseBlock key={`operation:${meta.clip.id}:${repeat}`} clip={meta.clip} meta={meta} timing={timing} repeat={repeat} range={range} zoom={zoom} left={x(timing.launch)} color={partIndex} selected invalid={!operation?.result.valid} preview/>;}))}
      {playing&&<i className={styles.playhead} style={{left:x(time-preRoll)}}/>}
     </div>
    </div>)}
   </div>
  </div>
  <div className={styles.legend}><span><i className={styles.legendLaunch}/>Physical launch</span><span><i className={styles.legendEntrance}/>Chosen entrance</span><span><i className={styles.legendApproach}/>Approach flight</span><span><i className={styles.legendNote}/>Musical impact</span><span><i className={styles.legendLanding}/>Landing / flight end</span><span><i className={styles.legendTail}/>Natural tail allowance</span><span>Hollow mark: silent physical contact</span></div>
  <div className={styles.feedback} data-valid={pending?.result.valid??true} role={pending&&!pending.result.valid?'alert':'status'} aria-live="polite">
   {pending&&!pending.result.valid?<><strong>Placement conflicts.</strong> {pending.result.error} The saved arrangement is unchanged.</>:pending?<><strong>Placement preview.</strong> Launch {seconds(inspectedTiming?.launch??null)} · first qualifying impact {seconds(inspectedTiming?.first??null)} · flight ends {seconds(inspectedTiming?.landing??null)}. {pending.mode==='drag'?'Release to apply.':'Apply placement to commit.'}</>:feedback||`All lanes use the same ${scoreMidiLabel(range.min)}–${scoreMidiLabel(range.max)} pitch scale. ${preRoll.toFixed(3)} s of physical pre-roll is retained before bar 1.`}
  </div>
  {pending?.result.audioError&&<p className={styles.error} role="alert">{pending.result.audioError} This placement can be kept for editing, but playback and WAV export are unavailable until the attack budget fits.</p>}
  {operation&&<div className={styles.operation} role={operation.result.valid?'status':'alert'}><strong>{operation.label} · preview</strong><p>{operation.result.error||`${operation.result.addedClipIds.length} independent contribution${operation.result.addedClipIds.length===1?'':'s'} added. Existing material is preserved.`}</p>{operation.result.audioError&&<p className={styles.error}>{operation.result.audioError}</p>}<div className={styles.operationTimes}>{operation.result.plan?.timings.filter(t=>operation.result.addedClipIds.includes(t.clipId)||(operation.label==='Separated repeated performances'&&t.clipId===selected)).map((t,index)=><span key={t.clipId}>{operation.label==='Separated repeated performances'?`Independent performance ${index+1}`:'New copy · original unchanged'} · entrance {scoreTimeLabel(operation.result.score.clips.find(c=>c.id===t.clipId)!.start,score.grid)} · launch {seconds(t.launch)} · landing {seconds(t.landing)}</span>)}</div><div className={styles.actions}><button className={styles.primary} disabled={!operation.result.valid} onClick={applyOperation}>{operation.label==='Separated repeated performances'?'Apply separation':'Apply copy'}</button>{operation.label!=='Separated repeated performances'&&<button disabled={!operation.result.plan||!operation.result.addedClipIds.includes(operation.result.selectedClipId)} onClick={fitOperation}>Fit copy to nearest grid</button>}<button onClick={()=>setOperation(null)}>Discard operation</button></div></div>}
  {active&&<div className={styles.editor}>
   <div className={styles.editorHeading}><div><small>Selected contribution</small><h3>{active.sourceName}</h3></div><button onClick={()=>{setPending(null);onSelect('');}}>Close placement</button></div>
   <PlacementFields key={`${editorKey}:${!!operation}`} clip={active.clip} score={score} context={context} pending={pending?.clipId===active.clip.id?pending:null} onPreviewStart={onPreviewStart} onPreview={(patch)=>preview(active.clip.id,patch,'edit')} onCommit={(value)=>commit(value,'Applied placement')} onCancel={()=>{setPending(null);setFeedback('Placement preview discarded.');}} onNudge={direction=>nudge(active.clip.id,direction)} onFit={fit} onNearestGrid={nearestGrid} onOperation={previewOperation}/>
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
 return <div className={styles.clip} data-color={color%6} data-selected={!!selected} data-faded={!!faded} data-preview={!!preview} data-invalid={!!invalid} data-muted={meta.contour.muted} style={{left,width:Math.max(2,width)}}>
  {timing.last!==null&&<i className={styles.tail} style={{left:(timing.last-timing.launch)*zoom,width:2.4*zoom}}/>}
  <div className={styles.clipFace}>
   <div className={styles.clipHeader}>{preview?<span>{meta.sourceName}</span>:<button className={styles.selectClip} onClick={onSelect} title={meta.sourceName} aria-label={`Select ${meta.sourceName}, performance ${repeat+1}, launch ${seconds(timing.launch)}, flight end ${seconds(timing.landing)}`}>{meta.sourceName}</button>}{!preview&&<button className={styles.moveHandle} aria-label={`Move ${meta.sourceName}, performance ${repeat+1}`} aria-describedby="score-move-help" title="Drag to move; use left/right keys for precise placement" {...handlers}>⠿</button>}</div>
   <div className={styles.approach} style={{width:Math.max(0,first)}}/>
   <svg className={styles.notes} width={width} height={height} aria-hidden="true" overflow="visible">
    {meta.contour.notes.length>1&&<polyline points={meta.contour.notes.filter(note=>note.midi!==null).map(note=>`${noteX(note)},${y(note)}`).join(' ')} fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="1"/>}
    {meta.contour.notes.map(note=><g key={note.index}><title>{note.note} · {seconds(timing.launch+note.time/clip.rate)} · {note.piece} · {note.hz.toFixed(2)} Hz</title><rect x={noteX(note)-3} y={y(note)-2.5} width={6} height={5} rx={1} fill={note.audible?'currentColor':'white'} stroke="currentColor" opacity={note.audible?(note.qualifying?1:.45):.65}/></g>)}
   </svg>
   <i className={styles.launchMarker} title={`Physical launch · ${seconds(timing.launch)}`}/><i className={styles.entranceMarker} style={{left:(clip.start+repeat*clip.interval-timing.launch)*zoom}} title={`${clip.anchor==='impact'?'Musical impact':'Launch'} entrance · ${seconds(clip.start+repeat*clip.interval)}`}/><i className={styles.landing}/><span className={styles.clipCaption}>{clip.rate!==1?`${clip.rate.toFixed(2)}× · `:''}{repeat>0?`repeat ${repeat+1}`:'recorded flight'}</span>
  </div>
 </div>;
});

function TimingReceipt({timing,rate,repeats,interval}:{timing:Timing;rate:number;repeats:number;interval:number}){
 return <div className={styles.receipt}><dl><div><dt>Launch</dt><dd>{seconds(timing.launch)}</dd></div><div><dt>First qualifying impact</dt><dd>{seconds(timing.first)}</dd></div><div><dt>Last audible impact</dt><dd>{seconds(timing.last)}</dd></div><div><dt>Landing / flight end</dt><dd>{seconds(timing.landing)}</dd></div><div><dt>Last-note tail allowance</dt><dd>{seconds(timing.tail)}</dd></div></dl><p>{rate===1?'Original recorded timing.':`${rate.toFixed(2)}× recorded playback; source history and pitch are unchanged by rate.`} {repeats>1?`${repeats} performances, ${interval.toFixed(3)} s between entrances. Every repeated flight must fit.`:''} Acoustic tails may overlap another flight.</p></div>;
}

type IntervalUnit='seconds'|'beats'|'bars';
type FieldsProps={clip:ScoreClip;score:ScoreComposition;context:EditContext;pending:Pending|null;onPreviewStart:()=>void;onPreview:(patch:Partial<ScoreClip>)=>Pending|null;onCommit:(pending:Pending)=>void;onCancel:()=>void;onNudge:(direction:number)=>void;onFit:(kind:'previous'|'gap')=>void;onNearestGrid:()=>void;onOperation:(kind:'beat'|'bar'|'interval'|'separate',value:number,unit:IntervalUnit)=>void};
function PlacementFields({clip,score,context,pending,onPreviewStart,onPreview,onCommit,onCancel,onNudge,onFit,onNearestGrid,onOperation}:FieldsProps){
 const initial=()=>({start:numeric(clip.start),rate:String(clip.rate),repeats:String(clip.repeats),interval:numeric(clip.interval),anchor:clip.anchor,partId:clip.partId});
 const [fields,setFields]=useState(initial),[error,setError]=useState(''),[entranceUnit,setEntranceUnit]=useState<'musical'|'seconds'>('musical'),[intervalUnit,setIntervalUnit]=useState<IntervalUnit>('bars'),[intervalDraft,setIntervalDraft]=useState<string|null>(null),[positionDraft,setPositionDraft]=useState<{bar:string;beat:string;fraction:string}|null>(null),[duplicateValue,setDuplicateValue]=useState('2'),[duplicateUnit,setDuplicateUnit]=useState<IntervalUnit>('bars');
 // Display-unit changes never regenerate an untouched time. String(number) is
 // the round-trip representation; unrelated edits retain every source second.
 const displayedStart=pending?.mode==='fit'||pending?.mode==='drag'?numeric(pending.patch.start??clip.start):fields.start;
 const currentStart=Number(displayedStart),currentInterval=Number(fields.interval);
 const position=Number.isFinite(currentStart)?musicalSecondsToPosition(currentStart,score.grid):{bar:1,beat:1,fraction:0,absoluteBeat:0};
 const positionFields=positionDraft??{bar:String(position.bar),beat:String(position.beat),fraction:numeric(position.fraction)};
 const intervalDisplay=intervalDraft??(Number.isFinite(currentInterval)?numeric(secondsToMusicalInterval(currentInterval,intervalUnit,score.grid)):fields.interval);
 const change=(patch:Partial<typeof fields>,musical=false)=>{
  onPreviewStart();if(!musical)setPositionDraft(null);const next={...fields,start:displayedStart,...patch};setFields(next);
  if([next.start,next.rate,next.repeats,next.interval].some(value=>!value.trim()||!Number.isFinite(Number(value)))){setError('Complete each timing field with a finite number before applying.');onCancel();return;}
  setError('');onPreview({start:Number(next.start),rate:Number(next.rate),repeats:Number(next.repeats),interval:Number(next.interval),anchor:next.anchor,partId:next.partId});
 };
 const changePosition=(patch:Partial<typeof positionFields>)=>{
  const next={...positionFields,...patch};setPositionDraft(next);onPreviewStart();
  try{if(Object.values(next).some(value=>!value.trim()))throw Error('Complete the bar, beat and fraction.');const start=musicalPositionToSeconds({bar:Number(next.bar),beat:Number(next.beat),fraction:Number(next.fraction)},score.grid);change({start:numeric(start)},true);}catch(e){setError(editError(e));onCancel();}
 };
 const changeInterval=(value:string)=>{setIntervalDraft(value);onPreviewStart();try{if(!value.trim())throw Error('Enter a repeat spacing.');change({interval:numeric(musicalIntervalToSeconds(Number(value),intervalUnit,score.grid))});}catch(e){setError(editError(e));onCancel();}};
 const apply=()=>{
  if(pending){onCommit(pending);return;}
  try{const patch={start:Number(fields.start),rate:Number(fields.rate),repeats:Number(fields.repeats),interval:Number(fields.interval),anchor:fields.anchor,partId:fields.partId};const result=previewScorePlacement(context,clip.id,patch);onCommit({base:score,clipId:clip.id,patch,result,mode:'edit'});}catch(e){setError(editError(e));}
 };
 const snap=()=>{if(Number.isFinite(currentStart)){setPositionDraft(null);change({start:numeric(snapScoreTime(currentStart,{...score.grid,snap:true}))});}};
 const snapInterval=()=>{try{const interval=snapScoreRepeatInterval(currentInterval,score.grid);setIntervalDraft(null);change({interval:numeric(interval)});}catch(e){setError(editError(e));}};
 const cancel=()=>{setFields(initial());setIntervalDraft(null);setPositionDraft(null);setError('');onCancel();};
 const fitAction=(kind:'previous'|'gap'|'grid')=>{if(error){setFields(initial());setIntervalDraft(null);}setPositionDraft(null);setError('');if(kind==='grid')onNearestGrid();else onFit(kind);};
 const operation=(kind:'beat'|'bar'|'interval'|'separate')=>{if(error)return;const value=Number(duplicateValue);if(kind==='interval'&&(!duplicateValue.trim()||!Number.isFinite(value)||value<=0)){setError('Choose a positive duplication interval.');return;}onOperation(kind,value,duplicateUnit);};
 return <>
 <div className={styles.musicalControls}>
  <div className={styles.controlHeading}><strong>Musical entrance</strong><label>Entry units<select aria-label="Entrance units" value={entranceUnit} onChange={event=>{setEntranceUnit(event.target.value as 'musical'|'seconds');setPositionDraft(null);}}><option value="musical">Bar / beat</option><option value="seconds">Seconds</option></select></label></div>
  <div className={styles.fields}>
   <label>Align this coordinate with<select aria-label="Placement anchor" value={fields.anchor} onChange={event=>change({anchor:event.target.value as ScoreClip['anchor']})}><option value="impact">First qualifying impact</option><option value="launch">Physical launch</option></select></label>
   {entranceUnit==='musical'?<><label>Bar<input aria-label="Entrance bar" type="number" min={1} step={1} value={positionFields.bar} onChange={event=>changePosition({bar:event.target.value})}/></label><label>Beat · 1–4<input aria-label="Entrance beat" type="number" min={1} max={4} step={1} value={positionFields.beat} onChange={event=>changePosition({beat:event.target.value})}/></label><label>Fraction of beat<input aria-label="Entrance beat fraction" type="number" min={0} max={.9999999999999999} step={1/score.grid.subdivision} value={positionFields.fraction} onChange={event=>changePosition({fraction:event.target.value})}/></label></>:<label>Musical entrance · seconds<input aria-label="Exact musical entrance" type="number" min={0} max={120} step="any" value={displayedStart} onChange={event=>change({start:event.target.value})} onKeyDown={event=>{if(event.key==='Enter'&&!error)apply();}}/></label>}
   <label>Part<select aria-label="Placement part" value={fields.partId} onChange={event=>change({partId:event.target.value})}>{score.parts.map(part=><option key={part.id} value={part.id}>{part.name}</option>)}</select></label>
   <label>Recorded playback rate<input aria-label="Phrase playback rate" type="number" min={.8} max={1.25} step={.01} value={fields.rate} onChange={event=>change({rate:event.target.value})}/></label>
  </div>
  <p className={styles.help}>Chosen entrance: <strong>{Number.isFinite(currentStart)?`${numeric(currentStart)} seconds · bar ${position.bar}, beat ${position.beat}${position.fraction?` + ${numeric(position.fraction)}`:''}`:'complete the time'}</strong>. {fields.anchor==='impact'?'The grid places the first qualifying impact; its approach flight remains before it.':'This entrance places the recorded launch.'}</p>
 </div>
 <div className={styles.musicalControls}>
  <div className={styles.controlHeading}><strong>Repetition</strong><label>Spacing units<select aria-label="Repeat spacing units" value={intervalUnit} onChange={event=>{setIntervalUnit(event.target.value as IntervalUnit);setIntervalDraft(null);}}><option value="bars">Bars · 4 beats</option><option value="beats">Beats</option><option value="seconds">Seconds</option></select></label></div>
  <div className={styles.fields}>
   <label>Performances<input aria-label="Performance repeat count" type="number" min={1} max={16} step={1} value={fields.repeats} onChange={event=>change({repeats:event.target.value})}/></label>
   <label>Entrance spacing · {intervalUnit}<input aria-label="Repeat entrance interval" type="number" min={0} step={intervalUnit==='bars'?1:intervalUnit==='beats'?1/score.grid.subdivision:'any'} value={intervalDisplay} onChange={event=>changeInterval(event.target.value)}/></label>
   <div className={styles.fieldButton}><button onClick={snapInterval} disabled={!!error}>Snap repeat spacing to grid</button></div>
  </div>
  <p className={styles.help}>{Number.isFinite(currentInterval)?`${numeric(currentInterval)} seconds between entrances at this reference BPM.`:'Complete the spacing.'} Changing BPM later leaves this interval unchanged. Complete flights must fit; no individual impacts are quantized.</p>
 </div>
 <div className={styles.actions}><button className={styles.primary} disabled={!!error||pending?.result.valid===false} onClick={apply}>Apply placement</button><button onClick={cancel}>Discard preview</button><button onClick={()=>fitAction('previous')}>Fit after previous flight</button><button onClick={()=>fitAction('gap')}>Find next fitting gap</button><button onClick={snap}>Snap entrance to grid</button><button disabled={!!error} onClick={()=>fitAction('grid')}>Nearest valid grid placement</button><button onClick={()=>change({rate:'1'})}>Original rate · 1×</button></div>
 <div className={styles.nudge}><button aria-label="Move selected phrase earlier" onClick={()=>{setPositionDraft(null);onNudge(-1);}}>Earlier</button><span>{score.grid.snap?`One ${score.grid.subdivision===1?'beat':`1/${score.grid.subdivision} beat`}`:'0.01 second'}</span><button aria-label="Move selected phrase later" onClick={()=>{setPositionDraft(null);onNudge(1);}}>Later</button></div>
 <details className={styles.copyControls}><summary>Duplicate or separate performances</summary><p className={styles.help}>Duplicate one performance after the last grouped entrance. The new copy previews its complete flight before you apply it. Pending placement settings apply to the copy; the original stays unchanged.</p><div className={styles.actions}><button disabled={!!error} onClick={()=>operation('beat')}>Duplicate to next beat</button><button disabled={!!error} onClick={()=>operation('bar')}>Duplicate to next bar</button><button disabled={!!error||!!pending||Number(fields.repeats)<2} onClick={()=>operation('separate')}>Separate repeated performances</button></div><div className={styles.duplicateInterval}><label>Duplicate after<input aria-label="Duplication interval" type="number" min={0} step="any" value={duplicateValue} onChange={event=>setDuplicateValue(event.target.value)}/></label><label>Units<select aria-label="Duplication interval units" value={duplicateUnit} onChange={event=>setDuplicateUnit(event.target.value as IntervalUnit)}><option value="bars">Bars</option><option value="beats">Beats</option><option value="seconds">Seconds</option></select></label><button disabled={!!error} onClick={()=>operation('interval')}>Preview interval copy</button></div>{pending&&<p className={styles.help}>Apply or discard the placement preview before separating this group.</p>}<p className={styles.help}>Separating keeps every entrance exactly where it is and preserves source, tuning and playback rate. Each can then move independently; Undo restores the group.</p></details>
 <p className={styles.help}>Unit selection is a view of exact seconds, not a tempo lock. Fit can remain between beats. Rate changes preserve repeat entrance spacing and may expose a conflict.</p>{error&&<p className={styles.error} role="alert">{error}</p>}</>;
}
