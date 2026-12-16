import {journeyPanel,companionPanel,projectJourney,journeyFrame,journeyIntervals} from './journey-film.js';
import {paintJourneyPlate} from './journey-plate.js';

const mint='#8de3d9',amber='#ffb16d',ink='#0a2029',paper='#fff1d8';

function ring(ctx,p,r,colour,width=0){
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);
  if(width){ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();}
  else {ctx.fillStyle=colour;ctx.fill();}
}
function rule(ctx,a,b,colour,width){
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
  ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();
}

// Draw to a detached backing once per actual size. Keep only the projected
// path and its occlusion flags, not a live scene or a standing depth buffer.
function makePlate(panel,w,h,ratio,accent){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  const view=projectJourney(panel,w,h);
  const bitmap=ctx.createImageData(w,h),hidden=paintJourneyPlate(panel,view,bitmap.data);
  ctx.putImageData(bitmap,0,0);
  const points=panel.path.points.map(p=>{
    const q=view.screen(p);
    return {...q,behind:hidden(q)};
  });
  const intervals=journeyIntervals(panel);
  const from=view.screen(panel.launch.rail),to=view.screen(panel.launch.muzzle);
  ctx.lineCap='round';
  rule(ctx,from,to,ink,6*ratio);
  rule(ctx,from,to,paper,2.8*ratio);
  ring(ctx,from,3.5*ratio,ink);
  ring(ctx,from,2.1*ratio,accent);
  ctx.globalAlpha=.62;
  trace(ctx,{points,intervals,ratio},points.length-1,null,paper,.97);
  for(const strike of panel.events){
    if(strike.point)ring(ctx,view.screen(strike.point),2.3*ratio,amber);
  }
  return {canvas,points,intervals,ratio,view};
}

function trace(ctx,{points,intervals,ratio},sample,end,colour,width){
  // Break the stroke across any unsampled contact brackets. Where the
  // miniature obscures a recorded centre, use a dashed X-ray trace.
  for(const behind of [false,true]){
    ctx.beginPath();
    let joined=false;
    for(let i=0;i<=sample&&i<intervals.length;i++){
      const a=points[i],b=i===sample?end:points[i+1];
      if(!b||!intervals[i]||a.behind!==behind){joined=false;continue;}
      if(!joined)ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);joined=true;
    }
    ctx.setLineDash(behind?[3*ratio,3*ratio]:[]);
    ctx.strokeStyle=colour;ctx.lineWidth=width*ratio;ctx.stroke();
  }
  ctx.setLineDash([]);
}

export function createJourneyView(canvas,source) {
  const panel=source.format==='rail-golf-yard-recording'?journeyPanel(source):companionPanel(source);
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Film needs a 2D canvas.');
  const accent=panel.architecture?mint:amber;
  let plate,previous=NaN,previousCount=0;
  function resize(fixed){
    const w=fixed?.width??canvas.clientWidth,h=fixed?.height??canvas.clientHeight;
    if(!w||!h)return;
    const ratio=fixed?1:Math.min(window.devicePixelRatio||1,1.4,(panel.architecture?1000:560)/w,600/h);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(plate&&canvas.width===width&&canvas.height===height)return;
    canvas.width=width;canvas.height=height;
    ctx.lineCap='round';ctx.lineJoin='round';
    plate=makePlate(panel,width,height,ratio,accent);
    previous=NaN;
  }
  function draw(clock,offset){
    if(!plate)return 0;
    // Dormant replies need no compositing work. A seek or a changed
    // offset can always reactivate one, including its final strike ring.
    const position=clock<offset?-1:clock>offset+panel.path.duration+.36?Infinity:clock-offset;
    if(position===previous&&(position===-1||position===Infinity))return previousCount;
    previous=position;
    const {ratio:r,view}=plate;
    const {centre,count,flashes,active}=journeyFrame(panel,clock,offset);
    const p=view.screen(centre);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(plate.canvas,0,0);
    trace(ctx,plate,centre.sample,p,ink,3.8);
    trace(ctx,plate,centre.sample,p,accent,2.1);
    for(const flash of flashes){
      const q=view.screen(flash.at),life=1-flash.age/.36;
      ctx.globalAlpha=life;
      ring(ctx,q,(4+22*(1-life))*r,paper,2*r);
      ring(ctx,q,5*r,amber);
    }
    ctx.globalAlpha=active?1:.8;
    const size=Math.max(view.scale*panel.radius,3.5*r);
    ring(ctx,p,size+3*r,ink);
    ring(ctx,p,size+2*r,accent,1.25*r);
    ring(ctx,p,size,paper);
    ctx.globalAlpha=1;
    previousCount=count;
    return count;
  }
  return {resize,draw};
}
