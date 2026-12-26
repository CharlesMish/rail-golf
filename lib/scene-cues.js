// Times are local to the shot or the sextet. A cue contains no AudioContext,
// UI state, or wall time. A film can place several plans on one score clock.
import {CLIPS} from './scene-bank.js';

export const SEXTETS={
  exchange:{name:'Station Hours',duration:17},
  timber:{name:'Second Shift',duration:16.6},
  autumn:{name:'Under the Eaves',duration:20.1},
};
const cue=(layer,clip,time,gain=1,rate=1,pan=0)=>({layer,clip,time,gain,rate,pan});
const clamp=x=>Math.min(1,Math.max(0,x));
function proximity(d){
  const u=clamp((18-d)/13);
  return u*u*(3-2*u);
}

const bells=[
  {layer:'gate',clip:'porcelain',x:1.5,y:8.5,z:20.6,r:6.4,pan:-.05,lag:.27},
  {layer:'inn',clip:'bell',x:19.8,y:6.8,z:63.6,r:5.2,pan:.34,lag:.48},
  {layer:'tower',clip:'bronze',x:-11.25,y:9,z:53,r:6.4,pan:-.43,lag:1.24},
];
const maples=[[-15,8,14],[13.8,7,14],[14.5,5.2,36],[-25,8,76]];
const rail=()=>['freight','freightCall','local','localCall'].map(id=>cue(id,id,0));

export function sextetCues(world,start=0){
  const out=[];
  for(const id of Object.keys(CLIPS[world])){
    if(id.startsWith('six-'))out.push(cue(id.slice(4),id,world==='autumn'?2:0));
  }
  if(world==='exchange')out.push(...rail());
  if(world==='autumn'){
    // Measured closest passes in the six original Under the Eaves lines.
    out.push(cue('gate','porcelain',3.047,.777,1,-.05),cue('inn','bell',6.649,.903,1,.34),
      cue('inn','bell',10.958,1.022,1,.34),cue('inn','bell',11.36,.208,1.002,.27),
      cue('tower','bronze',14.069,.942,1,-.43));
    for(const [t,v,r,p] of [[0,.88,1,-.34],[3.98,.66,.95,.39],[8.32,.72,1.04,.27],[13.06,.49,.92,-.37]])
      out.push(cue('leaf','leaf',t,v,r,p));
    for(const [t,v,r,p] of [[0,1,1,-.1],[6.8,.7,.976,.11],[12.8,.68,1.04,-.19]])
      out.push(cue('air','air',t,v,r,p));
  }
  return out.map(c=>({...c,time:start+c.time}));
}

export function ambience(world){
  if(world==='exchange')return rail();
  return world==='autumn'?[cue('air','air',0,.85),cue('leaf','leaf',0,.65,1,-.34),cue('leaf','leaf',3.67,.52,.95,.39)]:[];
}

// A fresh observer per launch. It only sees numeric copies of positions and
// contacts. Avoid stacking percussion on persistent 120 Hz contacts.
export function sceneObserver(world,emit,note){
  const visited=new Map(),rung=new Set();
  let tick=.225,car=.57,leaves=false,last=-1;
  function sample(t,{x,y,z}){
    if(world==='autumn'){
      for(const b of bells){
        if(rung.has(b.layer))continue;
        const d=Math.hypot(x-b.x,y-b.y,z-b.z);
        // Use the nearest sample on a graze, even if the next one is outside.
        const prior=visited.get(b)??b.r;
        if(d>=b.r&&prior>=b.r)continue;
        if(d>.78*b.r&&d<prior){visited.set(b,d);continue}
        rung.add(b.layer);
        emit(cue(b.layer,b.clip,t+b.lag,.84*Math.sqrt(1-Math.min(prior,d)/b.r),1,b.pan));
      }
      if(!leaves)for(const [a,b,c] of maples)if(Math.hypot(x-a,y-b,z-c)<8.8){
        leaves=true;emit(cue('leaves','ash',t+.042,.17,1,a/42));break;
      }
    }
    if(world==='exchange'){
      const d=Math.hypot(x-25,y-10,z-46.985);
      if(d<6&&!rung.has('clock')){rung.add('clock');emit(cue('bell','bell',t+.115,.62))}
      if(t>=tick){
        if(d<18)emit(cue('near','clock'+(Math.floor(tick)%2),t,.65*proximity(d)));
        tick+=1;
      }
      if(t>=car&&car<6.8){
        const dx=Math.max(0,Math.abs(x-(-23+8.3*(car-.6)))-5);
        const distance=Math.hypot(dx,y-13.2,z-35);
        if(distance<18)emit(cue('close','clack'+(Math.round((car-.57)/.72)%2),t,.62*proximity(distance)));
        car+=.72;
      }
    }
  }
  function contact(t,name,speed){
    if(!Number.isFinite(t)||!Number.isFinite(speed)||speed<.6||!name)return;
    const id=name.replace(/^(?:exchange-|court-|free-(?:gate|lumber)-)/,'').replace(/-target$/,'');
    if(/^(rough|ground|gravel|street|landing-plane)$/.test(id))return;
    const prev=visited.get(id);
    if(t-last<.04||prev&&t-prev.t<.18)return;
    last=t;
    const n=prev?prev.n+1:0;
    visited.set(id,{n,t});
    const level=.22+.78*clamp(Math.sqrt(speed/19));
    note(id,speed,t);
    const add=(layer,key,v,offset=0,rate=1)=>emit(cue(layer,key,t+offset,level*v,rate));
    if(world==='exchange'){
      const index=/roof|pier|canopy|parapet/.test(id)?1:0;
      add('gear','gear'+(index+2*(n%2)),.48);
    }else if(world==='autumn'){
      if(/maple|stone|gravel/.test(id))return;
      const low=/terrace|landing|plinth|coping/.test(id);
      const tile=/roof|cornice|tiles|balcony/.test(id);
      add('percussion',low?(n%2?'hollow':'stone'):tile?'slate':'latch',low?.33:.19);
      if(tile)add('percussion','glint',.13,.005,.88);
      if(!n&&/gate-roof|upper-tower-tiles|great-hall-roof/.test(id))add('bamboo','bamboo',.17,.07,.9);
      if(/gallery|veranda/.test(id))add('paper',n%2?'wing':'fold',.19,.033);
    }else if(/saw|mill-bell/.test(id)){
      add('wheel','lift'+(n%2),.68);
      add('runout','esc',.24,.069);
      add('runout','set'+(n%2),.38,.34,.92);
    }else if(/wall|stack|platform|bank|beam/.test(id)){
      add('beam','beam'+(n%3),.85,0,/stack/.test(id)?1.25:.94);
    }else if(/courtyard|skip-pad/.test(id)){
      add('pegs',/pad|column/.test(id)?'coral':'peg',.44,.004,1+.08*(n%3));
      if(!n&&!/step|column/.test(id))add('runout','set1',.22,.13,1.18);
    }
  }
  return {sample,contact};
}
