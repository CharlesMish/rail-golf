// Direct shooting input for Counterline discovery: drag the scene to aim,
// hold and release Space (or the Fire button) to shoot. Input authority only.
// Nothing here touches Havok, audio, capture or the recorded line. Every setup
// passes through counterlineSetup, so it is clamped to the instrument's window
// and lands on the ordinary detents the validator and the sliders use.
import {rangeDrag} from './mechanism-range-controls.js';
import {launchCharge} from './shot-tools.js';
import {counterlineControls,counterlineSetup} from './counterline-worlds.js';

export const DIRECT_DETENTS=Object.freeze({originX:.5,yaw:.5,elevation:.5,charge:.01});
export const DIRECT_COARSE=5; // Shift multiplies a key nudge by five detents.
const snap=(value,step)=>Math.round(Math.round(value/step)*step*1e6)/1e6;
const same=(a,b)=>['originX','yaw','elevation','charge'].every(k=>a[k]===b[k]);

/** Drag from an anchored setup. Uses the incumbent range sensitivity (mouse / touch). */
export function directDragSetup(world,anchor,dx,dy,pointerType='mouse'){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return anchor;
 const raw=rangeDrag(anchor,dx,dy,pointerType);
 return counterlineSetup(world,anchor,{yaw:snap(raw.yaw,DIRECT_DETENTS.yaw),elevation:snap(raw.elevation,DIRECT_DETENTS.elevation)});
}
/** One or more ordinary detents on a single control. */
export function directNudge(world,setup,control,steps){
 const step=DIRECT_DETENTS[control];
 if(!step||!Number.isInteger(steps))throw Error('Unknown launch control.');
 return counterlineSetup(world,setup,{[control]:snap(setup[control]+steps*step,step)});
}
/** Release power. Set mode returns the selected power; timed mode uses the incumbent
 * hold curve. Both are rounded to the 1 % detent and kept inside the world's window. */
export function directReleaseCharge(world,mode,selected,heldMs){
 const [low,high]=counterlineControls(world).charge;
 const level=snap(launchCharge(mode==='hold'?'hold':'set',selected,heldMs),DIRECT_DETENTS.charge);
 return Math.min(high,Math.max(low,level));
}
/** Keys belonging to another control are left alone. */
export function directKeyIgnored(event){
 if(event.metaKey||event.ctrlKey||event.altKey)return true;
 const t=event.target;
 if(!t||typeof t.closest!=='function')return false;
 if(t.closest('input,select,textarea,[contenteditable],[contenteditable=""]'))return true;
 // A focused button, link or summary owns Space and Enter. Only V and R pass through.
 if(t.closest('button,summary,a,[role=button]'))return !['KeyV','KeyR'].includes(event.code);
 return false;
}
const NUDGE={ArrowLeft:['yaw',-1],KeyA:['yaw',-1],ArrowRight:['yaw',1],KeyD:['yaw',1],ArrowUp:['elevation',1],KeyW:['elevation',1],ArrowDown:['elevation',-1],KeyS:['elevation',-1],KeyQ:['originX',-1],KeyE:['originX',1],Minus:['charge',-1],NumpadSubtract:['charge',-1],Equal:['charge',1],NumpadAdd:['charge',1]};
/** Pure key map, shared by the page and its tests. */
export function directKeyAction(code,{shift=false,repeat=false}={}){
 if(NUDGE[code]){const [control,sign]=NUDGE[code];return {kind:'nudge',control,steps:sign*(shift?DIRECT_COARSE:1)};}
 if(repeat)return null;
 if(code==='Space')return {kind:'charge'};
 if(code==='Escape')return {kind:'cancel'};
 if(code==='KeyV')return {kind:'view'};
 if(code==='KeyR')return {kind:'retry'};
 if(code==='KeyT')return {kind:'mode'};
 return null;
}

/**
 * Installs pointer drag on the canvas and window keyboard shooting.
 * The page supplies authority through callbacks:
 *  world(), setup(), canAim(), canFire(), apply(setup), fire(charge),
 *  onCharge({level,mode,source}|null), mode(), toggleMode(), view(), retry(), stop(), notice(text)
 */
export function installDirectAim(canvas,io,{now=()=>performance.now(),frame=globalThis.requestAnimationFrame?.bind(globalThis),cancelFrame=globalThis.cancelAnimationFrame?.bind(globalThis),win=globalThis.window,doc=globalThis.document}={}){
 let drag=null,charging=null,raf=0,disposed=false;
 const publish=()=>{
  if(!charging){io.onCharge(null);return;}
  const level=directReleaseCharge(io.world(),charging.mode,io.setup().charge,now()-charging.start);
  io.onCharge({level,mode:charging.mode,source:charging.source});
 };
 const tick=()=>{raf=0;if(disposed||!charging)return;publish();raf=frame?.(tick)??0;};
 const cancel=(reason='')=>{
  const had=Boolean(charging);charging=null;if(raf&&cancelFrame)cancelFrame(raf);raf=0;
  if(had){io.onCharge(null);if(reason)io.notice?.(reason);}
  return had;
 };
 const begin=(source)=>{
  if(disposed||charging||!io.canFire())return false;
  charging={start:now(),mode:io.mode(),source};publish();raf=frame?.(tick)??0;return true;
 };
 const release=(source)=>{
  if(!charging||(source&&charging.source!==source))return false;
  const held=now()-charging.start,mode=charging.mode;cancel();
  if(!io.canFire())return false;
  io.fire(directReleaseCharge(io.world(),mode,io.setup().charge,held));
  return true;
 };
 const endDrag=()=>{if(drag&&canvas.hasPointerCapture?.(drag.id))canvas.releasePointerCapture(drag.id);drag=null;};
 const down=e=>{
  if(drag||(e.pointerType==='mouse'&&e.button!==0)||!io.canAim())return;
  e.preventDefault();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,anchor:io.setup(),type:e.pointerType||'mouse'};
  canvas.setPointerCapture?.(e.pointerId);
  canvas.focus?.({preventScroll:true});
 };
 const move=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!io.canAim()){endDrag();return;}
  e.preventDefault();
  try{const next=directDragSetup(io.world(),drag.anchor,e.clientX-drag.x,e.clientY-drag.y,drag.type);if(!same(next,io.setup()))io.apply(next);}catch{endDrag();}
 };
 const up=e=>{if(drag&&drag.id===e.pointerId)endDrag();};
 const keydown=e=>{
  if(directKeyIgnored(e))return;
  const action=directKeyAction(e.code,{shift:e.shiftKey,repeat:e.repeat});
  if(!action)return;
  e.preventDefault();
  if(action.kind==='charge'){begin('keyboard');return;}
  if(action.kind==='cancel'){if(!cancel('Shot cancelled. Nothing was fired.'))io.stop();return;}
  if(action.kind==='view'){io.view();return;}
  if(action.kind==='retry'){cancel();io.retry();return;}
  if(action.kind==='mode'){if(!charging)io.toggleMode();return;}
  if(action.kind==='nudge'&&io.canAim()){try{io.apply(directNudge(io.world(),io.setup(),action.control,action.steps));}catch{}}
 };
 const keyup=e=>{if(e.code==='Space'&&charging?.source==='keyboard'){e.preventDefault();release('keyboard');}};
 const lose=()=>{endDrag();cancel(charging?'Focus left the page. The held shot was cancelled; nothing was fired.':'');};
 const hidden=()=>{if(doc?.hidden)lose();};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
 win?.addEventListener('keydown',keydown);win?.addEventListener('keyup',keyup);win?.addEventListener('blur',lose);
 doc?.addEventListener('visibilitychange',hidden);
 return {
  begin,release,cancel,
  charging:()=>charging?{...charging}:null,
  dragging:()=>Boolean(drag),
  dispose(){
   if(disposed)return;disposed=true;cancel();endDrag();
   canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
   canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);
   win?.removeEventListener('keydown',keydown);win?.removeEventListener('keyup',keyup);win?.removeEventListener('blur',lose);
   doc?.removeEventListener('visibilitychange',hidden);
  },
 };
}
