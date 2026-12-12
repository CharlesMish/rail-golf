import {printShop} from './line-print.js';

const iron='#20404a',bone='#fff1c2',tar='#492c22';
function bank(letter,ink){
  return ({c,w,h,rect,line,circle,rand,grain,type,shade})=>{
    const step=w/12;
    for(let i=0;i<12;i++){
      const x=step*i;
      rect(['#bb6f38','#c9874c','#ab582c','#d3884d','#b9703c'][i*3%5],x,0,step,h);
      for(let j=0;j<65;j++){
        const a=x+rand()*step,b=rand()*h;
        line('#6a290f40',1+rand()*2,[a,b],[a+rand()*5-2,b+rand()*210]);
      }
      for(let j=0;j<3;j++){
        const a=x+step*(.25+rand()*.5),b=rand()*h;
        c.strokeStyle='#763c2380';c.lineWidth=2;
        for(let k=1;k<4;k++){
          c.beginPath();c.ellipse(a,b,3*k,5*k*k,0,0,2*Math.PI);c.stroke();
        }
      }
      rect(tar,x,0,5,h);rect('#f7c47f',x+5,0,2,h);
    }
    // A signwriter's band instead of a bullseye. Keep the challenge strike
    // strips just above it and the central gap visually quiet.
    rect(ink,0,300,w,322);rect(bone,0,313,w,7);rect(bone,0,603,w,7);
    for(const x of [101,785]){
      const from=letter==='A'?x:x+46, to=letter==='A'?x+46:x;
      for(let k=0;k<3;k++)line(bone,18,[from+k*44,402],[to+k*44,456],[from+k*44,510]);
    }
    type(bone,'T I M B E R',350,457,29);
    type(bone,'M I L L',666,457,29);
    type(bone,letter,w*.5,474,238);
    for(let j=0;j<3700;j++)rect('#e8a56145',rand()*w,300+rand()*319,1+rand()*3,1+rand()*14);
    for(let i=0;i<12;i++){
      const x=step*i;
      rect('#27100f8a',x+1,0,3,h);
      for(const y of [62,222,h-62]){
        for(const a of [x+21,x+step-15]){
          circle(tar,a,y,7);circle('#b7ad8e',a,y-1,4);
        }
      }
    }
    for(const y of [0,h-31]){
      rect(iron,0,y,w,31);rect('#efaf61',0,y+4,w,6);
    }
    grain(6000);rect(shade,0,0,w,h);
  };
}

function sawyard({w,h,rect,circle,rand,grain}){
  for(let i=0;i<2100;i++){
    const x=w*rand(),y=h*rand();
    const grass=Math.abs(x-w/2)>w*.39+Math.sin(y*.032)*30;
    circle(grass?(i%2?'#83925658':'#657f4952'):i%3?'#dfa8602e':'#87653424',x,y,rand()*71);
  }
  for(let i=0;i<1900;i++){
    const x=w*rand(),y=h*rand();
    if(Math.abs(x-w/2)>w*.37){
      rect(i%2?'#5a6f4477':'#fbc86a72',x,y,2,rand()*11);rect('#ecaf5854',x+3,y+1,4,3);
    }
  }
  grain(16400);
}
function gravel({w,h,rect,line,rand,grain}){
  for(const x of [22,w-22,116,w-116]){
    rect('#5e46232e',x-6,0,16,h);
    for(let j=0;j<23;j++)line('#815a3330',3,[x-5,j*12],[x+9,j*12+4]);
  }
  for(const x of [9,w-13]){
    rect('#ffe3a2b0',x,0,4,h);
    for(let y=24;y<h;y+=53)rect('#74543577',x-2,y,8,6);
  }
  for(let i=0;i<340;i++)rect('#ffe3a644',rand()*w,rand()*h,rand()*7,2);
  grain(1040);
}
function boards({w,h,rect,line,grain,rand}){
  for(let y=0;y<h;y+=26){
    rect('#5d351f',0,y,w,4);rect('#f0ae64',0,y+4,w,3);
    for(let i=0;i<34;i++){
      const x=rand()*w,Y=y+rand()*20+6;
      line('#63281242',1,[x,Y],[x+rand()*62,Y+1]);
    }
  }
  grain(1100);
}

export function timberPaint(scene){
  const {block,finish}=printShop(scene,'timber');
  block('bank-a',0,0,1024,768,tar,bank('A','#15464ad9'));
  block('bank-b',1024,0,1024,768,tar,bank('B','#993718d9'));
  block('sawyard',0,768,768,1280,'#ac844d',sawyard);
  block('path',768,768,640,256,'#cfab70',gravel);
  block('dust',1408,768,640,256,'#c3a06b',gravel);
  block('planks',768,1024,512,256,'#ba7441',boards);
  block('panes',1280,1024,256,256,'#346372',({rect,line})=>{
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)
      rect(j===2&&i===1?'#f7c473':j===0?'#7cb6bd':'#538089',9+i*82,12+j*81,75,72);
    line('#eafce542',34,[176,0],[18,244]);
  });
  block('shed',1536,1024,512,512,'#a45535',({rect,line,type,shade,grain})=>{
    for(let x=6;x<512;x+=25){
      rect('#663620',x,0,6,512);rect('#e09a59',x+6,0,3,512);
    }
    for(const y of [0,431]){
      rect(iron,0,y,512,81);rect('#b29164',0,y+16,512,5);
    }
    rect('#eac384',104,112,304,100);rect(tar,110,118,292,88);
    type(bone,'S A W M I L L',256,164,36);
    for(const x of [94,263]){
      rect(tar,x,237,158,222);rect('#885238',x+6,243,146,210);
      line('#cd9259',16,[x+6,249],[x+151,445]);line('#cd9259',16,[x+6,445],[x+151,249]);
    }
    grain();rect(shade,0,0,512,512);
  });
  block('mill',768,1280,768,256,'#ae5932',({rect,line,grain,shade})=>{
    for(let x=7;x<768;x+=15){
      rect('#75381f',x,0,4,256);rect('#da8450',x+4,0,2,256);
    }
    for(let x=0;x<768;x+=96)line('#d68849',8,[x,200],[x+96,154]);
    rect(iron,0,203,768,53);rect('#d28d55',0,201,768,7);
    grain();rect(shade,0,0,768,256);
  });
  block('roof',768,1536,512,512,'#335960',({rect,rand,grain})=>{
    for(let y=0;y<512;y+=14){
      rect('#1b3842',0,y,512,3);rect('#649291',0,y+3,512,2);
      rect(rand()<.5?'#78c5ab1b':'#00284720',0,y,512,14);
    }
    for(const x of [2,119,370,502])rect('#213d42',x,0,8,512);
    grain();
  });
  block('gate',1280,1536,768,512,'#334f54',({w,h,rect,line,circle,grain})=>{
    for(let i=0;i<6;i++){
      const x=i*128;
      rect(i%2?'#436265':'#375459',x+3,0,123,h);
      for(const y of [43,471])for(const xx of [23,105]){
        circle(iron,x+xx,y,9);circle('#d2c9aa',x+xx,y-2,5);
      }
    }
    for(const y of [10,487]){
      rect(iron,0,y,w,19);rect('#e69a4d',0,y+3,w,6);
    }
    for(const x of [24,703])for(let y=120;y<433;y+=34)
      line('#e2ad66',13,[x,y],[x+41,y-15]);
    grain();
  });
  const coat=finish();
  return root=>{
    for(const m of root.getChildMeshes()){
      const name=m.name.replace(/^courtyard-/,'').replace(/-\d+$/,'');
      if(m.name.endsWith('-rough'))coat(m,'sawyard');
      else if(/-stripe-\d+$/.test(m.name)&&!name.endsWith('pad-stripe')&&!name.endsWith('boost-stripe'))
        coat(m,Number(m.name.split('-').pop())%2?'path':'dust');
      else if(name.endsWith('-tee'))coat(m,'gate');
      else if(name==='bank-board'||name==='bank-a'||name==='bank-b'){
        const board=name==='bank-board',bank=board?m.parent:m;
        const tile=bank.metadata.yardBank;
        const depth=bank.getBoundingInfo().boundingBox.extendSize.z;
        coat(m,(face,ny,x,y,z,nx)=>{
          if(face!=='side')return 'planks';
          if(!board)return tile;
          const centre=.5+Math.sign(nx)*m.position.z/(2*depth);
          return [tile,(u,v)=>[centre+(u-.5)/12,v]];
        });
      }else if(name==='mill-wall')coat(m,face=>face==='end'?'shed':'mill');
      else if(name==='mill-window')coat(m,'panes');
      else if(name==='mill-roof')coat(m,'roof');
      else if(['stack-body','lumber-walk-plank','loading-platform','bell-post','bell-beam','mill-column'].includes(name)||/^step-[abc]-stack$/.test(name))coat(m,'planks');
    }
  };
}
