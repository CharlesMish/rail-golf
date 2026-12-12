import {printShop} from './line-print.js';
const night='#233941',cream='#ffe1a0',iron='#294c55',sun='#e59136';
const russets=['#a15439','#b56845','#ae5c3c','#99482f','#bb7650','#98503b'];
const stones=['#a49678','#a5967b','#ac9d82','#b3aa90','#998a74','#a7967e'];

function facade(bays,clock=false){
  return ({c,w,h,rect,circle,brick,line,shade,grain,rand})=>{
    brick(34,14,russets);
    // Painted pilasters and arched, glazed, closed windows. All panes lie on
    // the receiving face. The clock is still the front of the station hall.
    const width=w/bays;
    for(let i=0;i<bays;i++){
      const x=width*(i+.5),r=width*.306,cy=h*.38;
      rect('#4d302334',i*width-16,0,39,h);rect('#d99362',i*width-14,0,24,h);
      rect('#6b392b',i*width-9,0,5,h);
      for(let y=0;y<h;y+=35)rect('#60271966',i*width-14,y,24,2);
      if(clock&&i===Math.floor(bays/2)){
        const y=h*.265;
        for(const [colour,k] of [[night,1.24],[cream,1.12],[iron,1.01],['#fcebd2',.92]])circle(colour,x,y,r*k);
        for(let j=0;j<12;j++)circle(iron,x+Math.sin(j*Math.PI/6)*r*.78,y+Math.cos(j*Math.PI/6)*r*.78,3.9);
        line(night,8,[x-r*.49,y-r*.31],[x,y],[x+r*.62,y-r*.42]);
        rect(night,x-r,h*.49,2*r,h*.39);
        for(let j=1;j<7;j++)rect('#987357',x-r+4,h*(.49+j*.05),2*r-8,6);
        continue;
      }
      const height=h*.8-cy;
      for(const [colour,a] of [['#643626',13],['#eca965',9],[night,0],['#53838b',-9]]){
        circle(colour,x,cy,r+a);rect(colour,x-r-a,cy,2*(r+a),height+a);
      }
      rect('#1b4854',x-r+9,cy,2*r-18,height-9);
      c.save();c.beginPath();c.arc(x,cy,r-10,Math.PI,Math.PI*2);c.lineTo(x+r-10,cy+height-10);
      c.lineTo(x-r+10,cy+height-10);c.clip();
      for(let k=0;k<4;k++)for(let j=-2;j<4;j++){
        rect(rand()<.12?'#ffcf7d':'#d6efea1d',x-r+9+k*(r-9)/2,cy+j*height/4,(r-9)/2-4,height/4-5);
      }
      line('#d4eee837',r*.46,[x+r,cy-r],[x-r,cy+height*.72]);c.restore();
      rect(night,x-r,cy,2*r,9);rect('#edbf83',x-r-17,cy+height+5,2*r+34,12);
    }
    rect(iron,0,0,w,21);rect(cream,0,26,w,7);rect(night,0,h-42,w,42);
    rect('#996d40',0,h-45,w,7);grain();rect(shade,0,0,w,h);
  };
}

function roof({w,h,rect,grain,rand}){
  for(let i=0;i<17;i++){
    const x=i*w/17;
    rect(i%3===0?'#89c7b121':'#05373813',x,0,w/17,h);
    rect('#153545',x,0,3,h);rect('#95b5a2',x+3,0,1.5,h);
    for(let j=0;j<6;j++)rect('#dac589',x+1,rand()*h,2,4);
  }
  for(const y of [4,h/2,h-9])rect('#1f4750',0,y,w,5);
  grain();
}

function tracks({rect},x,y,w,h,across=false){
  const strip=(colour,a,b,c,d)=>across?rect(colour,x+b,y+a,d,c):rect(colour,x+a,y+b,c,d);
  strip('#252c31',0,0,w,h);
  for(let j=3;j<h-3;j+=w*.255){
    strip('#90684e',.04*w,j,.92*w,w*.137);
    strip('#c2996d',.04*w,j,.92*w,w*.028);
  }
  for(const i of [.215,.785]){
    strip('#16242b',i*w-4,0,9,h);strip('#c6bba2',i*w-3,0,5,h);
    strip('#ffe4a8',i*w-2,0,1.8,h);
  }
}

function exchangeAtlas(block){
  block('street',0,0,1024,1024,'#525d60',p=>{
    const {rect,brick,grain,line,rand}=p;
    brick(48,24,['#687272','#737a74','#727979','#646e6e','#737b78']);
    for(const x of [7,168,850,1008])rect('#d5b98b',x,0,5,1024);
    // Map the track from yard units onto the existing street.
    const z=v=>(116-v)/142*1024;
    const v=z(1);
    rect('#404f50',440,z(84),144,z(-12)-z(84));
    rect('#546165',452,z(84),120,z(-12)-z(84));
    tracks(p,484,z(49.5),56,z(5)-z(49.5));
    for(const x of [448,573]){
      rect('#deb964',x,z(50),3,z(5)-z(50));
      for(let j=0;j<19;j++)rect('#1d3336',x+8,z(6+j*2.28),3,7);
    }
    rect('#314852',450,v-22,124,44);
    for(const y of [-9,9]){
      rect('#162a31',455,v+y-3,114,6);rect('#d2c5a8',455,v+y-1,114,2);
    }
    for(const x of [456,568])line(cream,3,[x,v-29],[x,v+26]);
    for(let j=0;j<1800;j++)rect('#eeeabf22',rand()*1024,rand()*1024,2+rand()*5,2);
    grain(9000);
  });
  block('wall',1024,0,1024,256,'#4b504c',({w,h,brick,rect,shade,grain,type})=>{
    brick(52,26,['#657474','#73807b','#6e7e7c','#6b7672']);
    for(let x=0;x<w;x+=128){
      rect('#485354',x,0,17,h);rect('#889185',x,0,11,h);
      rect('#b9b098',x,0,2,h);rect('#354845',x,32,18,5);
    }
    rect('#253d40',0,0,w,21);rect('#c2b79d',0,8,w,5);
    rect('#aa4926',405,60,230,45);type('#ffe3b3','F R E I G H T',520,84,26);
    grain();rect(shade,0,0,w,h);
  });
  block('beam',1024,256,1024,128,iron,({c,w,h,rect,circle,type,line})=>{
    for(let x=-5;x<w;x+=54){
      rect('#163137',x,20,48,91);rect('#3c6265',x+3,23,42,80);
      line(iron,5,[x+1,23],[x+45,104]);line(iron,5,[x+45,23],[x+1,104]);
      for(const y of [30,94])circle('#e1b374',x-3,y,2.3);
    }
    rect(night,0,0,w,14);rect('#bd773e',0,9,w,6);rect(night,0,112,w,16);
    rect('#e1a05e',0,112,w,3);
    rect('#132f34',391,19,242,91);rect('#c98848',396,22,232,84);rect('#163b44',399,27,226,74);
    c.save();c.translate(512,67);c.scale(.33,1);
    type('#fff2c8','EXCHANGE',0,0,61);c.restore();
    for(const x of [246,782])for(let i=0;i<4;i++)line(sun,4,[x+i*9,27],[x+i*9-6,101]);
  });
  block('deck',1024,384,1024,256,'#666158',p=>{
    tracks(p,5,53,143,1014,true);
    for(const y of [9,233]){
      p.rect('#333b3a',0,y,1024,17);p.rect('#eeb760',0,y,1024,6);
    }
    p.grain();
  });
  block('pier',1024,640,128,384,'#766550',({brick,rect,shade,line})=>{
    brick(42,16,stones);
    for(const y of [0,340]){
      rect(iron,0,y,128,44);rect('#578184',0,y+2,128,6);
    }
    rect('#766250',0,49,128,7);rect(night,0,225,128,43);
    for(let i=-1;i<6;i++)line('#efa849',10,[i*25,265],[i*25+16,229]);
    rect(shade,0,0,128,384);
  });
  block('block',1152,640,384,384,'#80684d',({brick,rect,shade,grain})=>{
    brick(64,25,stones);
    rect(iron,0,0,384,32);rect('#937b57',0,31,384,12);rect('#514d42',0,352,384,32);
    grain();rect(shade,0,0,384,384);
  });
  block('shed',1536,640,512,384,'#9a6945',facade(3));
  block('station',0,1024,768,512,'#97563b',facade(5,true));
  block('windows',768,1024,1280,512,'#94573c',facade(9));
  block('ramp',0,1536,512,512,'#ca8d4f',({rect,line,circle,grain})=>{
    for(let y=0;y<512;y+=32){
      rect('#593c2d',0,y,512,5);rect('#ffce78',0,y+5,512,4);
      for(const x of [46,465])circle('#3a4340',x,y+17,4);
    }
    for(const x of [4,484]){
      rect(night,x,0,23,512);rect('#ffe394',x+5,0,9,512);
    }
    for(const y of [110,234,358])line('#fff0afdd',22,[162,y+58],[256,y],[350,y+58]);
    grain(4100);
  });
  block('roof',512,1536,512,512,'#337676',roof);
  block('canopy',1024,1536,512,512,'#547e83',p=>{
    roof(p);
    for(const y of [11,109,208,303,402,499]){
      p.rect('#223e49',0,y,512,9);p.rect('#ad6844',0,y+3,512,4);
    }
    for(const x of [8,482])p.rect('#ca6443',x,0,20,512);
  });
  block('crate',1536,1536,512,256,'#a46840',({line,rect,w,h,type,grain})=>{
    for(let i=0;i<w;i+=35)rect('#6b4529',i,0,4,h);
    for(const x of [0,256]){
      line('#deb06a',20,[x+10,9],[x+242,245]);line('#deb06a',20,[x+10,246],[x+242,10]);
      for(const p of [5,236])rect('#614933',x+p,0,16,h);
    }
    rect('#e4bf81',198,83,116,90);type(night,'02',256,132,63);
    grain();
  });
  block('dock',1536,1792,512,256,'#807968',({rect,line,brick,shade})=>{
    brick(62,46,['#a19982','#b4a68a','#9a917b']);
    for(const y of [0,221]){
      rect(night,0,y,512,35);
      for(let x=-1;x<512;x+=36)line('#e5be6e',14,[x,y+31],[x+15,y+3]);
    }
    rect(shade,0,0,512,256);
  });
}

export function exchangePaint(scene){
  const {block,finish}=printShop(scene,'exchange');
  exchangeAtlas(block);
  const coat=finish();
  return root=>{
    for(const m of root.getChildMeshes()){
      const id=m.name.replace(/^exchange-/,'');
      // Replace the blockout's floating line drawings with paint on the same faces.
      if(id.startsWith('painted-')){m.isVisible=false;continue;}
      if(!m.metadata?.lineFeature&&!m.metadata?.rangeGround)continue;
      coat(m,face=>{
        if(id==='street')return 'street';
        if(id==='viaduct-deck')return face==='top'?'deck':face==='end'?'beam':'block';
        if(id==='maintenance-canopy')return face==='end'?'beam':'canopy';
        if(id==='loading-ramp')return face==='top'?'ramp':'dock';
        if(id==='loading-crate')return 'crate';
        if(id.endsWith('roof'))return face==='end'?'block':'roof';
        if(id==='station-hall')return face==='end'?'station':face==='side'?'windows':'roof';
        if(id.includes('pier'))return 'pier';
        if(id.includes('wall'))return face==='end'&&id.startsWith('far')?'wall':'block';
        if(['station-platform','freight-dock','west-loading-gallery'].includes(id))return 'dock';
        if(['signal-house','west-store'].includes(id))return 'shed';
        return 'block';
      });
    }
  };
}
