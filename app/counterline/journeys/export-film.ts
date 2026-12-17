// Loaded only by Export Film. Nothing is recorded from a screen or microphone.
import {AudioBufferSource,BufferTarget,CanvasSource,Output,Mp4OutputFormat,WebMOutputFormat,canEncodeAudio,canEncodeVideo} from 'mediabunny';
import {createJourneyView} from '@/lib/journey-film-view';
import type {JourneyInput} from '@/lib/journey-audio';
import {filmParts,heardNote} from './film-parts';

const width=1280,height=720,fps=30;
const colours=['#8de3d9','#ffbe84','#e4d2ff'];
const paper='#fff4dc',soft='#bbd0cf';
const layouts=[
  [[40,86,1200,520]],
  [[32,86,600,520],[648,86,600,520]],
  [[32,86,736,520],[784,86,464,254],[784,352,464,254]]
];

function surface(w:number,h:number){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}
function score(buffer:AudioBuffer){
  // One stereo peak envelope for the bottom rule, including the release.
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  const bins=new Float32Array(608);
  for(let i=0;i<left.length;i++){
    const n=Math.floor(i*bins.length/left.length);
    bins[n]=Math.max(bins[n],Math.abs(left[i]),Math.abs(right[i]));
  }
  const peak=Math.max(.0001,...bins);
  return bins.map(v=>Math.pow(v/peak,.42)*22);
}
function print(input:JourneyInput,buffer:AudioBuffer,title:string){
  const canvas=surface(width,height);
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Film needs a 2D canvas.');
  const parts=filmParts(input);
  const prints=parts.map((part,i)=>{
    const [x,y,w,h]=layouts[parts.length-1][i];
    const image=surface(w,h-40);
    const view=createJourneyView(image,part.source);
    view.resize(image);
    return {...part,x,y,w,h,image,view};
  });
  const envelope=score(buffer);
  const end=Math.max(...parts.map(p=>p.end));
  const pos=(t:number)=>32+t/buffer.duration*1216;
  const label=(text:string,x:number,y:number,font:string,colour:string,max:number,right=false)=>{
    ctx.font=font;ctx.fillStyle=colour;ctx.textAlign=right?'right':'left';
    ctx.fillText(text,x,y,max);
  };
  const small='500 16px sans-serif';
  return {canvas,draw(t:number){
    ctx.fillStyle='#081b22';ctx.fillRect(0,0,width,height);
    label(title.trim()||parts[0].name,34,56,'38px Georgia, serif',paper,865);
    label('RAIL GOLF    /    COUNTERLINE',1246,48,'bold 16px sans-serif',colours[0],315,true);
    prints.forEach(({image,view,name,station,offset,x,y,w,h,times},i)=>{
      const count=view.draw(t,offset);
      ctx.fillStyle='#0d242b';ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.fill();
      ctx.save();ctx.clip();ctx.drawImage(image,x,y+40);ctx.restore();
      ctx.strokeStyle='#2f4c51';ctx.lineWidth=1;ctx.stroke();
      const on=t>=offset;
      label([name,station].filter(Boolean).join('  ·  '),x+18,y+29,'bold 17px sans-serif',on?colours[i]:soft,w-135);
      const note='strikes' in parts[i].source?parts[i].source.strikes[count-1]?.note:'';
      label(!on?'+'+(offset-t).toFixed(1)+' s':(note?heardNote(note,parts[i].lower)+'    ':'')+count+' / '+times.length,
        x+w-18,y+29,small,soft,96,true);
    });
    const cursor=pos(t);
    envelope.forEach((v,i)=>{
      const x=32+2*i;
      ctx.fillStyle=x<=cursor?'#77bebc':'#38575c';ctx.fillRect(x,653-v,1.5,1+2*v);
    });
    parts.forEach(({times},i)=>{
      ctx.fillStyle=colours[i];
      for(const time of times)ctx.fillRect(pos(time)-2,615+6*i,4,5);
    });
    ctx.fillStyle=paper;ctx.fillRect(cursor-1,611,2,65);
    label(t>end?'Resonance':parts.length===1?'Solo':parts.length===2?'Duet':'Trio',32,699,small,soft,300);
    label(t.toFixed(2)+'   /   '+buffer.duration.toFixed(2)+' s',1248,699,small,soft,210,true);
  }};
}

export async function exportFilm(input:JourneyInput,buffer:AudioBuffer,title:string,signal:AbortSignal,progress:(percent:number)=>void){
  if(buffer.duration>60)throw Error('Film downloads support up to 60 seconds including tails. Export WAV for longer performances.');
  const picture={width,height,frameRate:fps,bitrate:4_000_000};
  const sound={numberOfChannels:2,sampleRate:buffer.sampleRate,bitrate:192_000};
  const mp4=await canEncodeVideo('avc',picture)&&await canEncodeAudio('aac',sound);
  const codec=mp4?'avc':await canEncodeVideo('vp9',picture)?'vp9':'vp8';
  if(!mp4&&(!await canEncodeVideo(codec,picture)||!await canEncodeAudio('opus',sound)))
    throw Error('This browser cannot encode Film with sound. Try desktop Chrome or Edge, or download WAV and your arrangement.');
  signal.throwIfAborted();
  const {canvas,draw}=print(input,buffer,title);
  const target=new BufferTarget();
  const output=new Output({target,format:mp4?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat()});
  const video=new CanvasSource(canvas,{codec,bitrate:picture.bitrate,keyFrameInterval:2});
  const audio=new AudioBufferSource({codec:mp4?'aac':'opus',bitrate:sound.bitrate});
  output.addVideoTrack(video,{frameRate:fps});
  output.addAudioTrack(audio);
  let stopped=false;
  try{
    await output.start();
    const frames=Math.ceil(buffer.duration*fps);
    async function paint(){
      for(let i=0;i<frames;i++){
        signal.throwIfAborted();
        if(stopped)return;
        draw(i/fps);
        await video.add(i/fps,Math.min(1/fps,buffer.duration-i/fps));
        if(i%12===0){
          progress(Math.floor(i/frames*100));
          await new Promise(resolve=>setTimeout(resolve,0));
        }
      }
      video.close();
    }
    // Feed tracks concurrently so interleaving and encoder backpressure
    // never depend on real time, display refresh or the size of the tab.
    await Promise.all([paint(),audio.add(buffer).then(()=>audio.close())]);
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();
    if(!target.buffer?.byteLength)throw Error('The encoder did not finish this film.');
    const ext=mp4?'mp4':'webm';
    return {blob:new Blob([target.buffer],{type:'video/'+ext}),ext};
  }catch(error){
    stopped=true;
    await output.cancel().catch(()=>{});
    throw error;
  }
}
