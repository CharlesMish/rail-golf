// Recorded presentation only. No physics plugin, simulation or acoustic engine.
import {worldcraftBox} from './worldcraft-model.js';

export const CHAMBER_FILM = Object.freeze({flashSeconds:.12, maxPixelRatio:1.5, maxDimension:1600, panels:4});
const finite = value => typeof value === 'number' && Number.isFinite(value);
const xyz = point => ({x:point.x,y:point.y,z:point.z});

/** The original quartet remains the default. Six panels require an explicit
 * code-owned opt-in; imported records cannot raise this rendering budget. */
export function chamberFilmLayout(partCount, width=1600, height=1000, maxParts=4) {
  if(![4,6].includes(maxParts)) throw Error('Recorded film supports an explicit four- or six-part budget.');
  if(!Number.isInteger(partCount) || partCount<0 || partCount>maxParts) throw Error(`Recorded film supports at most ${maxParts} parts.`);
  if(!finite(width) || !finite(height) || width<=0 || height<=0) throw Error('Recorded film needs a positive finite viewport.');
  const panels=partCount>4?6:4,portrait=width<height;
  const columns=panels===4?2:portrait?2:3,rows=panels/columns;
  return {panels,columns,rows,viewports:Array.from({length:panels},(_,index)=>({x:(index%columns)/columns,y:1-(Math.floor(index/columns)+1)/rows,width:1/columns,height:1/rows}))};
}

/** Contact points are surface positions, NOT captured sphere centres. Never add
 * them to the path. Keep the actual sample order and throw on ambiguous timing. */
export function prepareChamberPath(line) {
  const points = line.points;
  if (!Array.isArray(points) || !points.length || points.some((p,i) => ![p.t,p.x,p.y,p.z].every(finite) || (i && p.t <= points[i-1].t))) {
    throw Error('This recording has no strictly timed trajectory. Its audio can still be auditioned.');
  }
  const duration = line.terminal.elapsed;
  if (!finite(duration) || duration < points.at(-1).t) throw Error('The recorded trajectory exceeds its physical duration.');
  const cuts = [...(line.performance?.impacts ?? []).map(p=>p.time), ...(line.contacts ?? []).flatMap(c=>[c.first,c.last])]
    .filter(t=>finite(t) && t>=0 && t<=duration).sort((a,b)=>a-b);
  const gaps = points.slice(1).map((p,i)=>p.t-points[i].t);
  return {points,duration,cuts,maxSampleGap:Math.max(0,...gaps)};
}

/** Linear between recorded free-flight samples. A collision-containing bracket
 * steps between its two recorded centres rather than rounding off a rebound or
 * claiming to reconstruct the unavailable 120 Hz path. */
export function chamberPathAt(path, seconds) {
  const {points,cuts} = path;
  if (seconds <= points[0].t) return {...xyz(points[0]),sample:0,mode:'sample'};
  if (seconds >= points.at(-1).t) return {...xyz(points.at(-1)),sample:points.length-1,mode:'sample'};
  let lo=0,hi=points.length-1;
  while (hi-lo>1) { const mid=(lo+hi)>>1; if(points[mid].t<=seconds) lo=mid; else hi=mid; }
  const a=points[lo],b=points[hi];
  if (seconds===a.t) return {...xyz(a),sample:lo,mode:'sample'};
  const cut=cuts.find(t=>t>a.t && t<b.t);
  if(cut!==undefined) return {...xyz(seconds<cut?a:b),sample:seconds<cut?lo:hi,mode:'contact-step'};
  const fraction=(seconds-a.t)/(b.t-a.t);
  return {x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction,z:a.z+(b.z-a.z)*fraction,sample:lo,mode:'linear'};
}

/** All timestamps are the common composition clock. Muted parts remain visible;
 * they are captured physical performances, independently of arrangement sound. */
export function chamberFilmFrames(plan, seconds) {
  const time=Math.max(0,finite(seconds)?seconds:0);
  return plan.composition.parts.map(part=>{
    const instances=plan.instances.filter(instance=>instance.part.id===part.id);
    const active=instances.find(instance=>time>=instance.start && time<instance.end);
    const previous=instances.filter(instance=>instance.end<=time).at(-1);
    const display=active ?? previous ?? instances[0] ?? null;
    // A musical rate belongs to the derived instance, never to its historical
    // points or contact ledger. Path sampling continues in captured seconds.
    const playbackRate=display?.playbackRate ?? 1;
    if(!finite(playbackRate) || playbackRate<=0) throw Error('Recorded film requires a positive finite playback rate.');
    let local=display ? Math.max(0,Math.min((time-display.start)*playbackRate,display.source.line.terminal.elapsed)) : null;
    // A terminal contact still gets its flash after the flight has ended. The
    // projectile then rests at the last captured sample; no motion is extended.
    const impacts=display && time>=display.start ? (display.source.line.performance?.impacts ?? []).map((impact,index)=>({...impact,index,age:time-(display.start+impact.time/playbackRate)})).filter(impact=>impact.age>=0 && impact.age<CHAMBER_FILM.flashSeconds) : [];
    // Addition/division followed by subtraction/multiplication can land one
    // binary64 step before an exact contact cut. At its exact scheduled instant
    // retain the recorded timestamp, so the flash and contact-step sample agree.
    // No tolerance, musical quantization or source mutation is involved.
    const exactImpact=impacts.find(impact=>impact.age===0);
    if(exactImpact)local=exactImpact.time;
    return {part,instance:display,active:Boolean(active),localTime:local,playbackRate,impacts,next:instances.find(instance=>instance.start>time)?.start ?? null};
  });
}

/** Include the whole authored instrument and actual recorded flight. Fixed
 * framing avoids chase-camera motion and does not crop an overhead canopy. */
export function chamberFilmBounds(line) {
  const points=[...line.points,line.launch.muzzle,...line.worldSnapshot.world.objects.flatMap(object=>worldcraftBox(object).corners)];
  const min={x:Infinity,y:0,z:Infinity},max={x:-Infinity,y:0,z:-Infinity};
  for(const p of points) for(const axis of ['x','y','z']) {min[axis]=Math.min(min[axis],p[axis]);max[axis]=Math.max(max[axis],p[axis]);}
  return {min,max,center:{x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:(min.z+max.z)/2}};
}

/** Fit orthographic framing in camera coordinates; do not stretch geometry. */
export function chamberFilmCamera(line, aspect=1) {
  const bounds=chamberFilmBounds(line),center=bounds.center;
  const direction={x:.52,y:.62,z:-.59},length=Math.hypot(direction.x,direction.y,direction.z);
  for(const key of ['x','y','z']) direction[key]/=length;
  const forward={x:-direction.x,y:-direction.y,z:-direction.z};
  const right={x:forward.z,y:0,z:-forward.x},r=Math.hypot(right.x,right.z);right.x/=r;right.z/=r;
  const up={x:forward.y*right.z,y:forward.z*right.x-forward.x*right.z,z:-forward.y*right.x};
  let width=0,height=0;
  for(const x of [bounds.min.x,bounds.max.x]) for(const y of [bounds.min.y,bounds.max.y]) for(const z of [bounds.min.z,bounds.max.z]) {
    const p={x:x-center.x,y:y-center.y,z:z-center.z};
    width=Math.max(width,Math.abs(p.x*right.x+p.z*right.z));
    height=Math.max(height,Math.abs(p.x*up.x+p.y*up.y+p.z*up.z));
  }
  const halfHeight=Math.max(8,height,width/Math.max(.25,aspect))*1.18;
  const distance=Math.max(100,Math.hypot(bounds.max.x-bounds.min.x,bounds.max.y-bounds.min.y,bounds.max.z-bounds.min.z)*2);
  return {target:center,position:{x:center.x+direction.x*distance,y:center.y+direction.y*distance,z:center.z+direction.z*distance},halfHeight,halfWidth:halfHeight*Math.max(.25,aspect),far:distance*3};
}
